/**
 * CollisionHelper.ts - Collision Detection Utilities
 * 
 * AABB, Circle, and raycasting collision detection.
 */

export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Circle {
  x: number;
  y: number;
  radius: number;
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface CollisionResult {
  collided: boolean;
  overlapX: number;
  overlapY: number;
  normalX: number;
  normalY: number;
  depth: number;
}

export class CollisionHelper {
  /**
   * AABB vs AABB collision detection
   */
  static rectVsRect(a: Rectangle, b: Rectangle): CollisionResult {
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    if (overlapX > 0 && overlapY > 0) {
      // Calculate collision normal (direction of least penetration)
      let normalX = 0;
      let normalY = 0;

      if (overlapX < overlapY) {
        normalX = (a.x + a.width / 2) < (b.x + b.width / 2) ? -1 : 1;
      } else {
        normalY = (a.y + a.height / 2) < (b.y + b.height / 2) ? -1 : 1;
      }

      return {
        collided: true,
        overlapX,
        overlapY,
        normalX,
        normalY,
        depth: Math.min(overlapX, overlapY),
      };
    }

    return {
      collided: false,
      overlapX: 0,
      overlapY: 0,
      normalX: 0,
      normalY: 0,
      depth: 0,
    };
  }

  /**
   * Circle vs Circle collision detection
   */
  static circleVsCircle(a: Circle, b: Circle): boolean {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < a.radius + b.radius;
  }

  /**
   * Rectangle vs Circle collision detection
   */
  static rectVsCircle(rect: Rectangle, circle: Circle): boolean {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
    
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    
    return (dx * dx + dy * dy) < (circle.radius * circle.radius);
  }

  /**
   * Point vs Rectangle check
   */
  static pointVsRect(px: number, py: number, rect: Rectangle): boolean {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  }

  /**
   * Point vs Circle check
   */
  static pointVsCircle(px: number, py: number, circle: Circle): boolean {
    const dx = px - circle.x;
    const dy = py - circle.y;
    return Math.sqrt(dx * dx + dy * dy) <= circle.radius;
  }

  /**
   * Resolve AABB collision by pushing objects apart
   */
  static resolveAABB(moving: Rectangle, stationary: Rectangle): Vector2 {
    const result = CollisionHelper.rectVsRect(moving, stationary);
    
    if (!result.collided) {
      return { x: 0, y: 0 };
    }

    let resolveX = 0;
    let resolveY = 0;

    if (result.overlapX < result.overlapY) {
      resolveX = result.normalX * result.depth;
    } else {
      resolveY = result.normalY * result.depth;
    }

    return { x: resolveX, y: resolveY };
  }

  /**
   * Raycast against rectangles
   */
  static raycast(
    origin: Vector2,
    direction: Vector2,
    maxDistance: number,
    targets: Rectangle[]
  ): { hit: boolean; point: Vector2; distance: number; normal: Vector2 } | null {
    let closestHit = null;
    let closestDist = maxDistance;

    for (const target of targets) {
      const hit = CollisionHelper.rayVsRect(origin, direction, target);
      if (hit.hit && hit.distance < closestDist) {
        closestDist = hit.distance;
        closestHit = hit;
      }
    }

    return closestHit;
  }

  private static rayVsRect(
    origin: Vector2,
    direction: Vector2,
    rect: Rectangle
  ): { hit: boolean; point: Vector2; distance: number; normal: Vector2 } | null {
    // Simplified ray-AABB intersection
    const invDir = { x: 1 / direction.x, y: 1 / direction.y };
    
    let tmin = -Infinity;
    let tmax = Infinity;

    if (invDir.x !== 0) {
      const t1 = (rect.x - origin.x) * invDir.x;
      const t2 = (rect.x + rect.width - origin.x) * invDir.x;
      tmin = Math.max(tmin, Math.min(t1, t2));
      tmax = Math.min(tmax, Math.max(t1, t2));
    }

    if (invDir.y !== 0) {
      const t1 = (rect.y - origin.y) * invDir.y;
      const t2 = (rect.y + rect.height - origin.y) * invDir.y;
      tmin = Math.max(tmin, Math.min(t1, t2));
      tmax = Math.min(tmax, Math.max(t1, t2));
    }

    if (tmax >= tmin && tmin >= 0) {
      return {
        hit: true,
        point: {
          x: origin.x + direction.x * tmin,
          y: origin.y + direction.y * tmin,
        },
        distance: tmin,
        normal: { x: 0, y: 0 }, // Would need more calculation
      };
    }

    return null;
  }

  /**
   * Sweep test for moving AABB
   */
  static sweepAABB(
    moving: Rectangle,
    velocity: Vector2,
    stationary: Rectangle
  ): { collision: boolean; time: number; normal: Vector2; position: Vector2 } {
    // Simple sweep implementation
    if (velocity.x === 0 && velocity.y === 0) {
      const collides = CollisionHelper.rectVsRect(moving, stationary).collided;
      return {
        collision: collides,
        time: collides ? 0 : 1,
        normal: { x: 0, y: 0 },
        position: { x: moving.x, y: moving.y },
      };
    }

    // Predict next position
    const nextPos = {
      x: moving.x + velocity.x,
      y: moving.y + velocity.y,
    };

    const nextRect = {
      x: nextPos.x,
      y: nextPos.y,
      width: moving.width,
      height: moving.height,
    };

    const result = CollisionHelper.rectVsRect(nextRect, stationary);

    return {
      collision: result.collided,
      time: result.collided ? 1 : 1,
      normal: { x: result.normalX, y: result.normalY },
      position: result.collided ? { x: moving.x, y: moving.y } : nextPos,
    };
  }
}
