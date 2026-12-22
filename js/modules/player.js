import { THEME } from '../config/constants.js';

/**
 * Player represents the futuristic astronaut runner in NEON VOID.
 * Features acceleration/deceleration/friction, variable jump height,
 * 5 procedural animation states, dynamic ground shadow, and glowing movement trails.
 */
export class Player {
  constructor(spawn = { x: 100, y: 520 }) {
    this.width = 34;
    this.height = 50;

    // Movement & physics tuning
    this.maxSpeed = 340; // px / s
    this.groundAccel = 2400; // px / s^2
    this.groundFriction = 2600; // px / s^2
    this.airAccel = 1650; // px / s^2
    this.airDrag = 650; // px / s^2
    this.jumpSpeed = 660; // px / s
    this.jumpCutGravityScale = 2.45;
    this.fallGravityScale = 1.15;

    // Responsiveness helpers
    this.coyoteDuration = 0.09;
    this.jumpBufferDuration = 0.1;

    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
    this.wasGrounded = false;
    this.stability = 100;

    // Animation & visual effects state
    this.animState = 'idle'; // 'idle' | 'running' | 'jumping' | 'falling' | 'landing'
    this.animTime = 0;
    this.landingTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.trail = [];
    this._trailSpawnTimer = 0;
    this.landingSparks = [];
    this.isDying = false;
    this.deathTimer = 0;
    this.deathDuration = 0.45;
    this.deathParticles = [];
  }

