/**
 * physicsConfig.ts - Physics Configuration
 */

export interface PhysicsConfig {
  gravity: number;
  maxFallSpeed: number;
  friction: number;
  airFriction: number;
  groundFriction: number;
  bounceFactor: number;
  minVelocity: number;
  positionCorrection: number;
}

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  gravity: 980,
  maxFallSpeed: 800,
  friction: 0.85,
  airFriction: 0.98,
  groundFriction: 0.9,
  bounceFactor: 0.3,
  minVelocity: 0.1,
  positionCorrection: 0.01,
};
