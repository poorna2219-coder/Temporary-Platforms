/**
 * CollisionSystem handles axis-aligned bounding box (AABB) detection and resolution.
 */
export class CollisionSystem {
  /**
   * Basic AABB overlap test in 2D space.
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
   * Resolve horizontal overlaps against solid platforms.
   */
  resolveHorizontal(entity, platforms) {
    for (const platform of platforms) {
      if (!this.intersects(entity, platform)) continue;

      if (entity.vx > 0) {
        entity.x = platform.x - entity.width;
        entity.vx = 0;
      } else if (entity.vx < 0) {
        entity.x = platform.x + platform.width;
        entity.vx = 0;
      }
    }
  }

  /**
   * Resolve vertical overlaps against solid platforms and update grounded state.
   */
  resolveVertical(entity, platforms) {
    entity.isGrounded = false;

    for (const platform of platforms) {
      if (!this.intersects(entity, platform)) continue;

      if (entity.vy > 0) {
        entity.y = platform.y - entity.height;
        entity.vy = 0;
        entity.isGrounded = true;
      } else if (entity.vy < 0) {
        entity.y = platform.y + platform.height;
        entity.vy = 0;
      }
    }
  }

  /**
   * Return the first active hazard overlapping the entity, or null.
   */
  findHazardOverlap(entity, hazards) {
    for (const hazard of hazards) {
      if (!hazard.active) continue;
      if (this.intersects(entity, hazard)) {
        return hazard;
      }
    }
    return null;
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
