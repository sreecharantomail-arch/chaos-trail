/**
 * Player.ts - Main Player Entity
 * 
 * Composes movement, animation, health, and combat components.
 * Acts as the facade for player functionality.
 * 
 * @description This is the main Player class that uses composition pattern
 * to combine multiple component systems (movement, animation, health)
 * into a single cohesive entity.
 * 
 * @example
 * ```typescript
 * const player = new Player({ x: 100, y: 200 });
 * player.setInputManager(inputManager);
 * 
 * // Game loop
 * function update(dt: number) {
 *   player.update(dt);
 *   player.render(ctx);
 * }
 * ```
 */

import { PLAYER, ENEMY, ITEM, EntityState, Direction } from '../../utils/Constants';
import { PlayerMovement } from './PlayerMovement';
import { PlayerAnimation } from './PlayerAnimation';
import { PlayerHealth } from './PlayerHealth';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration options for creating a Player instance
 */
export interface PlayerConfig {
  /** Initial X position in world coordinates */
  x: number;
  /** Initial Y position in world coordinates */
  y: number;
  /** Movement speed in pixels per second (default: from PLAYER.SPEED) */
  speed?: number;
  /** Jump force applied when jumping (default: from PLAYER.JUMP_FORCE) */
  jumpForce?: number;
  /** Maximum health points (default: from PLAYER.HEALTH) */
  maxHealth?: number;
  /** Number of allowed jumps (1 = single, 2 = double jump) (default: from PLAYER.MAX_JUMPS) */
  maxJumps?: number;
}

/**
 * Serialized player data for save/load functionality
 */
export interface PlayerSaveData {
  x: number;
  y: number;
  score: number;
  coins: number;
  keys: number;
  health: number;
}

/**
 * Bounding box for collision detection
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Center point of the player
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * Main Player Entity Class
 * 
 * The Player is the primary controllable entity in the game.
 * It uses composition to delegate responsibilities to specialized components:
 * - PlayerMovement: Handles physics and input-based movement
 * - PlayerAnimation: Manages sprite rendering and state visuals
 * - PlayerHealth: Tracks HP, damage, healing, and death
 */
export class Player {
  // ========================
  // Position and dimensions
  // ========================
  
  /** Current X position in world space */
  public x: number;
  
  /** Current Y position in world space */
  public y: number;
  
  /** Player width in pixels (for collision) */
  public width: number = PLAYER.WIDTH;
  
  /** Player height in pixels (for collision) */
  public height: number = PLAYER.HEIGHT;
  
  // ========================
  // Velocity
  // ========================
  
  /** Horizontal velocity in pixels/second */
  public velocityX: number = 0;
  
  /** Vertical velocity in pixels/second */
  public velocityY: number = 0;
  
  // ========================
  // State
  // ========================
  
  /** Current animation/action state */
  public state: EntityState = EntityState.IDLE;
  
  /** Current facing direction */
  public direction: Direction = Direction.RIGHT;
  
  /** Whether player is currently on ground */
  public isGrounded: boolean = false;
  
  /** Whether player is invincible (after taking damage) */
  public isInvincible: boolean = false;
  
  // ========================
  // Components (composition pattern)
  // ========================
  
  /** Movement component handling physics and input */
  public movement: PlayerMovement;
  
  /** Animation component handling rendering */
  public animation: PlayerAnimation;
  
  /** Health component managing HP */
  public health: PlayerHealth;
  
  // ========================
  // Stats / Inventory
  // ========================
  
  /** Current score */
  public score: number = 0;
  
  /** Collected coins count */
  public coins: number = 0;
  
  /** Collected keys count */
  public keys: number = 0;
  
  // ========================
  // Private members
  // ========================
  
  /** Reference to input manager (injected after construction) */
  private inputManager: any;
  
  /**
   * Creates a new Player instance
   * @param config - Configuration object with initial position and optional stats
   */
  constructor(config: PlayerConfig) {
    this.x = config.x;
    this.y = config.y;
    
    // Initialize components with composition pattern
    this.movement = new PlayerMovement(this, {
      speed: config.speed || PLAYER.SPEED,
      jumpForce: config.jumpForce || PLAYER.JUMP_FORCE,
      maxJumps: config.maxJumps || PLAYER.MAX_JUMPS,
    });
    
    this.animation = new PlayerAnimation(this);
    this.health = new PlayerHealth(this, {
      maxHealth: config.maxHealth || PLAYER.HEALTH,
    });
    
    console.log('[Player] Initialized at position:', config.x, config.y);
  }
  
  /**
   * Set the input manager reference for handling player input
   * @param inputManager - The InputManager instance to use
   */
  public setInputManager(inputManager: any): void {
    this.inputManager = inputManager;
    this.movement.setInputManager(inputManager);
  }
  
  /**
   * Update player state (called every frame)
   * @param deltaTime - Time elapsed since last update in seconds
   */
  public update(deltaTime: number): void {
    // Don't update if dead
    if (this.health.isDead) return;
    
    // Update all components
    this.movement.update(deltaTime);
    this.animation.update(deltaTime);
    this.health.update(deltaTime);
    
    // Apply velocity to position
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;
    
    // Emit position update event for other systems
    EventBus.emit(EVENTS.PLAYER_UPDATE, {
      x: this.x,
      y: this.y,
      state: this.state,
    });
  }
  
