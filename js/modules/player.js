import { THEME } from '../config/constants.js';

/**
 * Player represents the controllable runner entity in the 2D coordinate system.
 * Implements foundational movement and rendering; advanced abilities belong to future phases.
 */
export class Player {
  constructor(spawn = { x: 100, y: 520 }) {
    this.width = 34;
    this.height = 48;
    this.moveSpeed = 320; // px / s
    this.jumpSpeed = 640; // px / s
    this.stability = 100;

    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
  }

  reset(spawn = { x: 100, y: 520 }) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.isGrounded = false;
    this.stability = 100;
  }

  /**
   * Apply input intent and gravity for the current delta-time step.
   */
  updateInputAndForces(dt, input, physics) {
    const axis = input.getHorizontalAxis();
    if (axis !== 0) {
      this.vx = axis * this.moveSpeed;
      this.facing = axis;
    } else {
      physics.applyHorizontalDamping(this, 18, dt);
    }

    if (input.isJumpPressed() && this.isGrounded) {
      this.vy = -this.jumpSpeed;
      this.isGrounded = false;
    }

    physics.applyGravity(this, dt);
  }

  render(ctx, elapsedTime = 0) {
    const pulse = 0.75 + 0.25 * Math.sin(elapsedTime * 5);

    ctx.save();

    // Outer neon aura
    ctx.shadowBlur = 16;
    ctx.shadowColor = THEME.cyanGlow;

    // Suit chassis
    ctx.fillStyle = '#0d1533';
    ctx.strokeStyle = THEME.cyan;
    ctx.lineWidth = 2;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

    // Purple dimensional core
    ctx.shadowColor = THEME.purpleGlow;
    ctx.fillStyle = `rgba(176, 38, 255, ${pulse.toFixed(2)})`;
    const coreW = 12;
    const coreH = 14;
    ctx.fillRect(
      this.x + (this.width - coreW) / 2,
      this.y + 20,
      coreW,
      coreH
    );

    // Directional cyber visor
    ctx.shadowColor = THEME.cyanGlow;
    ctx.fillStyle = THEME.cyan;
    const visorX = this.facing >= 0 ? this.x + this.width - 14 : this.x + 4;
    ctx.fillRect(visorX, this.y + 8, 10, 5);

    ctx.restore();
  }
}
