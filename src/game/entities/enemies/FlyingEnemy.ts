/**
 * FlyingEnemy.ts - Flying Enemy
 * 
 * An airborne enemy that can fly and swoop.
 * Moves in sinusoidal patterns and pursues the player
 * when detected.
 * 
 * Characteristics:
 * - Immune to gravity (flies)
 * - Sinusoidal vertical movement pattern
 * - Can chase player horizontally
 * - Bat-like appearance with animated wings
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { Enemy, EnemyConfig } from './Enemy';
import { EntityState, Direction } from '../../utils/Constants';

/**
 * Configuration interface for FlyingEnemy.
 */
export interface FlyingEnemyConfig extends EnemyConfig {
  /** Height above ground for flight (default: 150) */
  flightHeight?: number;
  /** Base Y position for oscillation (default: config.y) */
  baseY?: number;
  /** Amplitude of vertical oscillation (default: 30) */
  amplitude?: number;
  /** Frequency of wing flap/oscillation (default: 0.002) */
  frequency?: number;
}

/**
 * Airborne flying enemy.
 * 
 * The FlyingEnemy is a bat-like creature that:
 * - Flies at a set height ignoring gravity
 * - Oscillates up and down in a sinusoidal pattern
 * - Chases the player horizontally when detected
 * - Has animated flapping wings
 * 
 * This enemy is ideal for:
 * - Aerial challenges
 * - Requiring precise jumping timing
 * - Adding vertical complexity to levels
 * 
 * @example
 * ```typescript
 * const bat = new FlyingEnemy({
 *   x: 300,
 *   y: 100,
 *   health: 20,
 *   damage: 15,
 *   amplitude: 40,
 *   frequency: 0.003
 * });
 * ```
 */
export class FlyingEnemy extends Enemy {
  // ============================================================================
  // Flight Configuration
  // ============================================================================
  
  /** Target height for flight (not used directly, baseY is used instead) */
  private flightHeight: number;
  
  /** Center Y position for oscillation */
  private baseY: number;
  
  /** Vertical oscillation amplitude in pixels */
  private amplitude: number;
  
  /** Oscillation frequency (higher = faster) */
  private frequency: number;
  
  // ============================================================================
  // Animation State
  // ============================================================================
  
  /** Accumulated time for animation calculations */
  private elapsedTime: number = 0;
  
  /**
   * Creates a new FlyingEnemy instance.
   * 
   * @param config - Configuration object for the flying enemy
   */
  constructor(config: FlyingEnemyConfig) {
    super(config);
    
    this.flightHeight = config.flightHeight || 150;
    this.baseY = config.baseY || config.y;
    this.amplitude = config.amplitude || 30;
    this.frequency = config.frequency || 0.002;
    
    // Flying enemies don't need ground collision
    this.isGrounded = true; // Prevents gravity application
  }
  
  // ============================================================================
  // AI Implementation
  // ============================================================================
  
  /**
   * Run flying enemy AI behavior.
   * 
   * Implements:
   * - Sinusoidal vertical oscillation
   * - Horizontal pursuit of player when in range
   * - Deceleration when no target detected
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected runAI(deltaTime: number): void {
    // Update animation timer
    this.elapsedTime += deltaTime * 1000;
    
    const distToTarget = this.getDistanceToTarget();
    
    // Calculate sinusoidal Y position
    const yOffset = Math.sin(this.elapsedTime * this.frequency) * this.amplitude;
    this.y = this.baseY + yOffset;
    
    // Horizontal movement based on target detection
    if (distToTarget < this.detectionRange && this.target) {
      // Face toward target
      this.direction = this.getDirectionToTarget();
      
      // Move toward target
      this.velocityX = this.speed * this.direction;
      this.setState(EntityState.WALKING); // Reuse walking state for flying animation
    } else {
      // Slow down gradually when no target
      this.velocityX *= 0.95;
      
      // Stop completely if very slow
      if (Math.abs(this.velocityX) < 1) {
        this.velocityX = 0;
        this.setState(EntityState.IDLE);
      }
    }
  }
  
  /**
   * Override gravity - flying enemies are unaffected.
   * 
   * @param _deltaTime - Time elapsed (ignored)
   */
  protected applyGravity(_deltaTime: number): void {
    // Flying enemies ignore gravity entirely
    this.velocityY = 0;
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the flying enemy.
   * 
   * Draws a bat-like creature with:
   * - Elliptical body
   * - Animated flapping wings
   * - Red eyes based on facing direction
   * - Color change when hurt
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    
    // Wing flap animation offset
    const wingFlap = Math.sin(this.elapsedTime * 0.02) * 10;
    
    // Body color (changes when hurt)
    const bodyColor = this.state === EntityState.HURT ? '#ff6666' : '#9b59b6';
    const wingColor = this.state === EntityState.HURT ? '#cc55aa' : '#8e44ad';
    
    // Draw main body (ellipse)
    context.fillStyle = bodyColor;
    context.beginPath();
    context.ellipse(
      centerX,
      centerY,
      this.width / 2,
      this.height / 3,
      0, 0, Math.PI * 2
    );
    context.fill();
    
    // Draw left wing
    context.fillStyle = wingColor;
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.lineTo(this.x - 5, this.y + wingFlap);
    context.lineTo(this.x + 5, centerY);
    context.closePath();
    context.fill();
    
    // Draw right wing
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.lineTo(this.x + this.width + 5, this.y + wingFlap);
    context.lineTo(this.x + this.width - 5, centerY);
    context.closePath();
    context.fill();
    
    // Draw eyes (red, follow facing direction)
    context.fillStyle = '#ff0000';
    const eyeOffset = this.direction === Direction.RIGHT ? 4 : -4;
    context.beginPath();
    context.arc(
      centerX + eyeOffset, 
      centerY - 2, 
      3, 
      0, 
      Math.PI * 2
    );
    context.fill();
    
    // Health bar when damaged
    if (this.health < this.maxHealth) {
      this.renderHealthBar(context);
    }
  }
  
  /**
   * Render health bar above the flying enemy.
   * 
   * @param context - Canvas 2D rendering context
   */
  private renderHealthBar(context: CanvasRenderingContext2D): void {
    const barWidth = this.width;
    const barHeight = 4;
    const barY = this.y - 10;
    const healthPercent = this.health / this.maxHealth;
    
    // Background
    context.fillStyle = '#333';
    context.fillRect(this.x, barY, barWidth, barHeight);
    
    // Health fill
    context.fillStyle = '#9b59b6';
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
   * Get current flight parameters.
   * 
   * @returns Object containing flight configuration values
   */
  public getFlightParams(): {
    baseY: number;
    amplitude: number;
    frequency: number;
    currentOffset: number;
  } {
    return {
      baseY: this.baseY,
      amplitude: this.amplitude,
      frequency: this.frequency,
      currentOffset: Math.sin(this.elapsedTime * this.frequency) * this.amplitude,
    };
  }
  
  /**
   * Set new flight parameters dynamically.
   * 
   * @param params - Partial flight parameters to update
   */
  public setFlightParams(params: {
    baseY?: number;
    amplitude?: number;
    frequency?: number;
  }): void {
    if (params.baseY !== undefined) this.baseY = params.baseY;
    if (params.amplitude !== undefined) this.amplitude = params.amplitude;
    if (params.frequency !== undefined) this.frequency = params.frequency;
  }
  
  /**
   * Override reset to also reset flight state.
   * 
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    super.reset(x, y);
    this.baseY = y;
    this.elapsedTime = 0;
  }
}

export default FlyingEnemy;
