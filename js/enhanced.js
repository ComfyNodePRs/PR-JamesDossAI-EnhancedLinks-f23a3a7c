import { app } from "../../scripts/app.js";

const EXTENSION_NAME = "JamesDossAI.EnhancedLinks";

class ArrowAnimator {
    constructor() {
        this.enabled = true;
        this.arrows = new Map();
        this.animationSpeed = 2.0;
        this.arrowSize = 12;
        this.arrowColor = "#00ff00";
        this.arrowGlow = true;
    }

    updateArrows(graph) {
        if (!graph || !graph.links) return;

        for (const linkId in graph.links) {
            const link = graph.links[linkId];
            if (!link) continue;

            if (!this.arrows.has(linkId)) {
                this.arrows.set(linkId, { progress: 0 });
            }

            const arrow = this.arrows.get(linkId);
            arrow.progress += this.animationSpeed;
            
            if (arrow.progress > 100) {
                arrow.progress = 0;
            }
        }

        const linkIds = new Set(Object.keys(graph.links));
        for (const arrowId of this.arrows.keys()) {
            if (!linkIds.has(arrowId)) {
                this.arrows.delete(arrowId);
            }
        }
    }

    drawArrows(ctx, graph) {
        if (!this.enabled || !ctx || !graph || !graph.links) return;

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
                ctx.shadowBlur = 10;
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
let animationLoop = null;

app.registerExtension({
    name: EXTENSION_NAME,
    
    async setup() {
        console.log(`[${EXTENSION_NAME}] Starting setup...`);

        const animate = () => {
            if (app.canvas && app.canvas.graph) {
                animator.updateArrows(app.canvas.graph);
                app.canvas.setDirty(true, false);
            }
            animationLoop = requestAnimationFrame(animate);
        };

        const originalDrawFrontCanvas = LGraphCanvas.prototype.drawFrontCanvas;
        LGraphCanvas.prototype.drawFrontCanvas = function(ctx) {
            // Call original first
            const result = originalDrawFrontCanvas?.apply(this, arguments);
            
            // Draw our arrows with proper context check
            if (ctx && this.graph) {
                animator.drawArrows(ctx, this.graph);
            }
            
            return result;
        };

        animate();

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.enabled",
            name: "🎨 Enable Arrow Animations",
            type: "boolean",
            defaultValue: true,
            onChange: (value) => {
                animator.enabled = value;
                if (!value) {
                    animator.arrows.clear();
                }
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.speed",
            name: "⚡ Arrow Speed",
            type: "slider",
            attrs: { min: 0.1, max: 10, step: 0.1 },
            defaultValue: 2.0,
            onChange: (value) => {
                animator.animationSpeed = value;
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.size",
            name: "📏 Arrow Size",
            type: "slider",
            attrs: { min: 4, max: 30, step: 1 },
            defaultValue: 12,
            onChange: (value) => {
                animator.arrowSize = value;
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.color",
            name: "🎨 Arrow Color",
            type: "text",
            defaultValue: "#00ff00",
            onChange: (value) => {
                animator.arrowColor = value;
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.glow",
            name: "✨ Arrow Glow Effect",
            type: "boolean",
            defaultValue: true,
            onChange: (value) => {
                animator.arrowGlow = value;
            }
        });

        console.log(`[${EXTENSION_NAME}] Setup complete!`);
    }
});
