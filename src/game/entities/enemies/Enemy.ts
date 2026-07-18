/**
 * Enemy.ts - Base Enemy Class
 * 
 * Abstract base class for all enemy types.
 * Provides common enemy functionality:
 * - Health and damage
 * - AI states (patrol, chase, attack)
 * - Collision handling
 * - Death/drops
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { ENEMY, EntityState, Direction } from '../../utils/Constants';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration interface for creating enemies
 */
export interface EnemyConfig {
  /** Initial X position */
  x: number;
  /** Initial Y position */
  y: number;
  /** Enemy width in pixels (default: 32) */
  width?: number;
  /** Enemy height in pixels (default: 32) */
  height?: number;
  /** Maximum health points (default: 30) */
  health?: number;
  /** Damage dealt on attack (default: 10) */
  damage?: number;
  /** Movement speed (default: ENEMY.PATROL_SPEED) */
  speed?: number;
  /** Player detection range in pixels (default: ENEMY.DETECTION_RANGE) */
  detectionRange?: number;
  /** Attack range in pixels (default: ENEMY.ATTACK_RANGE) */
  attackRange?: number;
  /** Score value when killed (default: 100) */
  scoreValue?: number;
  /** Coins dropped on death (default: 5) */
  coinDrop?: number;
}

/**
 * Abstract base class for all enemy entities.
 * 
 * This class provides the foundation for all enemy types in the game,
 * including:
 * - Position and dimension management
 * - Health and combat system
 * - AI state machine framework
 * - Physics and collision callbacks
 * - Knockback system
 * - Death and loot dropping
 * 
 * @example
 * ```typescript
 * class CustomEnemy extends Enemy {
 *   protected runAI(deltaTime: number): void {
 *     // Custom AI behavior
 *   }
 *   
 *   public render(context: CanvasRenderingContext2D): void {
 *     // Custom rendering
 *   }
 * }
 * ```
 */
export abstract class Enemy {
  // ============================================================================
  // Position and Dimensions
  // ============================================================================
  
  /** X position in world coordinates */
  public x: number;
  
  /** Y position in world coordinates */
  public y: number;
  
  /** Width of enemy hitbox in pixels */
  public width: number;
  
  /** Height of enemy hitbox in pixels */
  public height: number;
  
  // ============================================================================
  // Combat Stats
  // ============================================================================
  
  /** Current health points */
  public health: number;
  
  /** Maximum health points */
  public maxHealth: number;
  
  /** Damage dealt per attack */
  public damage: number;
  
  /** Score awarded when killed */
  public scoreValue: number;
  
  /** Number of coins dropped on death */
  public coinDrop: number;
  
  // ============================================================================
  // Movement
  // ============================================================================
  
  /** Horizontal velocity */
  public velocityX: number = 0;
  
  /** Vertical velocity */
  public velocityY: number = 0;
  
  /** Base movement speed */
  public speed: number;
  
  /** Current facing direction */
  public direction: Direction = Direction.LEFT;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Current entity state for animations/AI */
  public state: EntityState = EntityState.IDLE;
  
  /** Whether this enemy is active and should update/render */
  public isActive: boolean = true;
  
  /** Whether enemy is currently on ground */
  public isGrounded: boolean = false;
  
  // ============================================================================
  // AI
  // ============================================================================
  
  /** Player or target reference */
  protected target: any | null = null;
  
  /** Distance at which enemy detects player */
  public detectionRange: number;
  
  /** Distance at which enemy can attack */
  public attackRange: number;
  
  // ============================================================================
  // Timers
  // ============================================================================
  
  /** General purpose state timer */
  protected stateTimer: number = 0;
  
  /** Cooldown timer between attacks */
  protected attackCooldown: number = 0;
  
  /** Elapsed time tracker for animations/effects */
  protected elapsedTime: number = 0;
  
  // ============================================================================
  // Knockback
  // ============================================================================
  
  /** Horizontal knockback velocity */
  protected knockbackVelocityX: number = 0;
  
  /** Vertical knockback velocity */
  protected knockbackVelocityY: number = 0;
  
  /** Whether enemy is currently being knocked back */
  protected isKnockedBack: boolean = false;
  
  /**
   * Creates a new Enemy instance.
   * 
   * @param config - Configuration object for the enemy
   */
  constructor(config: EnemyConfig) {
    this.x = config.x;
    this.y = config.y;
    this.width = config.width || 32;
    this.height = config.height || 32;
    this.health = config.health || 30;
    this.maxHealth = this.health;
    this.damage = config.damage || 10;
    this.speed = config.speed || ENEMY.PATROL_SPEED;
    this.detectionRange = config.detectionRange || ENEMY.DETECTION_RANGE;
    this.attackRange = config.attackRange || ENEMY.ATTACK_RANGE;
    this.scoreValue = config.scoreValue || 100;
    this.coinDrop = config.coinDrop || 5;
  }
  
