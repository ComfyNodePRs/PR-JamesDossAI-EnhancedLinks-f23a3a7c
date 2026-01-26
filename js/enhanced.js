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
            arrow.progress += this.animationSpeed * 0.5; // Slower for visibility
            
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

    drawArrow(ctx, originPos, targetPos, progress) {
        if (!originPos || !targetPos) return;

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
            ctx.shadowBlur = 15;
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

    render(canvas) {
        if (!this.enabled || !canvas || !canvas.graph) return;

        const ctx = canvas.ctx;
        if (!ctx) return;

        const graph = canvas.graph;
        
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

            const progress = arrow.progress / 100;
            this.drawArrow(ctx, originPos, targetPos, progress);
        }
    }
}

const animator = new ArrowAnimator();

app.registerExtension({
    name: EXTENSION_NAME,
    
    async setup() {
        console.log(`[${EXTENSION_NAME}] Starting setup...`);

        // Animation loop
        const animate = () => {
            if (app.canvas && app.canvas.graph) {
                animator.updateArrows(app.canvas.graph);
                if (app.canvas.dirty_canvas !== false) {
                    app.canvas.draw(true, true);
                }
            }
            requestAnimationFrame(animate);
        };

        // Hook into after links are drawn
        const originalDrawLinks = LGraphCanvas.prototype.drawLinks;
        LGraphCanvas.prototype.drawLinks = function(ctx) {
            const result = originalDrawLinks?.call(this, ctx);
            
            // Draw arrows after links
            animator.render(this);
            
            return result;
        };

        // Start animation loop
        setTimeout(() => {
            animate();
            console.log(`[${EXTENSION_NAME}] Animation started`);
        }, 1000);

        // Settings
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
                console.log(`[${EXTENSION_NAME}] Enabled: ${value}`);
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
            attrs: { min: 4, max: 50, step: 1 },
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
