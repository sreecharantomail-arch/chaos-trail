/**
 * PlayerMovement.ts - Movement Component
 * 
 * Handles all player movement including:
 * - Walking/Running horizontal movement
 * - Jumping (single and double jump support)
 * - Dashing with cooldown
 * - Gravity application and fall speed limiting
 * - Coyote time and jump buffering for responsive controls
 * 
 * @description This component implements platformer-style movement with
 * modern quality-of-life features like coyote time (allows jumping slightly
 * after leaving a ledge) and jump buffering (registers jump input before landing).
 * 
 * @example
 * ```typescript
 * const movement = new PlayerMovement(player, {
 *   speed: 200,
 *   jumpForce: -400,
 *   maxJumps: 2,
 * });
 * movement.setInputManager(inputManager);
 * 
 * // In game loop
 * movement.update(deltaTime);
 * ```
 */

import { PLAYER, Direction } from '../../utils/Constants';
import InputManager from '../../managers/InputManager';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration options for the Movement component
 */
export interface MovementConfig {
  /** Horizontal movement speed in pixels/second */
  speed: number;
  /** Vertical force applied when jumping (negative = upward) */
  jumpForce: number;
  /** Maximum number of jumps allowed (1 = single, 2 = double jump) */
  maxJumps: number;
}

/**
 * Movement state information for external queries
 */
export interface MovementState {
  /** Currently dashing */
  isDashing: boolean;
  /** Remaining dash cooldown in ms */
  dashCooldown: number;
  /** Jumps remaining */
  jumpsRemaining: number;
  /** Current coyote time in ms */
  coyoteTimer: number;
}

/**
 * Entity states used by movement
 */
export enum EntityState {
  IDLE = 'IDLE',
  WALKING = 'WALKING',
  RUNNING = 'RUNNING',
  JUMPING = 'JUMPING',
  FALLING = 'FALLING',
  ATTACKING = 'ATTACKING',
  HURT = 'HURT',
  DYING = 'DYING',
  DEAD = 'DEAD',
  DASHING = 'DASHING',
}

/**
 * PlayerMovement Component
 * 
 * Responsible for all physics-based movement of the player entity.
 * Implements smooth platformer controls with advanced features.
 */
export class PlayerMovement {
  // ========================
  // Private members
  // ========================
  
  /** Reference to parent Player entity */
  private player: any;
  
  /** Movement configuration */
  private config: MovementConfig;
  
  /** Input manager reference */
  private inputManager: InputManager | null = null;
  
  // ========================
  // Jump state
  // ========================
  
  /** Number of jumps remaining (resets on ground contact) */
  private jumpsRemaining: number;
  
  /** Coyote time accumulator (ms) - allows jumping after leaving ledge */
  private coyoteTimer: number = 0;
  
  /** Jump buffer accumulator (ms) - stores jump input before landing */
  private jumpBufferTimer: number = 0;
  
  // ========================
  // Dash state
  // ========================
  
  /** Whether currently in dash animation */
  private isDashing: boolean = false;
  
  /** Dash duration remaining (ms) */
  private dashTimer: number = 0;
  
  /** Dash cooldown remaining (ms) */
  private dashCooldown: number = 0;
  
  /** Direction of current/last dash */
  private dashDirection: Direction = Direction.RIGHT;
  
  /**
   * Creates a new PlayerMovement component
   * @param player - The parent Player entity
   * @param config - Movement configuration options
   */
  constructor(player: any, config: MovementConfig) {
    this.player = player;
    this.config = config;
    this.jumpsRemaining = config.maxJumps;
  }
  
  /**
   * Set the input manager for reading player input
   * @param manager - InputManager instance
   */
  public setInputManager(manager: InputManager): void {
    this.inputManager = manager;
  }
  
  /**
   * Update movement state (called every frame)
   * @param deltaTime - Time elapsed since last update in seconds
   */
  public update(deltaTime: number): void {
    if (!this.inputManager) return;
    
    // Update internal timers
    this.updateTimers(deltaTime);
    
    // Handle dashing as separate state (overrides normal movement)
    if (this.isDashing) {
      this.updateDash(deltaTime);
      return;
    }
    
    // Process horizontal input
    this.handleHorizontalMovement();
    
    // Process jumping logic
    this.handleJumping();
    
    // Process dash input
    this.handleDashing();
    
    // Apply gravity when airborne
    if (!this.player.isGrounded) {
      this.applyGravity(deltaTime);
    }
    
    // Update facing direction based on movement
    this.updateDirection();
    
    // Set appropriate animation state based on movement
    this.updateMovementState();
  }
  
