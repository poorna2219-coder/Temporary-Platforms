import { THEME } from '../config/constants.js';

/**
 * HazardManager tracks and renders dimensional hazards (void rifts, energy fields).
 * Foundation module ready for full hazard mechanics in subsequent phases.
 */
export class HazardManager {
  constructor() {
    this.hazards = [];
  }

  load(hazardDefs = []) {
    this.hazards = hazardDefs.map((def, index) => ({
      id: def.id ?? `haz-${index}`,
      x: def.x,
      y: def.y,
      width: def.width,
      height: def.height,
      type: def.type ?? 'void_rift',
      active: def.active !== false,
    }));
  }

  getActiveHazards() {
    return this.hazards.filter((h) => h.active);
  }

  update(_dt, _elapsedTime) {
    // Reserved for future phases (periodic pulses, collapsing rift expansion)
  }

  render(ctx, elapsedTime = 0) {
    for (const hazard of this.hazards) {
      if (!hazard.active) continue;

      const shimmer = 0.55 + 0.45 * Math.sin(elapsedTime * 6);

      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = THEME.magentaGlow;

      // Glowing plasma base
      ctx.fillStyle = `rgba(255, 42, 133, ${(0.28 + shimmer * 0.2).toFixed(2)})`;
      ctx.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);

      // Serrated neon energy spikes along top edge
      const spikeWidth = 14;
      const spikeCount = Math.max(1, Math.floor(hazard.width / spikeWidth));
      ctx.strokeStyle = THEME.magenta;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < spikeCount; i++) {
        const sx = hazard.x + i * spikeWidth;
        const tipX = sx + spikeWidth * 0.5;
        const endX = Math.min(hazard.x + hazard.width, sx + spikeWidth);
        ctx.moveTo(sx, hazard.y + hazard.height);
        ctx.lineTo(tipX, hazard.y + 2);
        ctx.lineTo(endX, hazard.y + hazard.height);
      }
      ctx.stroke();

      ctx.restore();
    }
  }
}
