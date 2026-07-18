/**
 * PhysicsSystem.ts - Physics System
 * 
 * Handles physics calculations for entities.
 */

import { PHYSICS } from '../utils/Constants';

export interface PhysicsBody {
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  mass: number;
  isGrounded: boolean;
  friction: number;
}

export class PhysicsSystem {
  private gravity: number = PHYSICS.GRAVITY;
  private maxFallSpeed: number = PHYSICS.MAX_FALL_SPEED;
  private friction: number = PHYSICS.FRICTION;

  /**
   * Update physics for an entity
   */
  public update(body: PhysicsBody, deltaTime: number): void {
    // Apply gravity
    if (!body.isGrounded) {
      body.velocityY += this.gravity * deltaTime;
      
      // Cap fall speed
      if (body.velocityY > this.maxFallSpeed) {
        body.velocityY = this.maxFallSpeed;
      }
    }

    // Apply friction
    if (body.isGrounded) {
      body.velocityX *= body.friction || this.friction;
      
      // Stop if very slow
      if (Math.abs(body.velocityX) < PHYSICS.MIN_VELOCITY) {
        body.velocityX = 0;
      }
    } else {
      body.velocityX *= PHYSICS.AIR_FRICTION;
    }
  }

  /**
   * Set gravity strength
   */
  public setGravity(gravity: number): void {
    this.gravity = gravity;
  }

  /**
   * Get current gravity
   */
  public getGravity(): number {
    return this.gravity;
  }

  /**
   * Check and resolve collision between two bodies
   */
  public resolveCollision(a: PhysicsBody, b: PhysicsBody): { collided: boolean; resolveX: number; resolveY: number } {
    // AABB collision detection
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    if (overlapX <= 0 || overlapY <= 0) {
      return { collided: false, resolveX: 0, resolveY: 0 };
    }

    // Resolve along axis of least penetration
    let resolveX = 0;
    let resolveY = 0;

    if (overlapX < overlapY) {
      resolveX = a.x < b.x ? -overlapX : overlapX;
    } else {
      resolveY = a.y < b.y ? -overlapY : overlapY;
    }

    return { collided: true, resolveX, resolveY };
  }

  /**
   * Apply impulse to body
   */
  public applyImpulse(body: PhysicsBody, forceX: number, forceY: number): void {
    body.velocityX += forceX / body.mass;
    body.velocityY += forceY / body.mass;
  }
}

export default PhysicsSystem;
