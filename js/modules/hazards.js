import { THEME } from '../config/constants.js';

/**
 * HazardManager tracks and renders dimensional hazards, including static void rifts
 * and moving laser beams.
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
      axis: def.axis ?? 'y',
      min: def.min ?? def.y,
      max: def.max ?? def.y,
      speed: def.speed ?? 0,
      dir: def.dir ?? 1,
    }));
  }

  getActiveHazards() {
    return this.hazards.filter((h) => h.active);
  }

  update(dt, _elapsedTime) {
    for (const h of this.hazards) {
      if (!h.active || h.type !== 'moving_laser' || h.speed <= 0) continue;

      if (h.axis === 'x') {
        h.x += h.speed * h.dir * dt;
        if (h.x >= h.max) {
          h.x = h.max;
          h.dir = -1;
        } else if (h.x <= h.min) {
          h.x = h.min;
          h.dir = 1;
        }
      } else {
        h.y += h.speed * h.dir * dt;
        if (h.y >= h.max) {
          h.y = h.max;
          h.dir = -1;
        } else if (h.y <= h.min) {
          h.y = h.min;
          h.dir = 1;
        }
      }
    }
  }

  render(ctx, elapsedTime = 0) {
    for (const hazard of this.hazards) {
      if (!hazard.active) continue;

      if (hazard.type === 'moving_laser') {
        this._renderMovingLaser(ctx, hazard, elapsedTime);
      } else {
        this._renderVoidRift(ctx, hazard, elapsedTime);
      }
    }
  }

  _renderMovingLaser(ctx, h, elapsedTime) {
    const pulse = 0.75 + 0.25 * Math.sin(elapsedTime * 12);
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = THEME.magentaGlow;

    ctx.fillStyle = `rgba(255, 42, 133, ${(0.75 * pulse).toFixed(2)})`;
    ctx.fillRect(h.x, h.y, h.width, h.height);

    // Bright inner core
    ctx.fillStyle = '#ffd6eb';
    if (h.width >= h.height) {
      ctx.fillRect(h.x + 2, h.y + h.height / 2 - 1, h.width - 4, 2);
    } else {
      ctx.fillRect(h.x + h.width / 2 - 1, h.y + 2, 2, h.height - 4);
    }

    // Emitter nodes at ends
    ctx.fillStyle = THEME.cyan;
    ctx.fillRect(h.x - 2, h.y - 2, 5, 5);
    ctx.fillRect(h.x + h.width - 3, h.y + h.height - 3, 5, 5);
    ctx.restore();
  }

  _renderVoidRift(ctx, hazard, elapsedTime) {
    const shimmer = 0.55 + 0.45 * Math.sin(elapsedTime * 6);

    ctx.save();
    ctx.shadowBlur = 14;
    ctx.shadowColor = THEME.magentaGlow;

    ctx.fillStyle = `rgba(255, 42, 133, ${(0.28 + shimmer * 0.2).toFixed(2)})`;
    ctx.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);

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
