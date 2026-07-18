/**
 * LaserTrap.ts - Laser Trap
 * 
 * Emits a damaging laser beam periodically or when triggered.
 * Features a warning phase before firing to give players
 * a chance to react.
 * 
 * Characteristics:
 * - Configurable fire interval
 * - Warning phase with visual indicator
 * - Horizontal or vertical orientation
 * - Glowing beam effect with fade-out
 * - Customizable color
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { TrapBase, TrapConfig, TrapState } from './TrapBase';

/**
 * Configuration interface for LaserTrap.
 */
export interface LaserTrapConfig extends TrapConfig {
  /** Length of the laser beam in pixels (default: 200) */
  length?: number;
  /** Direction the laser fires (default: 'horizontal') */
  direction?: 'horizontal' | 'vertical';
  /** Time between laser shots in milliseconds (default: 3000) */
  fireInterval?: number;
  /** Duration of warning phase in milliseconds (default: 800) */
  warningTime?: number;
  /** Color of the laser beam (default: '#ff0000') */
  color?: string;
}

/**
 * Periodic laser beam trap.
 * 
 * The LaserTrap is an advanced hazard that:
 * - Fires damaging beams on a timer cycle
 * - Shows a warning indicator before firing
 * - Can be oriented horizontally or vertically
 * - Has a glowing visual effect
 * - Only deals damage while actively firing
 * 
 * This trap is ideal for:
 * - Creating timing-based challenges
 * - Blocking paths periodically
 * - Teaching players to observe patterns
 * - Adding visual spectacle to levels
 * 
 * @example
 * ```typescript
 * // Horizontal laser across a corridor
 * const hLaser = new LaserTrap({
 *   x: 100,
 *   y: 200,
 *   length: 300,
 *   direction: 'horizontal',
 *   fireInterval: 2500,
 *   warningTime: 600,
 *   color: '#ff0000'
 * });
 * 
 * // Vertical laser for jumping challenges
 * const vLaser = new LaserTrap({
 *   x: 400,
 *   y: 100,
 *   length: 200,
 *   direction: 'vertical',
 *   color: '#00ff00'
 * });
 * ```
 */
export class LaserTrap extends TrapBase {
  // ============================================================================
  // Configuration
  // ============================================================================
  
  /** Length of the laser beam */
  private length: number;
  
  /** Orientation of the laser beam */
  private direction: 'horizontal' | 'vertical';
  
  /** Time between shots in milliseconds */
  private fireInterval: number;
  
  /** Warning duration before firing */
  private warningTime: number;
  
  /** Color of the laser beam */
  private color: string;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Timer counting down to next warning/fire cycle */
  private fireTimer: number = 0;
  
  /** Whether currently in warning phase */
  private isWarning: boolean = false;
  
  /** Whether currently firing laser */
  private isFiring: boolean = false;
  
  /** Current opacity for fade-out effect (0-1) */
  private laserOpacity: number = 0;
  
  /**
   * Creates a new LaserTrap instance.
   * 
   * @param config - Configuration object for the laser trap
   */
  constructor(config: LaserTrapConfig) {
    // Set dimensions based on direction
    super({
      ...config,
      width: config.direction === 'vertical' ? config.width || 8 : (config.length || 200),
      height: config.direction === 'horizontal' ? config.height || 8 : (config.length || 200),
    });
    
    this.length = config.length || 200;
    this.direction = config.direction || 'horizontal';
    this.fireInterval = config.fireInterval || 3000;
    this.warningTime = config.warningTime || 800;
    this.color = config.color || '#ff0000';
    
    // Start with random offset so multiple lasers don't sync
    this.fireTimer = Math.random() * this.fireInterval;
  }
  
  // ============================================================================
  // Update Implementation
  // ============================================================================
  
