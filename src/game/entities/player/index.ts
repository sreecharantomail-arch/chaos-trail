/**
 * Player Entity System - Barrel Export
 * 
 * Re-exports all player entity components and types.
 * Import from this file for clean imports:
 * 
 * @example
 * ```typescript
 * import { Player, PlayerConfig } from './player';
 * import { PlayerMovement, MovementConfig } from './player';
 * import { PlayerAnimation } from './player';
 * import { PlayerHealth, HealthConfig } from './player';
 * ```
 */

// Main Player entity
export { Player, PlayerConfig, PlayerSaveData, BoundingBox, Point2D } from './Player';

// Movement component
export { 
  PlayerMovement, 
  MovementConfig, 
  MovementState,
  EntityState as MovementEntityState 
} from './PlayerMovement';

// Animation component
export { PlayerAnimation } from './PlayerAnimation';

// Health component
export { 
  PlayerHealth, 
  HealthConfig,
  HealthChangeData,
  DeathEventData,
  RespawnEventData,
  MaxHealthIncreaseData 
} from './PlayerHealth';
