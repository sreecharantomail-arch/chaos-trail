/**
 * WalkingEnemy.ts - Walking/Patrol Enemy
 * 
 * A basic ground-based enemy that patrols back and forth.
 * Chases player when detected within range.
 * 
 * AI States:
 * - patrol: Walks back and forth within patrol distance
 * - chase: Actively pursues the player
 * - attack: Stops and attacks when in range
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { Enemy, EnemyConfig } from './Enemy';
import { ENEMY, EntityState, Direction } from '../../utils/Constants';

/**
 * Configuration interface for WalkingEnemy.
 */
export interface WalkingEnemyConfig extends EnemyConfig {
  /** Total patrol distance from start point (default: 100) */
  patrolDistance?: number;
  /** Starting X position for patrol calculations (default: config.x) */
  startX?: number;
}

/**
 * Internal AI state for walking enemy behavior.
 */
type WalkingAIState = 'patrol' | 'chase' | 'attack';

/**
 * Ground-based patrolling enemy.
 * 
 * The WalkingEnemy is the most basic enemy type that:
 * - Patrols horizontally between two points
 * - Detects and chases the player when in range
 * - Attacks when close enough
 * - Reverses direction at patrol boundaries or walls
 * 
 * This enemy is ideal for:
 * - Tutorial levels
 * - Basic enemy encounters
 * - Platforming challenges with predictable patterns
 * 
 * @example
 * ```typescript
 * const enemy = new WalkingEnemy({
 *   x: 200,
 *   y: 300,
 *   health: 30,
 *   damage: 10,
 *   patrolDistance: 150,
 *   speed: 60
 * });
 * ```
 */
export class WalkingEnemy extends Enemy {
  // ============================================================================
  // Configuration
  // ============================================================================
  
  /** Maximum distance from startX to patrol */
  private patrolDistance: number;
  
  /** Original X position used as patrol center */
  private startX: number;
  
  // ============================================================================
  // AI State
  // ============================================================================
  
  /** Current AI behavior state */
  private aiState: WalkingAIState = 'patrol';
  
  /** Stored speed before chase (to restore after) */
  private baseSpeed: number;
  
  /**
   * Creates a new WalkingEnemy instance.
   * 
   * @param config - Configuration object for the walking enemy
   */
  constructor(config: WalkingEnemyConfig) {
    super(config);
    
    this.patrolDistance = config.patrolDistance || 100;
    this.startX = config.startX || config.x;
    this.baseSpeed = this.speed;
  }
  
  // ============================================================================
  // AI Implementation
  // ============================================================================
  
  /**
   * Run walking enemy AI behavior.
   * 
   * Implements a simple state machine:
   * 1. patrol -> chase: Player enters detection range
   * 2. chase -> patrol: Player leaves detection range
   * 3. chase -> attack: Player enters attack range
   * 4. attack -> chase: Player leaves attack range
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected runAI(deltaTime: number): void {
    const distToTarget = this.getDistanceToTarget();
    
    switch (this.aiState) {
      case 'patrol':
        this.patrolBehavior(deltaTime);
        // Transition to chase if player detected
        if (distToTarget < this.detectionRange) {
          this.aiState = 'chase';
          this.speed = ENEMY.CHASE_SPEED;
        }
        break;
        
      case 'chase':
        this.chaseBehavior(deltaTime);
        // Transition back to patrol if player escapes
        if (distToTarget > this.detectionRange * 1.2) {
          this.aiState = 'patrol';
          this.speed = this.baseSpeed;
        }
        // Transition to attack if player in range
        else if (distToTarget < this.attackRange) {
          this.aiState = 'attack';
        }
        break;
        
      case 'attack':
        this.attackBehavior(deltaTime);
        // Return to chase if player moves away
        if (distToTarget > this.attackRange * 1.5) {
          this.aiState = 'chase';
        }
        break;
    }
  }
  
  /**
   * Patrol behavior - walk back and forth.
   * 
   * Moves at base speed in current direction.
   * Reverses direction at patrol boundaries.
   * 
   * @param _deltaTime - Time elapsed (unused but required by interface)
   */
  private patrolBehavior(_deltaTime: number): void {
    this.velocityX = this.speed * this.direction;
    this.setState(EntityState.WALKING);
    
    // Check patrol boundaries and reverse if needed
    if (this.x > this.startX + this.patrolDistance) {
      this.direction = Direction.LEFT;
    } else if (this.x < this.startX - this.patrolDistance) {
      this.direction = Direction.RIGHT;
    }
  }
  