  /**
   * Render the player to the canvas
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (this.health.isDead) return;
    
    this.animation.render(context);
    
    // Debug: Draw hitbox (enable with debug flag)
    if (false) {
      context.strokeStyle = '#00ff00';
      context.lineWidth = 1;
      context.strokeRect(this.x, this.y, this.width, this.height);
    }
  }
  
  /**
   * Handle collision with ground or platforms
   * @param y - The Y position of the ground surface
   */
  public onGroundCollision(y: number): void {
    this.y = y - this.height;
    this.velocityY = 0;
    this.isGrounded = true;
    this.movement.resetJump();
    
    EventBus.emit(EVENTS.PLAYER_LAND, { 
      x: this.x, 
      y: this.y 
    });
  }
  
  /**
   * Handle collision with ceiling
   * @param y - The Y position of the ceiling bottom
   */
  public onCeilingCollision(y: number): void {
    this.y = y;
    this.velocityY = 0;
  }
  
  /**
   * Handle collision with walls
   * @param x - The X position of the wall surface
   * @param side - Which side was hit ('left' or 'right')
   */
  public onWallCollision(x: number, side: 'left' | 'right'): void {
    if (side === 'left') {
      this.x = x;
    } else {
      this.x = x - this.width;
    }
    this.velocityX = 0;
  }
  
  /**
   * Apply damage to the player
   * @param amount - Amount of damage to deal
   * @param sourceX - X position of damage source (for knockback direction)
   */
  public takeDamage(amount: number, sourceX: number = 0): void {
    if (this.isInvincible || this.health.isDead) return;
    
    const actualAmount = this.health.takeDamage(amount);
    
    if (actualAmount > 0) {
      this.startInvincibility();
      
      // Apply knockback away from source
      const knockbackDirection = this.x < sourceX ? -1 : 1;
      this.velocityX = knockbackDirection * (ENEMY.KNOCKBACK_FORCE || 300);
      this.velocityY = -200; // Upward knockback
      
      this.setState(EntityState.HURT);
      
      EventBus.emit(EVENTS.PLAYER_HURT, {
        damage: actualAmount,
        currentHealth: this.health.currentHealth,
        sourceX,
      });
    }
  }
  
  /**
   * Heal the player
   * @param amount - Amount of health to restore
   */
  public heal(amount: number): void {
    const healed = this.health.heal(amount);
    
    if (healed > 0) {
      EventBus.emit(EVENTS.PLAYER_HEAL, {
        amount: healed,
        currentHealth: this.health.currentHealth,
      });
    }
  }
  
  /**
   * Start invincibility frames (after taking damage)
   */
  public startInvincibility(): void {
    this.isInvincible = true;
    
    setTimeout(() => {
      this.isInvincible = false;
    }, PLAYER.INVINCIBILITY_DURATION);
  }
  
  /**
   * Collect a coin
   * @param value - Value of the coin (default: 10)
   */
  public collectCoin(value: number = ITEM.COIN_VALUE): void {
    this.coins += value;
    this.score += value;
    
    EventBus.emit(EVENTS.COIN_COLLECTED, {
      totalCoins: this.coins,
      value,
      x: this.x,
      y: this.y,
    });
  }
  
  /**
   * Collect a key
   */
  public collectKey(): void {
    this.keys++;
    
    EventBus.emit(EVENTS.KEY_COLLECTED, {
      totalKeys: this.keys,
      x: this.x,
      y: this.y,
    });
  }
  
  /**
   * Set the player's current state
   * @param newState - New EntityState to transition to
   */
  public setState(newState: EntityState): void {
    if (this.state !== newState) {
      const prevState = this.state;
      this.state = newState;
      this.animation.onStateChanged(prevState, newState);
    }
  }
  
  /**
   * Get the bounding box for collision detection
   * @returns BoundingBox representing player's collision area
   */
  public getBoundingBox(): BoundingBox {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }
  
  /**
   * Get the center point of the player
   * @returns Point2D with center coordinates
   */
  public getCenter(): Point2D {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }
  
  /**
   * Reset player to initial state (for respawning)
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.state = EntityState.IDLE;
    this.direction = Direction.RIGHT;
    this.isGrounded = false;
    this.isInvincible = false;
    this.health.reset();
    this.movement.reset();
    this.animation.reset();
  }
  
  /**
   * Serialize player data for saving
   * @returns PlayerSaveData object with current state
   */
  public serialize(): PlayerSaveData {
    return {
      x: Math.round(this.x),
      y: Math.round(this.y),
      score: this.score,
      coins: this.coins,
      keys: this.keys,
      health: this.health.currentHealth,
    };
  }
  
  /**
   * Load player data from saved state
   * @param data - Previously serialized player data
   */
  public deserialize(data: PlayerSaveData): void {
    this.x = data.x;
    this.y = data.y;
    this.score = data.score;
    this.coins = data.coins;
    this.keys = data.keys;
    this.health.currentHealth = data.health;
  }
  
  /**
   * Check if player can perform actions (not dead/dying)
   * @returns True if player is alive and can act
   */
  public isActive(): boolean {
    return !this.health.isDead && this.state !== EntityState.DYING;
  }
}

// ========================
// Constants
// ========================

// Coin value now imported from Constants.ITEM.COIN_VALUE

// Extend events module declaration
declare module '../../utils/Constants' {
  interface EventsType {
    PLAYER_UPDATE: 'PLAYER_UPDATE';
  }
}
(EVENTS as any).PLAYER_UPDATE = 'PLAYER_UPDATE';
