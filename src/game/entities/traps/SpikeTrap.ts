/**
 * SpikeTrap.ts - Spike Trap
 * 
 * Classic spike trap that deals contact damage.
 * Can be configured as:
 * - Stationary: Always extended and dangerous
 * - Retractable: Extends/retracts on a cycle or when triggered
 * 
 * Characteristics:
 * - Instant damage on contact
 * - Visual spike rendering
 * - Optional retraction animation
 * - Configurable spike count and appearance
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { TrapBase, TrapConfig, TrapState } from './TrapBase';

/**
 * Configuration interface for SpikeTrap.
 */
export interface SpikeTrapConfig extends TrapConfig {
  /** Whether spikes can retract (default: false) */
  retractable?: boolean;
  /** Height of spikes when fully extended (default: config.height or 32) */
  extendedHeight?: number;
  /** Height of spikes when retracted (default: 4) */
  retractedHeight?: number;
  /** Speed of extension/retraction in pixels/second (default: 100) */
  extendSpeed?: number;
}

/**
 * Classic spike pit trap.
 * 
 * The SpikeTrap is a fundamental hazard that:
 * - Deals instant contact damage to entities
 * - Renders as a row of triangular spikes
 * - Optionally retracts after triggering
 * - Changes color when active/dangerous
 * 
 * This trap is ideal for:
 * - Floor hazards in platforming sections
 * - Teaching players about danger zones
 * - Creating timing challenges with retractable mode
 * - Basic level design obstacles
 * 
 * @example
 * ```typescript
 * // Simple stationary spike trap
 * const spikes = new SpikeTrap({
 *   x: 200,
 *   y: 350,
 *   width: 64,
 *   height: 32,
 *   damage: 30
 * });
 * 
 * // Retractable spike trap
 * const retractableSpikes = new SpikeTrap({
 *   x: 400,
 *   y: 350,
 *   width: 64,
 *   retractable: true,
 *   extendSpeed: 150
 * });
 * ```
 */
export class SpikeTrap extends TrapBase {
  // ============================================================================
  // Configuration
  // ============================================================================
  
  /** Whether this trap can retract its spikes */
  private retractable: boolean;
  
  /** Target height when fully extended */
  private extendedHeight: number;
  
  /** Target height when fully retracted */
  private retractedHeight: number;
  
  /** Current animated height */
  private currentHeight: number;
  
  /** Speed of height animation in pixels/second */
  private extendSpeed: number;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Whether spikes are currently extended (dangerous) */
  private isExtended: boolean = true;
  
  /**
   * Creates a new SpikeTrap instance.
   * 
   * @param config - Configuration object for the spike trap
   */
  constructor(config: SpikeTrapConfig) {
    super(config);
    
    this.retractable = config.retractable || false;
    this.extendedHeight = config.extendedHeight || config.height || 32;
    this.retractedHeight = config.retractedHeight || 4;
    this.extendSpeed = config.extendSpeed || 100;
    this.currentHeight = this.extendedHeight;
  }
  
  // ============================================================================
  // Update Implementation
  // ============================================================================
  
  /**
   * Update spike trap state each frame.
   * 
   * Handles retraction animation for retractable traps.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected onUpdate(deltaTime: number): void {
    if (this.retractable) {
      this.updateRetraction(deltaTime);
    }
  }
  
  /**
   * Animate spike retraction/extension.
   * Smoothly transitions currentHeight toward target.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  private updateRetraction(deltaTime: number): void {
    const targetHeight = this.isExtended ? this.extendedHeight : this.retractedHeight;
    const diff = targetHeight - this.currentHeight;
    
    if (Math.abs(diff) > 1) {
      // Move toward target at extend speed
      const direction = diff > 0 ? 1 : -1;
      this.currentHeight += direction * this.extendSpeed * deltaTime;
      
      // Clamp to prevent overshooting
      if (direction > 0 && this.currentHeight > targetHeight) {
        this.currentHeight = targetHeight;
      } else if (direction < 0 && this.currentHeight < targetHeight) {
        this.currentHeight = targetHeight;
      }
      
      // Update actual hitbox height
      this.height = this.currentHeight;
    }
  }
  
  // ============================================================================
  // Trigger Override
  // ============================================================================
  
  /**
   * Handle trigger event for spike trap.
   * For retractable traps, schedules retraction and re-extension.
   * 
   * @param entity - Entity that triggered the trap
   */
  protected onTrigger(entity?: any): void {
    super.onTrigger(entity);
    
    if (this.retractable) {
      // Schedule retraction after brief delay
      setTimeout(() => {
        this.isExtended = false;
      }, 200);
      
      // Schedule re-extension after cooldown
      setTimeout(() => {
        if (this.isActive) {
          this.isExtended = true;
          this.state = TrapState.ARMED;
        }
      }, this.triggerResetTime);
    }
  }
  
