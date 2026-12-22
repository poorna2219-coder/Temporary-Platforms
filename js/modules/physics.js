import { PHYSICS_CONFIG } from '../config/constants.js';

/**
 * PhysicsSystem provides delta-time-based 2D kinematics primitives.
 */
export class PhysicsSystem {
  constructor(config = PHYSICS_CONFIG) {
    this.gravity = config.gravity;
    this.maxFallSpeed = config.maxFallSpeed;
  }

  /**
   * Apply downward gravitational acceleration to an entity with vy.
   */
  applyGravity(entity, dt, gravityScale = 1) {
    entity.vy += this.gravity * gravityScale * dt;
    if (entity.vy > this.maxFallSpeed) {
      entity.vy = this.maxFallSpeed;
    }
  }

  /**
   * Integrate horizontal and vertical velocities into 2D position.
   */
  integrateX(entity, dt) {
    entity.x += entity.vx * dt;
  }

  integrateY(entity, dt) {
    entity.y += entity.vy * dt;
  }

  /**
   * Smoothly damp horizontal velocity toward 0 using exponential decay.
   */
  applyHorizontalDamping(entity, dampingPerSecond, dt) {
    const factor = Math.exp(-dampingPerSecond * dt);
    entity.vx *= factor;
    if (Math.abs(entity.vx) < 1) {
      entity.vx = 0;
    }
  }
}