  /**
   * Update laser trap state each frame.
   * 
   * Implements the firing cycle:
   * 1. Wait for fireInterval to count down
   * 2. Enter warning phase (last `warningTime` ms)
   * 3. Fire laser and begin fade out
   * 4. Reset and repeat
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected onUpdate(deltaTime: number): void {
    // Count down main timer
    this.fireTimer -= deltaTime * 1000;
    
    if (this.fireTimer <= this.warningTime && this.fireTimer > 0) {
      // WARNING PHASE: Show warning indicator
      if (!this.isWarning && !this.isFiring) {
        this.isWarning = true;
        this.state = TrapState.TRIGGERING;
      }
    } else if (this.fireTimer <= 0) {
      // FIRING PHASE: Activate laser
      if (!this.isFiring) {
        this.startFiring();
      }
      
      // Fade out the laser
      this.laserOpacity -= deltaTime * 3;
      
      // Check if fade complete
      if (this.laserOpacity <= 0) {
        this.endFiring();
      }
    }
  }
  
  /**
   * Begin firing the laser beam.
   * Sets state, opacity, and emits event.
   */
  private startFiring(): void {
    this.isFiring = true;
    this.isWarning = false;
    this.state = TrapState.ACTIVE;
    this.laserOpacity = 1;
    
    // Emit trigger event
    EventBus.emit(TRAP_TRIGGERED, {
      trap: this,
      x: this.x,
      y: this.y,
      type: this.getType(),
    });
  }
  
  /**
   * End firing and reset the cycle.
   */
  private endFiring(): void {
    this.isFiring = false;
    this.laserOpacity = 0;
    this.fireTimer = this.fireInterval;
    this.state = TrapState.ARMED;
  }
  
  // ============================================================================
  // Collision Override
  // ============================================================================
  
  /**
   * Get trigger area (slightly larger than visual for fairness).
   * 
   * @returns Expanded bounding box for collision detection
   */
  public getTriggerArea() {
    if (this.direction === 'horizontal') {
      return {
        x: this.x,
        y: this.y - 4,
        width: this.width,
        height: this.height + 8,
      };
    } else {
      return {
        x: this.x - 4,
        y: this.y,
        width: this.width + 8,
        height: this.height,
      };
    }
  }
  
  /**
   * Check if point is inside laser (only when firing).
   * 
   * @param px - Point X coordinate
   * @param py - Point Y coordinate
   * @returns True if point is inside active laser
   */
  public containsPoint(px: number, py: number): boolean {
    // Only deal damage when actually firing
    if (!this.isFiring || this.laserOpacity < 0.5) return false;
    return super.containsPoint(px, py);
  }
  
  // ============================================================================
  // Type Identifier
  // ============================================================================
  
