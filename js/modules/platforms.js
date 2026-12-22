import { DIFFICULTY_CONFIG, THEME } from '../config/constants.js';

/**
 * PlatformManager stores static/unstable level platforms and manages
 * the signature G0528 Temporary Platforms mechanic with an energy resource system.
 */
export class PlatformManager {
  constructor() {
    this.platforms = [];
    this.temporaryPlatforms = [];
    this.particles = [];

    this.tempWidth = 104;
    this.tempHeight = 16;
    this.difficulty = 'NORMAL';
    this.cooldownDuration = DIFFICULTY_CONFIG.NORMAL.platformCooldown;
    this.cooldownTimer = 0;

    // Platform energy resource system
    this.maxEnergy = 100;
    this.energy = 100;
    this.energyCost = 25;
    this.energyRegenRate = 14; // energy / s
    this.regenDelayDuration = 0.35; // brief pause after spending energy
    this.regenDelayTimer = 0;
    this.isRegenerating = false;

    this.deniedFeedback = null;
    this._tempCounter = 0;
  }

  setDifficulty(difficultyKey) {
    const cfg = DIFFICULTY_CONFIG[difficultyKey] || DIFFICULTY_CONFIG.NORMAL;
    this.difficulty = cfg.label;
    this.cooldownDuration = cfg.platformCooldown;
  }

  getEnergyPercent() {
    return Math.round((this.energy / this.maxEnergy) * 100);
  }

  isLowEnergy() {
    return this.energy < this.energyCost;
  }

  load(platformDefs = []) {
    this.platforms = platformDefs.map((def, index) => ({
      id: def.id ?? `plat-${index}`,
      x: def.x,
      y: def.y,
      width: def.width,
      height: def.height,
      type: def.type ?? 'solid',
      isTemporary: false,
    }));
    this.temporaryPlatforms = [];
    this.particles = [];
    this.cooldownTimer = 0;
    this.energy = this.maxEnergy;
    this.regenDelayTimer = 0;
    this.isRegenerating = false;
    this.deniedFeedback = null;
  }

  getCollidable() {
    const activeTemp = this.temporaryPlatforms.filter((p) => !p.disintegrated);
    return [...this.platforms, ...activeTemp];
  }

  getCooldownProgress() {
    if (this.cooldownTimer <= 0) return 1;
    return 1 - this.cooldownTimer / this.cooldownDuration;
  }

  /**
   * Compute a valid candidate rectangle in front of (grounded) or beneath (airborne) the player.
   */
  _computeCandidateRect(player, worldWidth, worldHeight) {
    const w = this.tempWidth;
    const h = this.tempHeight;
    let x;
    let y;

    if (!player.isGrounded) {
      x = player.x + player.width / 2 - w / 2 + player.facing * 12;
      y = player.y + player.height + 6;
    } else {
      x =
        player.facing >= 0
          ? player.x + player.width + 12
          : player.x - w - 12;
      y = player.y + player.height - 6;
    }

    x = Math.max(4, Math.min(worldWidth - w - 4, x));
    y = Math.max(40, Math.min(worldHeight - h - 4, y));

    return { x, y, width: w, height: h };
  }

  /**
   * Attempt to materialize a temporary holographic platform using the E-key.
   * Returns { created: boolean, reason?: 'cooldown' | 'blocked' }.
   */
  tryCreateTemporaryPlatform(player, collision, worldWidth, worldHeight) {
    const candidate = this._computeCandidateRect(player, worldWidth, worldHeight);

    if (this.cooldownTimer > 0) {
      this._triggerDenied(candidate, 'COOLDOWN');
      return { created: false, reason: 'cooldown' };
    }

    if (this.energy < this.energyCost) {
      this._triggerDenied(candidate, 'LOW ENERGY');
      return { created: false, reason: 'low_energy' };
    }

    // Prevent creation inside solid obstacles or existing platforms
    const solids = this.getCollidable();
    for (const solid of solids) {
      if (collision.intersects(candidate, solid)) {
        this._triggerDenied(candidate, 'BLOCKED');
        return { created: false, reason: 'blocked' };
      }
    }

    this._tempCounter += 1;
    this.temporaryPlatforms.push({
      id: `temp-${this._tempCounter}`,
      x: candidate.x,
      y: candidate.y,
      width: candidate.width,
      height: candidate.height,
      type: 'temporary',
      isTemporary: true,
      used: false,
      disintegrating: false,
      disintegrated: false,
      materializeTimer: 0.18,
      disintegrateTimer: 0.26,
    });

    this.energy = Math.max(0, this.energy - this.energyCost);
    this.regenDelayTimer = this.regenDelayDuration;
    this.cooldownTimer = this.cooldownDuration;
    this._spawnParticles(candidate, THEME.cyan, 10, -35);
    return { created: true };
  }