  /**
   * Update all internal timers
   * @param deltaTime - Frame delta time in seconds
   */
  private updateTimers(deltaTime: number): void {
    const dtMs = deltaTime * 1000;
    
    // Coyote time: counts up while airborne, resets on ground
    if (!this.player.isGrounded) {
      this.coyoteTimer += dtMs;
    } else {
      this.coyoteTimer = 0;
      this.jumpsRemaining = this.config.maxJumps;
    }
    
    // Jump buffer: counts down after jump press
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
    }
    
    // Dash cooldown countdown
    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - dtMs);
    }
  }
  
  /**
   * Process horizontal movement input
   */
  private handleHorizontalMovement(): void {
    const moveLeft = this.inputManager!.isActionHeld('moveLeft');
    const moveRight = this.inputManager!.isActionHeld('moveRight');
    
    if (moveLeft && !moveRight) {
      // Moving left
      this.player.velocityX = -this.config.speed;
    } else if (moveRight && !moveLeft) {
      // Moving right
      this.player.velocityX = this.config.speed;
    } else {
      // No horizontal input - apply friction/deceleration
      this.player.velocityX *= PHYSICS_FRICTION;
      
      // Snap to zero if very slow (prevents jitter)
      if (Math.abs(this.player.velocityX) < MIN_VELOCITY) {
        this.player.velocityX = 0;
      }
    }
  }
  
  /**
   * Process jumping logic with coyote time and buffer
   */
  private handleJumping(): void {
    const jumpPressed = this.inputManager!.isActionPressed('jump');
    
    // Buffer the jump input (stores it briefly even if can't jump yet)
    if (jumpPressed) {
      this.jumpBufferTimer = PLAYER.JUMP_BUFFER_TIME;
    }
    
    // Determine if we can jump:
    // - On ground (or within coyote time window) AND have jumps left
    // - OR have mid-air jumps remaining (double jump)
    const canCoyoteJump = 
      (this.player.isGrounded || this.coyoteTimer < PLAYER.COYOTE_TIME) &&
      this.jumpsRemaining === this.config.maxJumps;
    
    const canDoubleJump = 
      this.jumpsRemaining > 0 && 
      this.jumpsRemaining < this.config.maxJumps;
    
    const canJump = (canCoyoteJump || canDoubleJump) && this.jumpBufferTimer > 0;
    
    if (canJump) {
      this.performJump();
      this.jumpBufferTimer = 0; // Consume buffered input
    }
    
    // Variable height jumping: release jump early for shorter hop
    const jumpHeld = this.inputManager!.isActionHeld('jump');
    if (!jumpHeld && this.player.velocityY < VARIABLE_JUMP_CUTOFF) {
      this.player.velocityY *= EARLY_RELEASE_MULTIPLIER;
    }
  }
  
  /**
   * Execute a jump
   */
  private performJump(): void {
    // Use different force for double jump
    const force = this.jumpsRemaining < this.config.maxJumps 
      ? PLAYER.DOUBLE_JUMP_FORCE 
      : this.config.jumpForce;
    
    this.player.velocityY = force;
    this.jumpsRemaining--;
    this.player.isGrounded = false;
    
    // Emit jump event
    EventBus.emit(EVENTS.PLAYER_JUMP, {
      x: this.player.x,
      y: this.player.y,
      jumpsRemaining: this.jumpsRemaining,
      isDoubleJump: this.jumpsRemaining < this.config.maxJumps - 1,
    });
  }
  
  /**
   * Process dash input
   */
  private handleDashing(): void {
    if (this.inputManager!.isActionPressed('dash') && this.dashCooldown <= 0) {
      this.startDash();
    }
  }
  
  /**
   * Begin a dash
   */
  private startDash(): void {
    this.isDashing = true;
    this.dashTimer = PLAYER.DASH_DURATION;
    this.dashCooldown = PLAYER.DASH_COOLDOWN;
    this.dashDirection = this.player.direction;
    this.player.isInvincible = true;
    this.player.setState(EntityState.DASHING);
    
    // Emit dash event
    EventBus.emit(EVENTS.PLAYER_DASH, {
      x: this.player.x,
      y: this.player.y,
      direction: this.dashDirection,
    });
  }
  
  /**
   * Update dash state each frame
   * @param deltaTime - Frame delta time in seconds
   */
  private updateDash(deltaTime: number): void {
    this.dashTimer -= deltaTime * 1000;
    
    // Move at dash speed in stored direction
    const dirMultiplier = this.dashDirection === Direction.RIGHT ? 1 : -1;
    this.player.velocityX = PLAYER.DASH_SPEED * dirMultiplier;
    this.player.velocityY = 0; // Horizontal-only during dash
    
    // End dash when timer expires
    if (this.dashTimer <= 0) {
      this.endDash();
    }
  }
  
  /**
   * End the dash and restore normal movement
   */
  private endDash(): void {
    this.isDashing = false;
    this.player.velocityX *= DASH_END_MOMENTUM; // Keep some momentum
    this.player.isInvincible = false;
  }
  
  /**
   * Apply gravity to vertical velocity
   * @param deltaTime - Frame delta time in seconds
   */
  private applyGravity(deltaTime: number): void {
    this.player.velocityY += GRAVITY * deltaTime;
    
    // Cap fall speed at terminal velocity
    if (this.player.velocityY > MAX_FALL_SPEED) {
      this.player.velocityY = MAX_FALL_SPEED;
    }
  }
  
  /**
   * Update player facing direction based on velocity
   */
  private updateDirection(): void {
    if (this.player.velocityX > DIRECTION_THRESHOLD) {
      this.player.direction = Direction.RIGHT;
    } else if (this.player.velocityX < -DIRECTION_THRESHOLD) {
      this.player.direction = Direction.LEFT;
    }
  }
  
  /**
   * Update player animation state based on movement
   */
  private updateMovementState(): void {
    // Don't override certain states
    if (this.player.state === EntityState.HURT || 
        this.player.state === EntityState.ATTACKING ||
        this.player.state === EntityState.DYING ||
        this.player.state === EntityState.DEAD ||
        this.player.state === EntityState.DASHING) {
      return;
    }
    
    // Determine state from movement
    if (!this.player.isGrounded) {
      if (this.player.velocityY < 0) {
        this.player.setState(EntityState.JUMPING);
      } else {
        this.player.setState(EntityState.FALLING);
      }
    } else if (Math.abs(this.player.velocityX) > WALK_THRESHOLD) {
      this.player.setState(EntityState.WALKING);
    } else {
      this.player.setState(EntityState.IDLE);
    }
  }
  
  /**
   * Reset jump state (called on ground contact)
   */
  public resetJump(): void {
    this.coyoteTimer = 0;
    this.jumpsRemaining = this.config.maxJumps;
  }
  
  /**
   * Reset all movement state (for respawn)
   */
  public reset(): void {
    this.isDashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.jumpsRemaining = this.config.maxJumps;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }
  
  /**
   * Check if currently dashing
   * @returns True if dash is active
   */
  public getIsDashing(): boolean {
    return this.isDashing;
  }
  
  /**
   * Get current movement state info
   * @returns MovementState object with current values
   */
  public getMovementState(): MovementState {
    return {
      isDashing: this.isDashing,
      dashCooldown: this.dashCooldown,
      jumpsRemaining: this.jumpsRemaining,
      coyoteTimer: this.coyoteTimer,
    };
  }
  
  /**
   * Apply external force (e.g., from explosions, wind)
   * @param fx - Force X component
   * @param fy - Force Y component
   */
  public applyForce(fx: number, fy: number): void {
    this.player.velocityX += fx;
    this.player.velocityY += fy;
  }
}

// ========================
// Physics Constants
// ========================

/** Gravitational acceleration in pixels/second² */
const GRAVITY = 980;

/** Maximum falling speed (terminal velocity) */
const MAX_FALL_SPEED = 800;

/** Friction coefficient when no input (0-1) */
const PHYSICS_FRICTION = 0.85;

/** Minimum velocity threshold to snap to zero */
const MIN_VELOCITY = 0.1;

/** Velocity cutoff for variable jump height */
const VARIABLE_JUMP_CUTOFF = -100;

/** Multiplier for early jump release (reduces height) */
const EARLY_RELEASE_MULTIPLIER = 0.5;

/** Momentum retained after dash ends */
const DASH_END_MOMENTUM = 0.3;

/** Minimum velocity to change direction */
const DIRECTION_THRESHOLD = 5;

/** Minimum velocity to be considered walking */
const WALK_THRESHOLD = 10;
