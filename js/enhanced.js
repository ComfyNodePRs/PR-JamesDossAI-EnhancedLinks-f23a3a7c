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
        console.log(`[${EXTENSION_NAME}] ArrowAnimator created`);
    }

    updateAndDraw(canvas) {
        if (!this.enabled || !canvas || !canvas.graph) return;

        const graph = canvas.graph;
        const ctx = canvas.ctx;
        
        if (!ctx || !graph.links) return;

        // Update arrow positions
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

            // Draw immediately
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

        // Clean up
        const linkIds = new Set(Object.keys(graph.links));
        for (const arrowId of this.arrows.keys()) {
            if (!linkIds.has(arrowId)) {
                this.arrows.delete(arrowId);
            }
        }
    }
}

const animator = new ArrowAnimator();

app.registerExtension({
    name: EXTENSION_NAME,
    
    async setup() {
        console.log(`[${EXTENSION_NAME}] Starting setup...`);

        // Hook directly into the canvas draw method
        const originalDraw = LGraphCanvas.prototype.draw;
        LGraphCanvas.prototype.draw = function(force_canvas, force_bgcanvas) {
            const result = originalDraw.call(this, force_canvas, force_bgcanvas);
            
            // Draw our arrows after everything else
            try {
                animator.updateAndDraw(this);
            } catch (error) {
                console.error(`[${EXTENSION_NAME}] Draw error:`, error);
            }
            
            return result;
        };

        // Force continuous redraw
        setInterval(() => {
            if (app.canvas && animator.enabled) {
                app.canvas.setDirty(true, true);
            }
        }, 33); // ~30 FPS

        // Settings
        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.enabled",
            name: "🎨 Enable Arrow Animations",
            type: "boolean",
            defaultValue: true,
            onChange: (value) => {
                animator.enabled = value;
                console.log(`[${EXTENSION_NAME}] Enabled: ${value}`);
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.speed",
            name: "⚡ Arrow Speed",
            type: "slider",
            attrs: { min: 0.1, max: 10, step: 0.1 },
            defaultValue: 1.0,
            onChange: (value) => {
                animator.animationSpeed = value;
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.size",
            name: "📏 Arrow Size",
            type: "slider",
            attrs: { min: 4, max: 50, step: 1 },
            defaultValue: 20,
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
