/**
 * GhostEnemy.ts - Ghost Enemy
 * 
 * A ghostly enemy that can phase through walls.
 * Alternates between solid and intangible states,
 * being invulnerable while phasing.
 * 
 * Characteristics:
 * - Cycles between solid (vulnerable) and phasing (invulnerable) states
 * - Can pass through walls when phasing
 * - Moves faster when phasing
 * - Semi-transparent appearance that fades with phase state
 * - Wavy bottom edge animation
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { Enemy, EnemyConfig } from './Enemy';
import { EntityState, Direction } from '../../utils/Constants';

/**
 * Configuration interface for GhostEnemy.
 */
export interface GhostEnemyConfig extends EnemyConfig {
  /** Duration of phase state in milliseconds (default: 2000) */
  phaseDuration?: number;
  /** Duration of solid state in milliseconds (default: 3000) */
  solidDuration?: number;
}

/**
 * Phasing ghost enemy.
 * 
 * The GhostEnemy is a supernatural creature that:
 * - Cycles between solid and phasing states
 * - Is invulnerable to damage while phasing
 * - Can move through obstacles when phasing
 * - Has a translucent, ghostly appearance
 * 
 * This enemy is ideal for:
 * - Teaching players about timing attacks
 * - Creating enemies that require patience
 * - Adding variety to enemy encounters
 * - Haunted/ghost themed levels
 * 
 * @example
 * ```typescript
 * const ghost = new GhostEnemy({
 *   x: 400,
 *   y: 250,
 *   health: 25,
 *   damage: 12,
 *   phaseDuration: 1500,
 *   solidDuration: 2500
 * });
 * ```
 */
export class GhostEnemy extends Enemy {
  // ============================================================================
  // Phase Configuration
  // ============================================================================
  
  /** How long the ghost stays phased (invulnerable) */
  private phaseDuration: number;
  
  /** How long the ghost stays solid (vulnerable) */
  private solidDuration: number;
  
  // ============================================================================
  // Phase State
  // ============================================================================
  
  /** Whether currently in phase (intangible) state */
  private isPhasing: boolean = false;
  
  /** Timer for current phase/solid duration */
  private phaseTimer: number = 0;
  
  /** Current opacity for rendering (1 = solid, ~0.4 = phased) */
  private opacity: number = 1;
  
  /**
   * Creates a new GhostEnemy instance.
   * 
   * @param config - Configuration object for the ghost enemy
   */
  constructor(config: GhostEnemyConfig) {
    super(config);
    
    this.phaseDuration = config.phaseDuration || 2000;
    this.solidDuration = config.solidDuration || 3000;
    
    // Start in solid state
    this.phaseTimer = this.solidDuration;
    this.isPhasing = false;
  }
  
  // ============================================================================
  // AI Implementation
  // ============================================================================
  
  /**
   * Run ghost enemy AI behavior.
   * 
   * Implements:
   * - Phase timer cycling between solid and phasing states
   * - Smooth opacity transitions
   - Horizontal pursuit of player when detected
   - Vertical movement toward player when phasing
   - Gradual deceleration when no target
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected runAI(deltaTime: number): void {
    // Update phase timer
    this.phaseTimer -= deltaTime * 1000;
    
    // Check for phase state transition
    if (this.phaseTimer <= 0) {
      this.isPhasing = !this.isPhasing;
      this.phaseTimer = this.isPhasing ? this.phaseDuration : this.solidDuration;
      
      // Emit event on state change (useful for visual/audio feedback)
      if (this.isPhasing) {
        console.log('[Ghost] Entered phase state');
      }
    }
    
    // Smoothly transition opacity toward target
    const targetOpacity = this.isPhasing ? 0.4 : 1;
    this.opacity += (targetOpacity - this.opacity) * 0.05;
    
    // Clamp opacity to valid range
    this.opacity = Math.max(0.4, Math.min(1, this.opacity));
    
    // Movement based on target detection
    const distToTarget = this.getDistanceToTarget();
    
    if (distToTarget < this.detectionRange && this.target) {
      // Face toward target
      this.direction = this.getDirectionToTarget();
      
      if (this.isPhasing) {
        // When phasing: faster movement, can move vertically too
        this.velocityX = this.speed * 1.5 * this.direction;
        
        // Move toward player's Y position
        if (this.target.y < this.y - 10) {
          this.velocityY = -this.speed; // Move up
        } else if (this.target.y > this.y + 10) {
          this.velocityY = this.speed; // Move down
        } else {
          this.velocityY *= 0.9; // Slow vertical movement
        }
      } else {
        // When solid: normal horizontal movement only
        this.velocityX = this.speed * this.direction;
        this.velocityY *= 0.9; // Dampen vertical velocity
      }
      
      this.setState(EntityState.WALKING);
    } else {
      // No target: decelerate
      this.velocityX *= 0.98;
      this.velocityY *= 0.98;
      
      // Stop completely if very slow
      if (Math.abs(this.velocityX) < 1 && Math.abs(this.velocityY) < 1) {
        this.velocityX = 0;
        this.velocityY = 0;
        this.setState(EntityState.IDLE);
      }
    }
  }
  
  // ============================================================================
  // Phase State Queries
  // ============================================================================
  
  /**
   * Check if ghost is currently phasing (can pass through walls).
   * 
   * @returns True if currently in phase state
   */
  public getIsPhasing(): boolean {
    return this.isPhasing;
  }
  