  /**
   * Triggered immediately when the player lands on a temporary platform.
   * Each temporary platform supports only ONE successful landing.
   */
  triggerTemporaryUse(platform) {
    if (!platform || !platform.isTemporary || platform.used) return;
    platform.used = true;
    platform.disintegrating = true;
    this._spawnParticles(platform, THEME.purple, 16, -65);
  }

  _triggerDenied(rect, label) {
    this.deniedFeedback = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      label,
      timer: 0.35,
    };
  }

  _spawnParticles(rect, color, count, upwardBias) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: rect.x + Math.random() * rect.width,
        y: rect.y + Math.random() * rect.height,
        vx: (Math.random() - 0.5) * 140,
        vy: upwardBias + (Math.random() - 0.5) * 70,
        size: 2 + Math.random() * 2.5,
        alpha: 1,
        color,
      });
    }
  }

  update(dt, _elapsedTime) {
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    // Energy regeneration over time
    if (this.regenDelayTimer > 0) {
      this.regenDelayTimer = Math.max(0, this.regenDelayTimer - dt);
      this.isRegenerating = false;
    } else if (this.energy < this.maxEnergy) {
      this.energy = Math.min(this.maxEnergy, this.energy + this.energyRegenRate * dt);
      this.isRegenerating = true;
    } else {
      this.isRegenerating = false;
    }

    if (this.deniedFeedback) {
      this.deniedFeedback.timer -= dt;
      if (this.deniedFeedback.timer <= 0) {
        this.deniedFeedback = null;
      }
    }

    // Update temporary platforms (materialization & disintegration)
    for (let i = this.temporaryPlatforms.length - 1; i >= 0; i--) {
      const p = this.temporaryPlatforms[i];
      if (p.materializeTimer > 0) {
        p.materializeTimer = Math.max(0, p.materializeTimer - dt);
      }

      if (p.disintegrating) {
        p.disintegrateTimer -= dt;
        if (p.disintegrateTimer <= 0) {
          p.disintegrated = true;
          this.temporaryPlatforms.splice(i, 1);
        }
      }
    }

    // Update holographic particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha -= dt * 2.6;
      if (pt.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx, elapsedTime = 0) {
    // 1. Static & unstable level platforms
    for (const platform of this.platforms) {
      const isUnstable = platform.type === 'unstable';
      const pulse = isUnstable ? 0.65 + 0.35 * Math.sin(elapsedTime * 4) : 1;

      ctx.save();
      ctx.fillStyle = isUnstable ? 'rgba(42, 12, 68, 0.9)' : 'rgba(14, 16, 44, 0.92)';
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

      ctx.shadowBlur = 12;
      ctx.shadowColor = isUnstable ? THEME.purpleGlow : THEME.cyanGlow;
      ctx.fillStyle = isUnstable
        ? `rgba(176, 38, 255, ${pulse.toFixed(2)})`
        : THEME.cyan;
      ctx.fillRect(platform.x, platform.y, platform.width, 3);

      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = isUnstable ? 'rgba(176, 38, 255, 0.7)' : 'rgba(0, 240, 255, 0.45)';
      ctx.strokeRect(platform.x + 0.5, platform.y + 0.5, platform.width - 1, platform.height - 1);
      ctx.restore();
    }

    // 2. Temporary holographic platforms
    for (const p of this.temporaryPlatforms) {
      const matProgress = 1 - p.materializeTimer / 0.18;
      const disProgress = p.disintegrating ? Math.max(0, p.disintegrateTimer / 0.26) : 1;
      const alpha = Math.min(1, matProgress) * disProgress;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Holographic fill
      ctx.fillStyle = p.disintegrating
        ? 'rgba(176, 38, 255, 0.28)'
        : 'rgba(0, 240, 255, 0.18)';
      ctx.fillRect(p.x, p.y, p.width, p.height);

      // Holographic scanlines
      ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
      for (let sx = p.x + 6; sx < p.x + p.width - 4; sx += 12) {
        ctx.fillRect(sx, p.y + 3, 4, p.height - 6);
      }

      // Glowing cyan outline
      ctx.shadowBlur = 16;
      ctx.shadowColor = p.disintegrating ? THEME.purpleGlow : THEME.cyanGlow;
      ctx.strokeStyle = p.disintegrating ? THEME.magenta : THEME.cyan;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 1, p.y + 1, p.width - 2, p.height - 2);

      ctx.restore();
    }

    // 3. Denied / unavailable visual feedback
    if (this.deniedFeedback) {
      const d = this.deniedFeedback;
      const alpha = Math.min(1, d.timer / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = THEME.magenta;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.shadowBlur = 12;
      ctx.shadowColor = THEME.magentaGlow;
      ctx.strokeRect(d.x, d.y, d.width, d.height);

      ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = THEME.magenta;
      ctx.textAlign = 'center';
      ctx.fillText(d.label, d.x + d.width / 2, d.y - 6);
      ctx.restore();
    }

    // 4. Holographic particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.fillStyle = pt.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }
  }
}
