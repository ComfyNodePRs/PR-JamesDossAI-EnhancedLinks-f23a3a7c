import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const EXTENSION_NAME = "JamesDossAI.EnhancedLinks";

class ArrowAnimator {
    constructor() {
        this.enabled = true;
        this.arrows = new Map();
        this.animationSpeed = 2.0;
        this.arrowSize = 12;
        this.arrowColor = "#00ff00";
        this.arrowGlow = true;
        this.animationFrame = null;
        this.isExecuting = false;
    }

    startAnimation() {
        if (this.animationFrame) return;
        
        const animate = () => {
            if (this.enabled && app.canvas && app.canvas.graph) {
                this.updateArrows();
                app.canvas.setDirty(true, false);
            }
            this.animationFrame = requestAnimationFrame(animate);
        };
        
        animate();
    }

    stopAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }

    updateArrows() {
        const graph = app.canvas.graph;
        if (!graph || !graph.links) return;

        for (const linkId in graph.links) {
            const link = graph.links[linkId];
            if (!link) continue;

            if (!this.arrows.has(linkId)) {
                this.arrows.set(linkId, {
                    progress: 0,
                    active: true
                });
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

    drawArrows(ctx) {
        if (!this.enabled || !app.canvas || !app.canvas.graph) return;

        const graph = app.canvas.graph;
        
        for (const linkId in graph.links) {
            const link = graph.links[linkId];
            if (!link) continue;

            const arrow = this.arrows.get(linkId);
            if (!arrow || !arrow.active) continue;

            const originNode = graph.getNodeById(link.origin_id);
            const targetNode = graph.getNodeById(link.target_id);
            
            if (!originNode || !targetNode) continue;

            const originSlot = link.origin_slot;
            const targetSlot = link.target_slot;

            const originPos = originNode.getConnectionPos(false, originSlot);
            const targetPos = targetNode.getConnectionPos(true, targetSlot);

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

    setSpeed(speed) {
        this.animationSpeed = Math.max(0.1, Math.min(10, speed));
    }

    setArrowSize(size) {
        this.arrowSize = Math.max(4, Math.min(30, size));
    }

    setArrowColor(color) {
        this.arrowColor = color;
    }

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.arrows.clear();
        }
        return this.enabled;
    }
}

const animator = new ArrowAnimator();

app.registerExtension({
    name: EXTENSION_NAME,
    
    async setup() {
        console.log(`[${EXTENSION_NAME}] Loading...`);

        const originalDrawFrontCanvas = LGraphCanvas.prototype.drawFrontCanvas;
        LGraphCanvas.prototype.drawFrontCanvas = function(ctx) {
            const result = originalDrawFrontCanvas?.apply(this, arguments);
            animator.drawArrows(ctx);
            return result;
        };

        animator.startAnimation();

        this.addSettings();

        api.addEventListener("execution_start", () => {
            animator.isExecuting = true;
        });

        api.addEventListener("execution_complete", () => {
            animator.isExecuting = false;
        });

        api.addEventListener("execution_error", () => {
            animator.isExecuting = false;
        });

        console.log(`[${EXTENSION_NAME}] Loaded successfully!`);
    },

    addSettings() {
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
            attrs: {
                min: 0.1,
                max: 10,
                step: 0.1
            },
            defaultValue: 2.0,
            onChange: (value) => {
                animator.setSpeed(value);
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.size",
            name: "📏 Arrow Size",
            type: "slider",
            attrs: {
                min: 4,
                max: 30,
                step: 1
            },
            defaultValue: 12,
            onChange: (value) => {
                animator.setArrowSize(value);
            }
        });

        app.ui.settings.addSetting({
            id: "JamesDossAI.EnhancedLinks.color",
            name: "🎨 Arrow Color",
            type: "text",
            defaultValue: "#00ff00",
            onChange: (value) => {
                animator.setArrowColor(value);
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
    }
});