  /**
   * Get current opacity value.
   * 
   * @returns Current opacity (0.4 to 1)
   */
  public getOpacity(): number {
    return this.opacity;
  }
  
  /**
   * Get time remaining in current state.
   * 
   * @returns Milliseconds remaining before phase switch
   */
  public getPhaseTimeRemaining(): number {
    return Math.max(0, this.phaseTimer);
  }
  
  // ============================================================================
  // Combat Override
  // ============================================================================
  
  /**
   * Take damage - overridden for phase invulnerability.
   * 
   * Ghosts can only be damaged when NOT phasing.
   * Damage is ignored during phase state.
   * 
   * @param amount - Amount of damage to apply
   * @param fromX - X position of damage source
   */
  public takeDamage(amount: number, fromX: number = 0): void {
    // Invulnerable while phasing
    if (this.isPhasing) {
      // Visual feedback for blocked damage
      console.log('[Ghost] Damage blocked - currently phasing');
      return;
    }
    
    // Apply damage normally when solid
    super.takeDamage(amount, fromX);
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the ghost enemy.
   * 
   * Draws a ghostly figure with:
   * - Radial gradient body (cyan/teal colors)
   * - Rounded top with wavy bottom edge
   * - Eyes that follow facing direction
   * - Opacity based on phase state
   * - Color shift when phasing vs solid
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    // Apply phase-based opacity
    context.globalAlpha = this.opacity;
    
    const centerX = this.x + this.width / 2;
    const topY = this.y;
    const bottomY = this.y + this.height;
    
    // Create radial gradient for ghost body
    const gradient = context.createRadialGradient(
      centerX,
      this.y + this.height * 0.4,
      0,
      centerX,
      this.y + this.height * 0.4,
      this.width / 2
    );
    
    // Different colors for phased vs solid
    if (this.isPhasing) {
      gradient.addColorStop(0, '#aaffff'); // Light cyan center
      gradient.addColorStop(1, '#006666'); // Dark teal edge
    } else {
      gradient.addColorStop(0, '#00ffff'); // Bright cyan center
      gradient.addColorStop(1, '#008888'); // Teal edge
    }
    
    context.fillStyle = gradient;
    
    // Draw ghost shape (rounded top, wavy bottom)
    context.beginPath();
    
    // Start at bottom left
    context.moveTo(this.x, bottomY);
    
    // Left side curve up to top
    context.quadraticCurveTo(
      this.x, 
      topY + this.height * 0.5, 
      centerX, 
      topY
    );
    
    // Right side curve down to bottom right
    context.quadraticCurveTo(
      this.x + this.width, 
      topY + this.height * 0.5, 
      this.x + this.width, 
      bottomY
    );
    
    // Wavy bottom edge
    const waveCount = Math.floor(this.width / 8);
    for (let i = waveCount; i >= 0; i--) {
      const waveX = this.x + (this.width / waveCount) * i;
      const waveY = bottomY + Math.sin((i * 0.8) + this.elapsedTime * 0.003) * 4;
      context.lineTo(waveX, waveY);
    }
    
    context.closePath();
    context.fill();
    
    // Draw eyes
    const eyeY = this.y + this.height * 0.35;
    const eyeOffset = this.direction === Direction.RIGHT ? 5 : -5;
    
    // Eye whites
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(centerX + eyeOffset, eyeY, 5, 0, Math.PI * 2);
    context.fill();
    
    // Pupils (follow direction)
    context.fillStyle = '#000000';
    context.beginPath();
    context.arc(
      centerX + eyeOffset + this.direction * 1.5, 
      eyeY, 
      2, 
      0, 
      Math.PI * 2
    );
    context.fill();
    
    // Restore global alpha
    context.globalAlpha = 1;
    
    // Health bar (always visible regardless of phase)
    if (this.health < this.maxHealth) {
      this.renderHealthBar(context);
    }
  }
  
  /**
   * Render health bar above ghost.
   * 
   * @param context - Canvas 2D rendering context
   */
  private renderHealthBar(context: CanvasRenderingContext2D): void {
    const barWidth = this.width;
    const barHeight = 4;
    const barY = this.y - 10;
    const healthPercent = this.health / this.maxHealth;
    
    // Background
    context.fillStyle = 'rgba(0, 0, 0, 0.5)';
    context.fillRect(this.x, barY, barWidth, barHeight);
    
    // Health fill (cyan theme)
    context.fillStyle = '#00ffff';
    context.fillRect(this.x, barY, barWidth * healthPercent, barHeight);
    
    // Border
    context.strokeStyle = '#008888';
    context.lineWidth = 1;
    context.strokeRect(this.x, barY, barWidth, barHeight);
  }
  
  // ============================================================================
  // Public API
  // ============================================================================
  
  /**
   * Force phase state change (for scripting/debugging).
   * 
   * @param phased - Desired phase state
   */
  public setPhaseState(phased: boolean): void {
    this.isPhasing = phased;
    this.phaseTimer = phased ? this.phaseDuration : this.solidDuration;
  }
  
  /**
   * Get phase timing configuration.
   * 
   * @returns Object containing phase durations
   */
  public getPhaseConfig(): { phaseDuration: number; solidDuration: number } {
    return {
      phaseDuration: this.phaseDuration,
      solidDuration: this.solidDuration,
    };
  }
  
  /**
   * Override reset to also reset phase state.
   * 
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    super.reset(x, y);
    this.isPhasing = false;
    this.phaseTimer = this.solidDuration;
    this.opacity = 1;
  }
}

export default GhostEnemy;