  /**
   * Chase behavior - pursue the target.
   * 
   * Moves toward target at chase speed.
   * Updates facing direction to face target.
   * 
   * @param _deltaTime - Time elapsed (unused but required by interface)
   */
  private chaseBehavior(_deltaTime: number): void {
    this.direction = this.getDirectionToTarget();
    this.velocityX = this.speed * this.direction;
    this.setState(EntityState.RUNNING);
  }
  
  /**
   * Attack behavior - stop and attack.
   * 
   * Stops movement and performs attack action.
   * 
   * @param _deltaTime - Time elapsed (unused but required by interface)
   */
  private attackBehavior(_deltaTime: number): void {
    this.velocityX = 0;
    
    // Face the target while attacking
    if (this.target) {
      this.direction = this.getDirectionToTarget();
    }
    
    this.performAttack();
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the walking enemy.
   * 
   * Draws a red rectangular body with:
   * - Color change when hurt
   * - Eyes that follow facing direction
   * - Health bar when damaged
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    // Body color changes when hurt
    context.fillStyle = this.state === EntityState.HURT ? '#ff0000' : '#e74c3c';
    context.fillRect(this.x, this.y, this.width, this.height);
    
    // Draw eyes based on facing direction
    context.fillStyle = '#ffff00';
    const eyeOffset = this.direction === Direction.RIGHT ? 6 : -6;
    context.beginPath();
    context.arc(
      this.x + this.width / 2 + eyeOffset, 
      this.y + 10, 
      4, 
      0, 
      Math.PI * 2
    );
    context.fill();
    
    // Health bar (only show when damaged)
    if (this.health < this.maxHealth) {
      this.renderHealthBar(context);
    }
  }
  
  /**
   * Render health bar above enemy.
   * 
   * @param context - Canvas 2D rendering context
   */
  private renderHealthBar(context: CanvasRenderingContext2D): void {
    const barWidth = this.width;
    const barHeight = 4;
    const barY = this.y - 8;
    const healthPercent = this.health / this.maxHealth;
    
    // Background
    context.fillStyle = '#333';
    context.fillRect(this.x, barY, barWidth, barHeight);
    
    // Health fill (changes color based on health)
    if (healthPercent > 0.6) {
      context.fillStyle = '#27ae60'; // Green
    } else if (healthPercent > 0.3) {
      context.fillStyle = '#f39c12'; // Orange
    } else {
      context.fillStyle = '#e74c3c'; // Red
    }
    context.fillRect(this.x, barY, barWidth * healthPercent, barHeight);
    
    // Border
    context.strokeStyle = '#000';
    context.lineWidth = 1;
    context.strokeRect(this.x, barY, barWidth, barHeight);
  }
  
  // ============================================================================
  // Public API
  // ============================================================================
  
  /**
   * Get current AI state for debugging or external queries.
   * 
   * @returns Current AI state string
   */
  public getAIState(): WalkingAIState {
    return this.aiState;
  }
  
  /**
   * Get patrol boundaries.
   * 
   * @returns Object with left and right boundary positions
   */
  public getPatrolBounds(): { left: number; right: number } {
    return {
      left: this.startX - this.patrolDistance,
      right: this.startX + this.patrolDistance,
    };
  }
  
  /**
   * Override reset to also reset AI state.
   * 
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    super.reset(x, y);
    this.startX = x;
    this.aiState = 'patrol';
    this.speed = this.baseSpeed;
  }
}

export default WalkingEnemy;