  startDeath() {
    if (this.isDying) return;
    this.isDying = true;
    this.deathTimer = this.deathDuration;
    this.vx = 0;
    this.vy = 0;
    this.deathParticles = [];

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const speed = 80 + Math.random() * 190;
      this.deathParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3,
        color: i % 2 === 0 ? THEME.cyan : THEME.magenta,
        alpha: 1,
      });
    }
  }

  updateDeath(dt) {
    if (!this.isDying) return false;
    this.deathTimer = Math.max(0, this.deathTimer - dt);
    for (const p of this.deathParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = this.deathTimer / this.deathDuration;
    }
    return this.deathTimer <= 0;
  }

  reset(spawn = { x: 100, y: 520 }) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
    this.wasGrounded = false;
    this.stability = 100;
    this.animState = 'idle';
    this.animTime = 0;
    this.landingTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.trail = [];
    this._trailSpawnTimer = 0;
    this.landingSparks = [];
    this.isDying = false;
    this.deathTimer = 0;
    this.deathDuration = 0.45;
    this.deathParticles = [];
  }

  startDeath() {
    if (this.isDying) return;
    this.isDying = true;
    this.deathTimer = this.deathDuration;
    this.vx = 0;
    this.vy = 0;
    this.deathParticles = [];

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const speed = 80 + Math.random() * 190;
      this.deathParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3,
        color: i % 2 === 0 ? THEME.cyan : THEME.magenta,
        alpha: 1,
      });
    }
  }

  updateDeath(dt) {
    if (!this.isDying) return false;
    this.deathTimer = Math.max(0, this.deathTimer - dt);
    for (const p of this.deathParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = this.deathTimer / this.deathDuration;
    }
    return this.deathTimer <= 0;
  }

  /**
   * Apply horizontal acceleration, deceleration/friction, variable jump, and gravity.
   */
  updateInputAndForces(dt, input, physics) {
    this.wasGrounded = this.isGrounded;

    // Coyote & jump buffer timers
    if (this.isGrounded) {
      this.coyoteTimer = this.coyoteDuration;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.isJumpPressed()) {
      this.jumpBufferTimer = this.jumpBufferDuration;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Horizontal acceleration, deceleration & friction
    const axis = input.getHorizontalAxis();
    const accel = this.isGrounded ? this.groundAccel : this.airAccel;
    const decel = this.isGrounded ? this.groundFriction : this.airDrag;

    if (axis !== 0) {
      this.facing = axis;
      // Snappier turnaround when reversing direction
      const reversing = Math.sign(this.vx) !== 0 && Math.sign(this.vx) !== axis;
      const effectiveAccel = reversing ? accel * 1.65 : accel;
      this.vx += axis * effectiveAccel * dt;

      if (Math.abs(this.vx) > this.maxSpeed) {
        this.vx = axis * this.maxSpeed;
      }
    } else {
      // Apply friction / air drag toward 0
      const drop = decel * dt;
      if (Math.abs(this.vx) <= drop) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * drop;
      }
    }

    // Execute jump if buffered and within coyote window
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -this.jumpSpeed;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landingTimer = 0;
    }

    // Variable jump height: release jump early to cut ascent
    let gravityScale = 1;
    if (this.vy < 0 && !input.isJumpHeld()) {
      gravityScale = this.jumpCutGravityScale;
    } else if (this.vy > 0) {
      gravityScale = this.fallGravityScale;
    }

    physics.applyGravity(this, dt, gravityScale);
  }

  /**
   * Update animation state machine and glowing movement trail after collision resolution.
   */
  updatePostCollision(dt) {
    this.animTime += dt;

    // Detect landing transition
    if (!this.wasGrounded && this.isGrounded) {
      this.landingTimer = 0.14;
      this._spawnLandingSparks();
    }

    if (this.landingTimer > 0) {
      this.landingTimer = Math.max(0, this.landingTimer - dt);
    }

    // Determine animation state
    if (!this.isGrounded) {
      this.animState = this.vy < 0 ? 'jumping' : 'falling';
    } else if (this.landingTimer > 0) {
      this.animState = 'landing';
    } else if (Math.abs(this.vx) > 22) {
      this.animState = 'running';
    } else {
      this.animState = 'idle';
    }

    // Spawn glowing trail segments when moving or airborne
    const speed = Math.hypot(this.vx, this.vy);
    this._trailSpawnTimer -= dt;
    if (speed > 75 && this._trailSpawnTimer <= 0) {
      this._trailSpawnTimer = 0.028;
      this.trail.push({
        x: this.x,
        y: this.y,
        facing: this.facing,
        alpha: 0.45,
        isAirborne: !this.isGrounded,
      });
      if (this.trail.length > 10) {
        this.trail.shift();
      }
    }

    // Fade existing trail segments
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * 2.4;
      if (this.trail[i].alpha <= 0) {
        this.trail.splice(i, 1);
      }
    }

    // Update landing spark particles
    for (let i = this.landingSparks.length - 1; i >= 0; i--) {
      const s = this.landingSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.alpha -= dt * 3.8;
      if (s.alpha <= 0) {
        this.landingSparks.splice(i, 1);
      }
    }
  }

  _spawnLandingSparks() {
    const cx = this.x + this.width / 2;
    const footY = this.y + this.height;
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      this.landingSparks.push({
        x: cx + dir * (4 + Math.random() * 6),
        y: footY - 2,
        vx: dir * (45 + Math.random() * 75),
        vy: -18 - Math.random() * 35,
        alpha: 0.9,
      });
    }
  }

  /**
   * Render ground shadow, glowing movement trail, and futuristic cyan astronaut.
   */
  render(ctx, elapsedTime = 0, platforms = []) {
    if (this.isDying) {
      for (const p of this.deathParticles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }
      return;
    }

    this._renderShadow(ctx, platforms);
    this._renderTrail(ctx);
    this._renderLandingSparks(ctx);
    this._renderAstronaut(ctx, elapsedTime);
  }

  _renderLandingSparks(ctx) {
    for (const s of this.landingSparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fillStyle = THEME.cyan;
      ctx.shadowBlur = 8;
      ctx.shadowColor = THEME.cyanGlow;
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      ctx.restore();
    }
  }

  _renderShadow(ctx, platforms) {
    if (!platforms || platforms.length === 0) return;

    const footY = this.y + this.height;
    const centerX = this.x + this.width / 2;
    let nearestY = null;

    for (const p of platforms) {
      const overlapsX = this.x + this.width > p.x + 2 && this.x < p.x + p.width - 2;
      if (overlapsX && p.y >= footY - 4) {
        if (nearestY === null || p.y < nearestY) {
          nearestY = p.y;
        }
      }
    }

    if (nearestY === null) return;

    const dist = Math.max(0, nearestY - footY);
    if (dist > 260) return;

    const t = 1 - dist / 260;
    const rx = (this.width * 0.62) * (0.45 + 0.55 * t);
    const ry = 4.5 * (0.5 + 0.5 * t);

    ctx.save();
    ctx.fillStyle = `rgba(0, 240, 255, ${(0.22 * t).toFixed(3)})`;
    ctx.shadowBlur = 10;
    ctx.shadowColor = THEME.purpleGlow;
    ctx.beginPath();
    ctx.ellipse(centerX, nearestY + 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderTrail(ctx) {
    for (const seg of this.trail) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, seg.alpha * 0.55);
      ctx.fillStyle = seg.isAirborne ? THEME.purple : THEME.cyan;
      ctx.shadowBlur = 12;
      ctx.shadowColor = seg.isAirborne ? THEME.purpleGlow : THEME.cyanGlow;
      ctx.fillRect(seg.x + 6, seg.y + 8, this.width - 12, this.height - 14);
      ctx.restore();
    }
  }

  _renderAstronaut(ctx, elapsedTime) {
    const cx = this.x + this.width / 2;
    const bottomY = this.y + this.height;

    // Procedural animation offsets
    let bobY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let lean = 0;
    let legSwing = 0;
    let armSwing = 0;

    if (this.animState === 'idle') {
      bobY = Math.sin(elapsedTime * 3.4) * 1.6;
    } else if (this.animState === 'running') {
      const cycle = this.animTime * 15;
      bobY = Math.abs(Math.sin(cycle)) * -2.8;
      lean = this.facing * 0.08;
      legSwing = Math.sin(cycle) * 7;
      armSwing = -Math.sin(cycle) * 6;
    } else if (this.animState === 'jumping') {
      scaleX = 0.92;
      scaleY = 1.08;
      legSwing = -3;
      armSwing = -5;
    } else if (this.animState === 'falling') {
      scaleX = 0.95;
      scaleY = 1.05;
      legSwing = 3;
      armSwing = -7;
    } else if (this.animState === 'landing') {
      const p = this.landingTimer / 0.14;
      scaleX = 1 + 0.14 * p;
      scaleY = 1 - 0.14 * p;
    }

    ctx.save();
    ctx.translate(cx, bottomY + bobY);
    ctx.rotate(lean);
    ctx.scale(scaleX, scaleY);

    // Jetpack / thruster pack on back
    const packX = this.facing >= 0 ? -15 : 8;
    ctx.fillStyle = '#19143a';
    ctx.strokeStyle = THEME.purple;
    ctx.lineWidth = 1.4;
    ctx.fillRect(packX, -34, 7, 18);
    ctx.strokeRect(packX, -34, 7, 18);

    // Thruster flame when jumping or moving fast
    if (this.animState === 'jumping' || Math.abs(this.vx) > 200) {
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = THEME.cyanGlow;
      ctx.fillStyle = THEME.cyan;
      const flameH = this.animState === 'jumping' ? 10 + Math.sin(elapsedTime * 40) * 3 : 5;
      ctx.fillRect(packX + 1.5, -16, 4, flameH);
      ctx.restore();
    }

    // Articulated legs
    ctx.strokeStyle = THEME.cyan;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 8;
    ctx.shadowColor = THEME.cyanGlow;

    ctx.beginPath();
    ctx.moveTo(-5, -16);
    ctx.lineTo(-5 + legSwing, -2);
    ctx.moveTo(5, -16);
    ctx.lineTo(5 - legSwing, -2);
    ctx.stroke();

    // Armored torso
    ctx.fillStyle = '#0c1938';
    ctx.strokeStyle = THEME.cyan;
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -34, 20, 19);
    ctx.strokeRect(-10, -34, 20, 19);

    // Glowing cyan chest core
    ctx.shadowColor = THEME.purpleGlow;
    ctx.fillStyle = THEME.purple;
    ctx.fillRect(-4, -29, 8, 8);
    ctx.fillStyle = THEME.cyan;
    ctx.fillRect(-2, -27, 4, 4);

    // Trailing / swinging arm
    ctx.strokeStyle = '#8ef8ff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(this.facing * 2, -31);
    ctx.lineTo(this.facing * 6 + armSwing * 0.5, -19);
    ctx.stroke();

    // Futuristic astronaut helmet
    ctx.shadowColor = THEME.cyanGlow;
    ctx.fillStyle = '#11224a';
    ctx.strokeStyle = THEME.cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -50, 22, 17, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor slit
    ctx.fillStyle = THEME.cyan;
    const visorX = this.facing >= 0 ? -2 : -8;
    ctx.fillRect(visorX, -45, 10, 6);

    ctx.restore();
  }
}
