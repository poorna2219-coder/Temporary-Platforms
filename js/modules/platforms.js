import { THEME } from '../config/constants.js';

/**
 * PlatformManager stores and renders sector geometry platforms.
 * Foundational support for solid and unstable (phase-ready) platform types.
 */
export class PlatformManager {
  constructor() {
    this.platforms = [];
  }

  load(platformDefs = []) {
    this.platforms = platformDefs.map((def, index) => ({
      id: def.id ?? `plat-${index}`,
      x: def.x,
      y: def.y,
      width: def.width,
      height: def.height,
      type: def.type ?? 'solid',
    }));
  }

  getCollidable() {
    return this.platforms;
  }

  update(_dt, _elapsedTime) {
    // Reserved for future phases (moving / collapsing platform timers)
  }

  render(ctx, elapsedTime = 0) {
    for (const platform of this.platforms) {
      const isUnstable = platform.type === 'unstable';
      const pulse = isUnstable ? 0.65 + 0.35 * Math.sin(elapsedTime * 4) : 1;

      ctx.save();

      // Platform dark metallic fill
      ctx.fillStyle = isUnstable ? 'rgba(42, 12, 68, 0.9)' : 'rgba(14, 16, 44, 0.92)';
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

      // Glowing top energy rail
      ctx.shadowBlur = 12;
      ctx.shadowColor = isUnstable ? THEME.purpleGlow : THEME.cyanGlow;
      ctx.fillStyle = isUnstable
        ? `rgba(176, 38, 255, ${pulse.toFixed(2)})`
        : THEME.cyan;
      ctx.fillRect(platform.x, platform.y, platform.width, 3);

      // Neon perimeter outline
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = isUnstable ? 'rgba(176, 38, 255, 0.7)' : 'rgba(0, 240, 255, 0.45)';
      ctx.strokeRect(platform.x + 0.5, platform.y + 0.5, platform.width - 1, platform.height - 1);

      ctx.restore();
    }
  }
}