  /**
   * Get the type identifier for this trap.
   * 
   * @returns 'laser'
   */
  public getType(): string {
    return 'laser';
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the laser trap.
   * 
   * Draws:
   * - Emitter base (small rectangle)
   * - Warning indicator (pulsing orange)
   * - Laser beam with glow effect (when firing)
   * - White core beam
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    // Draw emitter base
    context.fillStyle = '#444444';
    context.fillRect(this.x - 4, this.y - 4, 16, 16);
    
    // Draw emitter detail
    context.fillStyle = '#666666';
    context.fillRect(this.x - 2, this.y - 2, 12, 12);
    
    // Draw warning indicator during warning phase
    if (this.isWarning) {
      // Pulsing warning color
      const pulseIntensity = 0.3 + Math.sin(Date.now() * 0.01) * 0.2;
      context.fillStyle = `rgba(255, 165, 0, ${pulseIntensity})`;
      
      // Draw warning area
      if (this.direction === 'horizontal') {
        context.fillRect(this.x, this.y, this.width, this.height);
      } else {
        context.fillRect(this.x, this.y, this.width, this.height);
      }
      
      // Draw warning stripes
      context.strokeStyle = `rgba(255, 200, 0, ${pulseIntensity + 0.2})`;
      context.lineWidth = 2;
      const stripeCount = Math.floor(this.length / 20);
      for (let i = 0; i < stripeCount; i += 2) {
        if (this.direction === 'horizontal') {
          const stripeX = this.x + i * 20;
          context.beginPath();
          context.moveTo(stripeX, this.y);
          context.lineTo(stripeX + 10, this.y + this.height);
          context.stroke();
        } else {
          const stripeY = this.y + i * 20;
          context.beginPath();
          context.moveTo(this.x, stripeY);
          context.lineTo(this.x + this.width, stripeY + 10);
          context.stroke();
        }
      }
    }
    
    // Draw laser beam when firing
    if (this.isFiring && this.laserOpacity > 0) {
      context.globalAlpha = this.laserOpacity;
      
      // Outer glow effect using gradient
      let gradient: CanvasGradient;
      
      if (this.direction === 'horizontal') {
        gradient = context.createLinearGradient(
          this.x, this.y,
          this.x + this.width, this.y
        );
      } else {
        gradient = context.createLinearGradient(
          this.x, this.y,
          this.x, this.y + this.height
        );
      }
      
      // Gradient from transparent to color to transparent
      const baseColor = this.color;
      gradient.addColorStop(0, `${baseColor}00`);
      gradient.addColorStop(0.1, baseColor);
      gradient.addColorStop(0.9, baseColor);
      gradient.addColorStop(1, `${baseColor}00`);
      
      // Draw outer glow (larger, semi-transparent)
      context.fillStyle = gradient;
      context.fillRect(
        this.x - 3,
        this.y - 3,
        this.width + 6,
        this.height + 6
      );
      
      // Draw core beam (bright white center)
      context.fillStyle = '#ffffff';
      context.fillRect(
        this.x,
        this.y,
        this.width,
        this.height
      );
      
      // Inner bright core
      context.fillStyle = `rgba(255, 255, 255, 0.8)`;
      if (this.direction === 'horizontal') {
        context.fillRect(this.x, this.y + 1, this.width, this.height - 2);
      } else {
        context.fillRect(this.x + 1, this.y, this.width - 2, this.height);
      }
      
      context.globalAlpha = 1;
    }
  }
  
  // ============================================================================
  // Public API
  // ============================================================================
  
  /**
   * Check if laser is currently firing.
   * 
   * @returns True if laser is active and dealing damage
   */
  public getIsFiring(): boolean {
    return this.isFiring && this.laserOpacity > 0.5;
  }
  
  /**
   * Check if laser is in warning phase.
   * 
   * @returns True if showing warning indicator
   */
  public getIsWarning(): boolean {
    return this.isWarning;
  }
  
  /**
   * Get time until next shot.
   * 
   * @returns Milliseconds until next laser shot
   */
  public getTimeUntilNextShot(): number {
    return Math.max(0, this.fireTimer);
  }
  
  /**
   * Get current firing cycle progress (0-1).
   * 
   * @returns Progress through current cycle (1 = about to fire)
   */
  public getCycleProgress(): number {
    return 1 - (this.fireTimer / this.fireInterval);
  }
  
  /**
   * Force fire the laser immediately.
   */
  public forceFire(): void {
    this.fireTimer = this.warningTime;
    this.isWarning = false;
  }
  
  /**
   * Get laser configuration.
   * 
   * @returns Object containing laser configuration values
   */
  public getLaserConfig(): {
    length: number;
    direction: 'horizontal' | 'vertical';
    fireInterval: number;
    warningTime: number;
    color: string;
  } {
    return {
      length: this.length,
      direction: this.direction,
      fireInterval: this.fireInterval,
      warningTime: this.warningTime,
      color: this.color,
    };
  }
}

// Event constant for internal use
const TRAP_TRIGGERED = 'TRAP_TRIGGERED';

// Import EventBus for event emission
import EventBus from '../../core/EventBus';

export default LaserTrap;
