/**
 * CollisionSystem.ts - Collision Detection System
 * 
 * Manages collision detection between game objects.
 */

import { CollisionHelper, Rectangle } from '../utils/CollisionHelper';

export interface Collidable {
  getBoundingBox(): Rectangle;
  onCollision?(other: Collidable, result: any): void;
  collisionLayer?: number;
  collisionMask?: number;
}

export class CollisionSystem {
  private collidables: Collidable[] = [];

  /**
   * Register a collidable object
   */
  public register(collidable: Collidable): void {
    this.collidables.push(collidable);
  }

  /**
   * Unregister a collidable object
   */
  public unregister(collidable: Collidable): void {
    const index = this.collidables.indexOf(collidable);
    if (index > -1) {
      this.collidables.splice(index, 1);
    }
  }

  /**
   * Check all collisions (call after updating positions)
   */
  public checkCollisions(): Array<{ a: Collidable; b: Collidable; result: any }> {
    const collisions: Array<{ a: Collidable; b: Collidable; result: any }> = [];

    for (let i = 0; i < this.collidables.length; i++) {
      for (let j = i + 1; j < this.collidables.length; j++) {
        const a = this.collidables[i];
        const b = this.collidables[j];

        // Check layer mask
        if (a.collisionMask && !(a.collisionMask & (b.collisionLayer || 0))) continue;
        if (b.collisionMask && !(b.collisionMask & (a.collisionLayer || 0))) continue;

        const boxA = a.getBoundingBox();
        const boxB = b.getBoundingBox();

        const result = CollisionHelper.rectVsRect(boxA, boxB);

        if (result.collided) {
          collisions.push({ a, b, result });

          // Notify objects
          a.onCollision?.(b, result);
          b.onCollision?.(a, result);
        }
      }
    }

    return collisions;
  }

  /**
   * Check collision between specific objects
   */
  public checkCollision(a: Collidable, b: Collidable): any | null {
    const boxA = a.getBoundingBox();
    const boxB = b.getBoundingBox();

    const result = CollisionHelper.rectVsRect(boxA, boxB);
    return result.collided ? result : null;
  }

  /**
   * Query for collidables at a point
   */
  public queryPoint(x: number, y: number): Collidable[] {
    const results: Collidable[] = [];

    for (const collidable of this.collidables) {
      const box = collidable.getBoundingBox();
      if (
        x >= box.x &&
        x <= box.x + box.width &&
        y >= box.y &&
        y <= box.y + box.height
      ) {
        results.push(collidable);
      }
    }

    return results;
  }

  /**
   * Query for collidables in an area
   */
  public queryArea(area: Rectangle): Collidable[] {
    const results: Collidable[] = [];

    for (const collidable of this.collidables) {
      const box = collidable.getBoundingBox();
      const result = CollisionHelper.rectVsRect(area, box);
      if (result.collided) {
        results.push(collidable);
      }
    }

    return results;
  }

  /**
   * Clear all registered collidables
   */
  public clear(): void {
    this.collidables = [];
  }
}

export default CollisionSystem;