  // ============================================================================
  // Target Management
  // ============================================================================
  
  /**
   * Set the target entity (usually the player).
   * 
   * @param target - The target entity to track
   */
  public setTarget(target: any): void {
    this.target = target;
  }
  
  /**
   * Get the current target.
   * 
   * @returns The current target or null if none set
   */
  public getTarget(): any | null {
    return this.target;
  }
  
  // ============================================================================
  // Update Loop
  // ============================================================================
  
  /**
   * Update enemy state (called each frame).
   * 
   * Handles:
   * - Timer updates
   * - Knockback physics
   * - AI behavior execution
   * - Gravity application
   * - Position updates
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;
    
    // Update internal timers
    this.updateTimers(deltaTime);
    
    // Update elapsed time for animations
    this.elapsedTime += deltaTime * 1000;
    
    // Handle knockback state
    if (this.isKnockedBack) {
      this.updateKnockback(deltaTime);
      return;
    }
    
    // Run AI behavior (implemented by subclasses)
    this.runAI(deltaTime);
    
    // Apply gravity to non-grounded enemies
    this.applyGravity(deltaTime);
    
    // Apply velocities to position
    this.x += (this.velocityX + this.knockbackVelocityX) * deltaTime;
    this.y += (this.velocityY + this.knockbackVelocityY) * deltaTime;
  }
  
  // ============================================================================
  // Abstract Methods
  // ============================================================================
  
  /**
   * Render the enemy to the canvas.
   * 
   * @param context - Canvas 2D rendering context
   */
  public abstract render(context: CanvasRenderingContext2D): void;
  
  /**
   * Run AI behavior logic.
   * 
   * Override this method in subclasses to implement
   * specific enemy behavior patterns.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected abstract runAI(deltaTime: number): void;
  
  // ============================================================================
  // Combat System
  // ============================================================================
  
  /**
   * Apply damage to this enemy.
   * 
   * Triggers knockback, state changes, and death check.
   * Emits ENEMY_DAMAGED event.
   * 
   * @param amount - Amount of damage to apply
   * @param fromX - X position of damage source (for knockback direction)
   */
  public takeDamage(amount: number, fromX: number = 0): void {
    if (!this.isActive) return;
    
    this.health -= amount;
    
    // Apply knockback away from damage source
    const knockbackDir = this.x < fromX ? -1 : 1;
    this.knockbackVelocityX = knockbackDir * ENEMY.KNOCKBACK_FORCE;
    this.knockbackVelocityY = -200; // Upward knockback
    this.isKnockedBack = true;
    this.stateTimer = ENEMY.KNOCKBACK_DURATION;
    
    // Update state to hurt
    this.setState(EntityState.HURT);
    
    // Emit damage event
    EventBus.emit(EVENTS.ENEMY_DAMAGED, {
      enemy: this,
      damage: amount,
      remainingHealth: this.health,
    });
    
    // Check for death
    if (this.health <= 0) {
      this.die();
    }
  }
  
  /**
   * Handle enemy death.
   * 
   * Deactivates enemy and emits ENEMY_KILLED event
   * with score and coin drop information.
   */
  protected die(): void {
    this.isActive = false;
    this.setState(EntityState.DEAD);
    
    // Emit kill event with loot data
    EventBus.emit(EVENTS.ENEMY_KILLED, {
      enemy: this,
      x: this.x,
      y: this.y,
      scoreValue: this.scoreValue,
      coinDrop: this.coinDrop,
    });
  }
  
  /**
   * Perform an attack against the target.
   * 
   * Checks cooldown and target existence before attacking.
   * Emits ENEMY_ATTACK event on successful attack.
   */
  protected performAttack(): void {
    if (this.attackCooldown > 0 || !this.target) return;
    
    // Emit attack event (combat system handles actual damage)
    EventBus.emit(EVENTS.ENEMY_ATTACK, {
      enemy: this,
      damage: this.damage,
      x: this.x,
      y: this.y,
    });
    
    // Set attack cooldown
    this.attackCooldown = 1000; // 1 second cooldown
    this.setState(EntityState.ATTACKING);
  }
  
  // ============================================================================
  // Utility Methods
  // ============================================================================
  
