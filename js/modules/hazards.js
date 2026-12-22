import { THEME } from '../config/constants.js';

/**
 * HazardManager provides a reusable environmental hazard system supporting:
 * - moving_laser: patrolling laser beams
 * - electric_barrier: cycling electric arcs with telegraph warning phase
 * - rotating_blade: spinning neon energy blades
 * - falling_block: falling energy blocks with top warning indicator
 * - static_spikes: stationary neon spikes
 * - moving_obstacle: solid-looking moving energy obstacle blocks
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
      type: def.type ?? 'static_spikes',
      active: def.active !== false,
      axis: def.axis ?? 'y',
      min: def.min ?? (def.axis === 'x' ? def.x : def.y),
      max: def.max ?? (def.axis === 'x' ? def.x : def.y),
      speed: def.speed ?? 0,
      dir: def.dir ?? 1,
      spawnY: def.spawnY ?? -40,
      angle: def.angle ?? 0,
      spinSpeed: def.spinSpeed ?? 4.5,
      // Cycle & warning state (used by electric_barrier & falling_block)
      cycleDuration: def.cycleDuration ?? 3.2,
      activeDuration: def.activeDuration ?? 1.6,
      warningDuration: def.warningDuration ?? 0.65,
      cycleTimer: def.phaseOffset ?? 0,
      warningActive: false,
      hitboxPadding: def.hitboxPadding ?? 3,
    }));
  }

  /**
   * Return active hazards with slightly inset, fair collision bounds.
   */
  getActiveHazards() {
    const activeList = [];
    for (const h of this.hazards) {
      if (!h.active) continue;
      const pad = h.hitboxPadding;
      activeList.push({
        id: h.id,
        type: h.type,
        x: h.x + pad,
        y: h.y + pad,
        width: Math.max(4, h.width - pad * 2),
        height: Math.max(4, h.height - pad * 2),
      });
    }
    return activeList;
  }

  update(dt, _elapsedTime) {
    for (const h of this.hazards) {
      if (h.type === 'moving_laser' || h.type === 'moving_obstacle') {
        this._updatePatrol(h, dt);
      } else if (h.type === 'rotating_blade') {
        h.angle += h.spinSpeed * dt;
      } else if (h.type === 'electric_barrier' || h.type === 'timed_laser') {
        h.cycleTimer = (h.cycleTimer + dt) % h.cycleDuration;
        const warnStart = h.cycleDuration - h.activeDuration - h.warningDuration;
        const activeStart = h.cycleDuration - h.activeDuration;
        h.warningActive = h.cycleTimer >= warnStart && h.cycleTimer < activeStart;
        h.active = h.cycleTimer >= activeStart;
      } else if (h.type === 'falling_block' || h.type === 'falling_hazard') {
        if (h.y < 0) {
          h.warningActive = true;
        } else {
          h.warningActive = false;
        }
        h.y += h.speed * dt;
        if (h.y > 750) {
          h.y = h.spawnY;
        }
      }
    }
  }

  _updatePatrol(h, dt) {
    if (h.speed <= 0) return;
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

  render(ctx, elapsedTime = 0) {
    for (const hazard of this.hazards) {
      if (hazard.type === 'moving_laser') {
        this._renderMovingLaser(ctx, hazard, elapsedTime);
      } else if (hazard.type === 'timed_laser') {
        this._renderTimedLaser(ctx, hazard, elapsedTime);
      } else if (hazard.type === 'electric_barrier') {
        this._renderElectricBarrier(ctx, hazard, elapsedTime);
      } else if (hazard.type === 'rotating_blade') {
        this._renderRotatingBlade(ctx, hazard);
      } else if (hazard.type === 'falling_block' || hazard.type === 'falling_hazard') {
        this._renderFallingBlock(ctx, hazard, elapsedTime);
      } else if (hazard.type === 'moving_obstacle') {
        this._renderMovingObstacle(ctx, hazard, elapsedTime);
      } else {
        this._renderStaticSpikes(ctx, hazard, elapsedTime);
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

    ctx.fillStyle = '#ffd6eb';
    if (h.width >= h.height) {
      ctx.fillRect(h.x + 2, h.y + h.height / 2 - 1, h.width - 4, 2);
    } else {
      ctx.fillRect(h.x + h.width / 2 - 1, h.y + 2, 2, h.height - 4);
    }

    ctx.fillStyle = THEME.cyan;
    ctx.fillRect(h.x - 2, h.y - 2, 5, 5);
    ctx.fillRect(h.x + h.width - 3, h.y + h.height - 3, 5, 5);
    ctx.restore();
  }

  _renderTimedLaser(ctx, h, elapsedTime) {
    ctx.save();
    // Hazard emitter indicators
    ctx.fillStyle = THEME.cyan;
    ctx.fillRect(h.x - 2, h.y - 2, 5, 5);
    ctx.fillRect(h.x + h.width - 3, h.y + h.height - 3, 5, 5);

    if (h.warningActive) {
      const blink = 0.4 + 0.55 * Math.sin(elapsedTime * 26);
      ctx.strokeStyle = `rgba(255, 42, 133, ${blink.toFixed(2)})`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(h.x, h.y, h.width, h.height);
    } else if (h.active) {
      this._renderMovingLaser(ctx, h, elapsedTime);
    }
    ctx.restore();
  }

  _renderElectricBarrier(ctx, h, elapsedTime) {
    ctx.save();

    // Emitter caps always visible
    ctx.fillStyle = '#1b1442';
    ctx.strokeStyle = THEME.cyan;
    ctx.lineWidth = 1.5;
    ctx.fillRect(h.x - 2, h.y, h.width + 4, 6);
    ctx.strokeRect(h.x - 2, h.y, h.width + 4, 6);
    ctx.fillRect(h.x - 2, h.y + h.height - 6, h.width + 4, 6);
    ctx.strokeRect(h.x - 2, h.y + h.height - 6, h.width + 4, 6);

    if (h.warningActive) {
      // Telegraph warning flicker
      const blink = 0.35 + 0.45 * Math.sin(elapsedTime * 28);
      ctx.strokeStyle = `rgba(255, 42, 133, ${blink.toFixed(2)})`;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(h.x + 2, h.y + 6, Math.max(2, h.width - 4), h.height - 12);
    } else if (h.active) {
      ctx.shadowBlur = 14;
      ctx.shadowColor = THEME.cyanGlow;
      ctx.strokeStyle = THEME.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const midX = h.x + h.width / 2;
      const steps = 6;
      const segH = (h.height - 12) / steps;
      ctx.moveTo(midX, h.y + 6);
      for (let i = 1; i < steps; i++) {
        const jitter = Math.sin(elapsedTime * 45 + i * 2.1) * (h.width * 0.42);
        ctx.lineTo(midX + jitter, h.y + 6 + i * segH);
      }
      ctx.lineTo(midX, h.y + h.height - 6);
      ctx.stroke();
    }

    ctx.restore();
  }

  _renderRotatingBlade(ctx, h) {
    const cx = h.x + h.width / 2;
    const cy = h.y + h.height / 2;
    const r = Math.min(h.width, h.height) / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(h.angle);
    ctx.shadowBlur = 14;
    ctx.shadowColor = THEME.magentaGlow;

    // 4-point cyber saw teeth
    ctx.fillStyle = THEME.magenta;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.48;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Inner cyan hub
    ctx.fillStyle = THEME.cyan;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderFallingBlock(ctx, h, elapsedTime) {
    ctx.save();

    // Top warning indicator while block is above screen
    if (h.warningActive) {
      const blink = 0.45 + 0.55 * Math.sin(elapsedTime * 18);
      ctx.globalAlpha = blink;
      ctx.fillStyle = THEME.magenta;
      ctx.font = 'bold 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▼', h.x + h.width / 2, 22);
      ctx.restore();
      return;
    }

    ctx.shadowBlur = 14;
    ctx.shadowColor = THEME.magentaGlow;
    ctx.fillStyle = '#240b36';
    ctx.strokeStyle = THEME.magenta;
    ctx.lineWidth = 2;
    ctx.fillRect(h.x, h.y, h.width, h.height);
    ctx.strokeRect(h.x + 1, h.y + 1, h.width - 2, h.height - 2);

    ctx.fillStyle = THEME.cyan;
    ctx.fillRect(h.x + h.width / 2 - 3, h.y + h.height / 2 - 3, 6, 6);
    ctx.restore();
  }

  _renderMovingObstacle(ctx, h, elapsedTime) {
    const pulse = 0.7 + 0.3 * Math.sin(elapsedTime * 6);
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = THEME.purpleGlow;
    ctx.fillStyle = 'rgba(42, 12, 68, 0.92)';
    ctx.strokeStyle = `rgba(255, 42, 133, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.fillRect(h.x, h.y, h.width, h.height);
    ctx.strokeRect(h.x + 1, h.y + 1, h.width - 2, h.height - 2);
    ctx.restore();
  }

  _renderStaticSpikes(ctx, hazard, elapsedTime) {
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
