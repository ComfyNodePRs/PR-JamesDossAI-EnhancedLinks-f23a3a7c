import { app } from "../../scripts/app.js";

const EXTENSION_NAME = "JamesDossAI.EnhancedLinks";

class ArrowAnimator {
    constructor() {
        this.enabled = true;
        this.arrows = new Map();
        this.animationSpeed = 1.0;
        this.arrowSize = 20;
        this.arrowColor = "#00ff00";
        this.arrowGlow = true;
        console.log(`[${EXTENSION_NAME}] ArrowAnimator initialized`);
    }

    update() {
        const graph = app.canvas?.graph;
        if (!graph || !graph.links) return;

        for (const linkId in graph.links) {
            const link = graph.links[linkId];
            if (!link) continue;

            if (!this.arrows.has(linkId)) {
                this.arrows.set(linkId, { progress: Math.random() * 100 });
            }

            const arrow = this.arrows.get(linkId);
            arrow.progress += this.animationSpeed;
            
            if (arrow.progress > 100) {
                arrow.progress = 0;
            }
        }

        // Clean up deleted links
        const linkIds = new Set(Object.keys(graph.links));
        for (const arrowId of this.arrows.keys()) {
            if (!linkIds.has(arrowId)) {
                this.arrows.delete(arrowId);
            }
        }
    }

    drawArrows(canvas) {
        if (!this.enabled || !canvas || !canvas.graph) return;

        const ctx = canvas.ctx;
        const graph = canvas.graph;
        
        if (!ctx || !graph.links) return;

        for (const linkId in graph.links) {
            const link = graph.links[linkId];
            if (!link) continue;

            const arrow = this.arrows.get(linkId);
            if (!arrow) continue;

            const originNode = graph.getNodeById(link.origin_id);
            const targetNode = graph.getNodeById(link.target_id);
            
            if (!originNode || !targetNode) continue;

            const originPos = originNode.getConnectionPos(false, link.origin_slot);
            const targetPos = targetNode.getConnectionPos(true, link.target_slot);

            if (!originPos || !targetPos) continue;

            const progress = arrow.progress / 100;
            const x = originPos[0] + (targetPos[0] - originPos[0]) * progress;
            const y = originPos[1] + (targetPos[1] - originPos[1]) * progress;

            const dx = targetPos[0] - originPos[0];
            const dy = targetPos[1] - originPos[1];
            const angle = Math.atan2(dy, dx);

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);

            if (this.arrowGlow) {
                ctx.shadowColor = this.arrowColor;
                ctx.shadowBlur = 20;
            }

            ctx.fillStyle = this.arrowColor;
            ctx.beginPath();
            ctx.moveTo(this.arrowSize, 0);
            ctx.lineTo(-this.arrowSize / 2, -this.arrowSize / 2);
            ctx.lineTo(-this.arrowSize / 2, this.arrowSize / 2);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }
    }
}

const animator = new ArrowAnimator();

app.registerExtension({
    name: EXTENSION_NAME,
    
    async setup() {
        console.log(`[${EXTENSION_NAME}] Starting setup...`);

        // Hook into drawConnections (legacy pipeline - works with Nodes 2.0 OFF)
        const originalDrawConnections = LGraphCanvas.prototype.drawConnections;
        LGraphCanvas.prototype.drawConnections = function(ctx) {
            const result = originalDrawConnections?.call(this, ctx);
            animator.update();
            animator.drawArrows(this);
            return result;
        };

        console.log(`[${EXTENSION_NAME}] Setup complete!`);
    },

    // MODERN HOOK: Canvas context menu (replaces deprecated getCanvasMenuOptions)
    getCanvasMenuItems(canvas) {
        return [
            {
                content: animator.enabled ? "✅ Disable Arrow Animations" : "⬜ Enable Arrow Animations",
                callback: () => {
                    animator.enabled = !animator.enabled;
                    if (!animator.enabled) {
                        animator.arrows.clear();
                    }
                    console.log(`[${EXTENSION_NAME}] Enabled: ${animator.enabled}`);
                }
            },
            null, // Separator
            {
                content: "⚙️ Arrow Settings",
                has_submenu: true,
                submenu: {
                    options: [
                        {
                            content: "Speed: Slow (0.5)",
                            callback: () => { animator.animationSpeed = 0.5; }
                        },
                        {
                            content: "Speed: Normal (1.0)",
                            callback: () => { animator.animationSpeed = 1.0; }
                        },
                        {
                            content: "Speed: Fast (2.0)",
                            callback: () => { animator.animationSpeed = 2.0; }
                        },
                        {
                            content: "Speed: Very Fast (5.0)",
                            callback: () => { animator.animationSpeed = 5.0; }
                        },
                        null,
                        {
                            content: "Size: Small (10px)",
                            callback: () => { animator.arrowSize = 10; }
                        },
                        {
                            content: "Size: Medium (20px)",
                            callback: () => { animator.arrowSize = 20; }
                        },
                        {
                            content: "Size: Large (30px)",
                            callback: () => { animator.arrowSize = 30; }
                        },
                        null,
                        {
                            content: "Color: Green",
                            callback: () => { animator.arrowColor = "#00ff00"; }
                        },
                        {
                            content: "Color: Red",
                            callback: () => { animator.arrowColor = "#ff0000"; }
                        },
                        {
                            content: "Color: Blue",
                            callback: () => { animator.arrowColor = "#0099ff"; }
                        },
                        {
                            content: "Color: Purple",
                            callback: () => { animator.arrowColor = "#9933ff"; }
                        },
                        null,
                        {
                            content: animator.arrowGlow ? "✅ Glow Effect" : "⬜ Glow Effect",
                            callback: () => { animator.arrowGlow = !animator.arrowGlow; }
                        }
                    ]
                }
            }
        ];
    },

    // Settings panel (still useful for persistent settings)
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        // This is called for each node type, we only need to register settings once
        if (!this.settingsRegistered) {
            this.settingsRegistered = true;

            app.ui.settings.addSetting({
                id: "JamesDossAI.EnhancedLinks.enabled",
                name: "🎨 Enable Arrow Animations",
                type: "boolean",
                defaultValue: true,
                onChange: (value) => {
                    animator.enabled = value;
                    if (!value) animator.arrows.clear();
                }
            });

            app.ui.settings.addSetting({
                id: "JamesDossAI.EnhancedLinks.speed",
                name: "⚡ Arrow Speed",
                type: "slider",
                attrs: { min: 0.1, max: 10, step: 0.1 },
                defaultValue: 1.0,
                onChange: (value) => { animator.animationSpeed = value; }
            });

            app.ui.settings.addSetting({
                id: "JamesDossAI.EnhancedLinks.size",
                name: "📏 Arrow Size",
                type: "slider",
                attrs: { min: 4, max: 50, step: 1 },
                defaultValue: 20,
                onChange: (value) => { animator.arrowSize = value; }
            });

            app.ui.settings.addSetting({
                id: "JamesDossAI.EnhancedLinks.color",
                name: "🎨 Arrow Color",
                type: "text",
                defaultValue: "#00ff00",
                onChange: (value) => { animator.arrowColor = value; }
            });

            app.ui.settings.addSetting({
                id: "JamesDossAI.EnhancedLinks.glow",
                name: "✨ Arrow Glow Effect",
                type: "boolean",
                defaultValue: true,
                onChange: (value) => { animator.arrowGlow = value; }
            });
        }
    }
});