  /**
   * Calculate distance to the target.
   * 
   * @returns Distance in pixels, or Infinity if no target
   */
  protected getDistanceToTarget(): number {
    if (!this.target) return Infinity;
    
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  /**
   * Get the direction toward the target.
   * 
   * @returns Direction enum value (LEFT or RIGHT)
   */
  protected getDirectionToTarget(): Direction {
    if (!this.target) return this.direction;
    return this.target.x > this.x ? Direction.RIGHT : Direction.LEFT;
  }
  
  // ============================================================================
  // Timer Management
  // ============================================================================
  
  /**
   * Update all internal timers.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected updateTimers(deltaTime: number): void {
    if (this.stateTimer > 0) {
      this.stateTimer -= deltaTime * 1000;
    }
    if (this.attackCooldown > 0) {
      this.attackCooldown -= deltaTime * 1000;
    }
  }
  
  // ============================================================================
  // Knockback System
  // ============================================================================
  
  /**
   * Update knockback physics.
   * 
   * Decelerates knockback velocity until it stops.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected updateKnockback(deltaTime: number): void {
    // Decelerate knockback
    this.knockbackVelocityX *= 0.9;
    this.knockbackVelocityY *= 0.9;
    
    // Check if knockback has ended
    if (Math.abs(this.knockbackVelocityX) < 1 && Math.abs(this.knockbackVelocityY) < 1) {
      this.knockbackVelocityX = 0;
      this.knockbackVelocityY = 0;
      this.isKnockedBack = false;
      this.setState(EntityState.IDLE);
    }
  }
  
  // ============================================================================
  // Physics
  // ============================================================================
  
  /**
   * Apply gravity to the enemy.
   * 
   * Only applies if enemy is not grounded.
   * Has a maximum fall speed cap.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected applyGravity(deltaTime: number): void {
    if (!this.isGrounded) {
      this.velocityY += 980 * deltaTime; // Gravity acceleration
      
      // Cap fall speed
      if (this.velocityY > 600) {
        this.velocityY = 600;
      }
    }
  }
  
  // ============================================================================
  // State Management
  // ============================================================================
  
  /**
   * Set the enemy's state.
   * 
   * @param newState - New EntityState value
   */
  protected setState(newState: EntityState): void {
    this.state = newState;
  }
  
  // ============================================================================
  // Collision Helpers
  // ============================================================================
  
  /**
   * Get the axis-aligned bounding box for this enemy.
   * 
   * @returns Bounding box with x, y, width, height
   */
  public getBoundingBox() {
    return { 
      x: this.x, 
      y: this.y, 
      width: this.width, 
      height: this.height 
    };
  }
  
  /**
   * Handle ground collision callback.
   * 
   * Called by the collision system when enemy lands on ground.
   * 
   * @param y - Y position of the ground surface
   */
  public onGroundCollision(y: number): void {
    this.y = y - this.height;
    this.velocityY = 0;
    this.isGrounded = true;
  }
  
  /**
   * Handle wall collision callback.
   * 
   * Called by the collision system when enemy hits a wall.
   * Automatically reverses direction.
   * 
   * @param x - X position of the wall surface
   * @param side - Which side was hit ('left' or 'right')
   */
  public onWallCollision(x: number, side: 'left' | 'right'): void {
    if (side === 'left') {
      this.x = x + this.width;
    } else {
      this.x = x - this.width;
    }
    this.velocityX = 0;
    this.direction = this.direction === Direction.LEFT ? Direction.RIGHT : Direction.LEFT;
  }
  
  // ============================================================================
  // Reset / Pooling
  // ============================================================================
  
  /**
   * Reset enemy to initial state for object pooling.
   * 
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.health = this.maxHealth;
    this.velocityX = 0;
    this.velocityY = 0;
    this.isActive = true;
    this.isGrounded = false;
    this.isKnockedBack = false;
    this.knockbackVelocityX = 0;
    this.knockbackVelocityY = 0;
    this.setState(EntityState.IDLE);
    this.elapsedTime = 0;
    this.stateTimer = 0;
    this.attackCooldown = 0;
  }
}

// ============================================================================
// Event Type Extensions
// ============================================================================

/** Additional enemy-related events */
declare module '../../utils/Constants' {
  interface EventsType {
    /** Emitted when an enemy takes damage */
    ENEMY_DAMAGED: 'ENEMY_DAMAGED';
    /** Emitted when an enemy performs an attack */
    ENEMY_ATTACK: 'ENEMY_ATTACK';
  }
}

// Register additional events
(EVENTS as any).ENEMY_DAMAGED = 'ENEMY_DAMAGED';
(EVENTS as any).ENEMY_ATTACK = 'ENEMY_ATTACK';

export default Enemy;
