/**
 * CollisionSystem handles rectangular AABB detection, solid platform/obstacle
 * resolution, landing-from-above detection, and edge-triggered hazard contacts.
 */
export class CollisionSystem {
  constructor() {
    this._activeHazardIds = new Set();
  }

  /**
   * Reset tracked contact state (e.g., on level load or player respawn).
   */
  resetContacts() {
    this._activeHazardIds.clear();
  }

  /**
   * Rectangular AABB overlap test in 2D space.
   */
  intersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  /**
   * Resolve horizontal overlaps against solid platforms and static obstacles.
   * Returns true if a horizontal wall/obstacle contact occurred.
   */
  resolveHorizontal(entity, solids) {
    let hitWall = false;

    for (const solid of solids) {
      if (!this.intersects(entity, solid)) continue;

      if (entity.vx > 0) {
        entity.x = solid.x - entity.width;
        entity.vx = 0;
        hitWall = true;
      } else if (entity.vx < 0) {
        entity.x = solid.x + solid.width;
        entity.vx = 0;
        hitWall = true;
      }
    }

    return hitWall;
  }

  /**
   * Resolve vertical overlaps against solid platforms and static obstacles.
   * Detects landing from above and prevents passing through solid surfaces.
   */
  resolveVertical(entity, solids) {
    const wasGrounded = entity.isGrounded;
    entity.isGrounded = false;

    let landed = false;
    let hitCeiling = false;
    let landedPlatform = null;

    for (const solid of solids) {
      if (!this.intersects(entity, solid)) continue;

      if (entity.vy >= 0) {
        entity.y = solid.y - entity.height;
        entity.vy = 0;
        entity.isGrounded = true;
        landedPlatform = solid;
        if (!wasGrounded) {
          landed = true;
        }
      } else if (entity.vy < 0) {
        entity.y = solid.y + solid.height;
        entity.vy = 0;
        hitCeiling = true;
      }
    }

    return { landed, hitCeiling, landedPlatform };
  }

  /**
   * Edge-triggered hazard overlap check: returns a hazard only on initial contact
   * to prevent unintended repeated collision events across consecutive frames.
   */
  detectHazardContact(entity, hazards) {
    let newContact = null;
    const currentlyTouching = new Set();

    for (const hazard of hazards) {
      if (!hazard.active) continue;
      if (this.intersects(entity, hazard)) {
        currentlyTouching.add(hazard.id);
        if (!this._activeHazardIds.has(hazard.id) && !newContact) {
          newContact = hazard;
        }
      }
    }

    this._activeHazardIds = currentlyTouching;
    return newContact;
  }

  /**
   * Check whether the entity overlaps a level exit portal.
   */
  isInsidePortal(entity, portal) {
    if (!portal) return false;
    return this.intersects(entity, portal);
  }

  /**
   * Keep entity inside horizontal and top world boundaries;
   * return true if entity fell into the void below worldHeight.
   */
  constrainToBounds(entity, worldWidth, worldHeight) {
    if (entity.x < 0) {
      entity.x = 0;
      entity.vx = 0;
    } else if (entity.x + entity.width > worldWidth) {
      entity.x = worldWidth - entity.width;
      entity.vx = 0;
    }

    if (entity.y < 0) {
      entity.y = 0;
      if (entity.vy < 0) {
        entity.vy = 0;
      }
    }

    return entity.y > worldHeight + 40;
  }
}
