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

    this.platformSizes = [
      { key: 'COMPACT', width: 76, height: 16 },
      { key: 'STANDARD', width: 104, height: 16 },
      { key: 'WIDE', width: 136, height: 16 },
    ];
    this.sizeIndex = 1; // Default: STANDARD
    this.maxCreationRange = 135; // px from player center
    this.usageCount = 0; // platforms created
    this.usedCount = 0; // platforms successfully landed on
    this.previewState = null;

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

  getCurrentSize() {
    return this.platformSizes[this.sizeIndex];
  }

  cycleSize() {
    this.sizeIndex = (this.sizeIndex + 1) % this.platformSizes.length;
    return this.getCurrentSize();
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

  load(platformDefs = [], options = {}) {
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
    this.maxEnergy = typeof options.maxEnergy === 'number' ? options.maxEnergy : 100;
    this.energy = this.maxEnergy;
    this.regenDelayTimer = 0;
    this.isRegenerating = false;
    this.usageCount = 0;
    this.usedCount = 0;
    this.previewState = null;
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
    const size = this.getCurrentSize();
    const w = size.width;
    const h = size.height;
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
   * Evaluate placement validity against range, cooldown, energy, solids, and hazards.
   */
  evaluatePlacement(player, collision, hazards, worldWidth, worldHeight) {
    const rect = this._computeCandidateRect(player, worldWidth, worldHeight);

    const playerCx = player.x + player.width / 2;
    const playerCy = player.y + player.height / 2;
    const rectCx = rect.x + rect.width / 2;
    const rectCy = rect.y + rect.height / 2;
    const dist = Math.hypot(rectCx - playerCx, rectCy - playerCy);

    if (dist > this.maxCreationRange) {
      return { rect, valid: false, reason: 'OUT OF RANGE' };
    }

    const solids = this.getCollidable();
    for (const solid of solids) {
      if (collision.intersects(rect, solid)) {
        return { rect, valid: false, reason: 'BLOCKED' };
      }
    }

    for (const hazard of hazards) {
      if (collision.intersects(rect, hazard)) {
        return { rect, valid: false, reason: 'HAZARD' };
      }
    }

    if (this.cooldownTimer > 0) {
      return { rect, valid: false, reason: 'COOLDOWN' };
    }

    if (this.energy < this.energyCost) {
      return { rect, valid: false, reason: 'LOW ENERGY' };
    }

    return { rect, valid: true, reason: null };
  }

  updatePreview(player, collision, hazards, worldWidth, worldHeight) {
    this.previewState = this.evaluatePlacement(
      player,
      collision,
      hazards,
      worldWidth,
      worldHeight
    );
  }

  /**
   * Attempt to materialize a temporary holographic platform using the E-key.
   * Returns { created: boolean, reason?: string }.
   */
  tryCreateTemporaryPlatform(player, collision, hazards, worldWidth, worldHeight) {
    const check = this.evaluatePlacement(player, collision, hazards, worldWidth, worldHeight);
    if (!check.valid) {
      this._triggerDenied(check.rect, check.reason);
      return { created: false, reason: check.reason };
    }

    const candidate = check.rect;
    this._tempCounter += 1;
    this.usageCount += 1;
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
    if (!platform || !platform.isTemporary || platform.used) return false;
    platform.used = true;
    platform.disintegrating = true;
    this.usedCount += 1;
    this._spawnParticles(platform, THEME.purple, 16, -65);
    return true;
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
    if (this.particles.length > 60) {
      this.particles.splice(0, this.particles.length - 60);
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

      // Durability visualization (1/1 integrity pip above platform)
      const durW = 24;
      const durX = p.x + p.width / 2 - durW / 2;
      const durY = p.y - 6;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(10, 8, 28, 0.85)';
      ctx.fillRect(durX, durY, durW, 3);
      ctx.fillStyle = p.used ? THEME.magenta : THEME.cyan;
      ctx.fillRect(durX, durY, p.used ? 0 : durW, 3);

      ctx.restore();
    }

    // 2.5 Holographic Ghost Placement Preview (cyan = valid, red = invalid)
    if (this.previewState) {
      const { rect, valid } = this.previewState;
      const previewColor = valid ? THEME.cyan : '#ff3355';
      ctx.save();
      ctx.globalAlpha = 0.42 + 0.15 * Math.sin(elapsedTime * 6);
      ctx.fillStyle = valid ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 51, 85, 0.14)';
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      ctx.strokeStyle = previewColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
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