  // ============================================================================
  // Type Identifier
  // ============================================================================
  
  /**
   * Get the type identifier for this trap.
   * 
   * @returns 'spike'
   */
  public getType(): string {
    return 'spike';
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the spike trap.
   * 
   * Draws:
   * - Base/platform rectangle
   * - Row of triangular spikes
   * - Highlight lines on spikes
   * - Color change when active
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    // Calculate spike count based on current width
    const spikeCount = Math.max(1, Math.floor(this.width / 8));
    const spikeWidth = this.width / spikeCount;
    
    // Draw base/platform
    context.fillStyle = '#555555';
    context.fillRect(this.x, this.y + this.height - 4, this.width, 4);
    
    // Determine spike color based on state
    const isDangerous = !this.retractable || 
                        (this.isExtended && this.currentHeight > this.retractedHeight * 1.5);
    const spikeColor = (this.state === TrapState.ACTIVE || isDangerous) 
                       ? '#ff4444'  // Red when dangerous
                       : '#cccccc'; // Gray when safe
    
    // Draw individual spikes
    for (let i = 0; i < spikeCount; i++) {
      const spikeX = this.x + i * spikeWidth + spikeWidth / 2;
      const spikeTopY = this.y;
      const spikeBottomY = this.y + this.height - 4;
      
      // Main spike triangle
      context.fillStyle = spikeColor;
      context.beginPath();
      context.moveTo(spikeX - spikeWidth / 2, spikeBottomY);
      context.lineTo(spikeX, spikeTopY);
      context.lineTo(spikeX + spikeWidth / 2, spikeBottomY);
      context.closePath();
      context.fill();
      
      // Highlight line (gives 3D appearance)
      context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(spikeX, spikeTopY);
      context.lineTo(spikeX, spikeTopY + this.height * 0.4);
      context.stroke();
    }
    
    // Draw warning indicator for retractable traps that are about to extend
    if (this.retractable && !this.isExtended && this.state === TrapState.RESETTING) {
      context.fillStyle = `rgba(255, 165, 0, ${0.3 + Math.sin(Date.now() * 0.01) * 0.2})`;
      context.fillRect(this.x, this.y - 5, this.width, 3);
    }
  }
  
  // ============================================================================
  // Public API
  // ============================================================================
  
  /**
   * Check if spikes are currently extended.
   * 
   * @returns True if spikes are extended (and dangerous)
   */
  public getIsExtended(): boolean {
    return this.isExtended;
  }
  
  /**
   * Get current spike height.
   * 
   * @returns Current rendered height in pixels
   */
  public getCurrentHeight(): number {
    return this.currentHeight;
  }
  
  /**
   * Manually extend the spikes.
   */
  public extend(): void {
    this.isExtended = true;
  }
  
  /**
   * Manually retract the spikes.
   */
  public retract(): void {
    this.isExtended = false;
  }
  
  /**
   * Get spike configuration.
   * 
   * @returns Object containing spike configuration values
   */
  public getSpikeConfig(): {
    retractable: boolean;
    extendedHeight: number;
    retractedHeight: number;
    extendSpeed: number;
  } {
    return {
      retractable: this.retractable,
      extendedHeight: this.extendedHeight,
      retractedHeight: this.retractedHeight,
      extendSpeed: this.extendSpeed,
    };
  }
  
  /**
   * Override reset to also reset spike state.
   */
  public reset(): void {
    super.reset();
    this.isExtended = true;
    this.currentHeight = this.extendedHeight;
    this.height = this.extendedHeight;
  }
}

export default SpikeTrap;
