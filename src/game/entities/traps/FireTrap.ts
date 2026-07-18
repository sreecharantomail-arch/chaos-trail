/**
 * FireTrap.ts - Fire Trap
 * 
 * Periodically emits damaging flames in a cone pattern.
 * Features particle effects for visual appeal and
 * configurable direction/angle for flexible placement.
 * 
 * Characteristics:
 * - Cone-shaped flame area
 * - Particle effects for visual flair
 * - Configurable fire interval and duration
 * - Adjustable angle and spread
 * - Glowing effect with gradient rendering
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { TrapBase, TrapConfig, TrapState } from './TrapBase';

/**
 * Configuration interface for FireTrap.
 */
export interface FireTrapConfig extends TrapConfig {
  /** Length of the flame cone in pixels (default: 80) */
  flameLength?: number;
  /** Base angle of fire in radians (default: 0 = right) */
  flameAngle?: number;
  /** Spread of flame cone in radians (default: 0.3) */
  spread?: number;
  /** Time between fire bursts in milliseconds (default: 2500) */
  fireInterval?: number;
  /** Duration of each fire burst in milliseconds (default: 1200) */
  fireDuration?: number;
}

/**
 * Particle data structure for fire effects.
 */
interface FireParticle {
  /** X position */
  x: number;
  /** Y position */
  y: number;
  /** Horizontal velocity */
  vx: number;
  /** Vertical velocity */
  vy: number;
  /** Remaining life (1 to 0) */
  life: number;
  /** Particle size */
  size: number;
}

/**
 * Periodic flame jet trap.
 * 
 * The FireTrap is a dynamic hazard that:
 * - Fires bursts of flame on a timer cycle
 * - Damages entities within a cone-shaped area
 * - Displays animated particle effects
 * - Has a glowing, gradient-based visual
 * - Can be aimed in any direction
 * 
 * This trap is ideal for:
 * - Creating timing challenges
 * - Area denial mechanics
 * - Visual spectacle in levels
 * - Teaching players about environmental hazards
 * 
 * @example
 * ```typescript
 * // Right-facing flame jet
 * const fireRight = new FireTrap({
 *   x: 100,
 *   y: 300,
 *   flameLength: 100,
 *   flameAngle: 0, // Pointing right
 *   spread: 0.4,
 *   fireInterval: 2000
 * });
 * 
 * // Upward flame jet (for jumping challenges)
 * const fireUp = new FireTrap({
 *   x: 300,
 *   y: 400,
 *   flameLength: 80,
 *   flameAngle: -Math.PI / 2, // Pointing up
 *   fireDuration: 1500
 * });
 * ```
 */
export class FireTrap extends TrapBase {
  // ============================================================================
  // Configuration
  // ============================================================================
  
  /** Maximum reach of the flames */
  private flameLength: number;
  
  /** Center direction of flame cone (radians) */
  private flameAngle: number;
  
  /** Angular width of flame cone (radians) */
  private spread: number;
  
  /** Time between fire bursts */
  private fireInterval: number;
  
  /** How long each burst lasts */
  private fireDuration: number;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Timer counting down to next fire burst */
  private fireTimer: number = 0;
  
  /** Timer counting down current burst duration */
  private activeTimer: number = 0;
  
  /** Active particle effects */
  private particles: FireParticle[] = [];
  
  /**
   * Creates a new FireTrap instance.
   * 
   * @param config - Configuration object for the fire trap
   */
  constructor(config: FireTrapConfig) {
    super(config);
    
    this.flameLength = config.flameLength || 80;
    this.flameAngle = config.flameAngle || 0; // Default: pointing right
    this.spread = config.spread || 0.3;
    this.fireInterval = config.fireInterval || 2500;
    this.fireDuration = config.fireDuration || 1200;
    
    // Stagger initial timer so multiple traps don't sync
    this.fireTimer = Math.random() * this.fireInterval;
  }
  
  // ============================================================================
  // Update Implementation
  // ============================================================================
  
  /**
   * Update fire trap state each frame.
   * 
   * Implements the firing cycle:
   * 1. Wait for fireInterval to count down
   * 2. Begin firing for fireDuration
   * 3. Spawn particles during active phase
   * 4. Enter cooldown and repeat
   * 
   * Also updates all active particles.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected onUpdate(deltaTime: number): void {
    // Count down to next fire
    this.fireTimer -= deltaTime * 1000;
    
    // Check if should start firing
    if (this.fireTimer <= 0 && this.state !== TrapState.ACTIVE) {
      this.startFiring();
    }
    
    // Handle active firing state
    if (this.state === TrapState.ACTIVE) {
      this.activeTimer -= deltaTime * 1000;
      
      // Spawn particles during active phase
      this.spawnParticles(deltaTime);
      
      // Check if fire duration expired
      if (this.activeTimer <= 0) {
        this.endFiring();
      }
    }
    
    // Update existing particles
    this.updateParticles(deltaTime);
  }
  
  /**
   * Begin a fire burst.
   * Sets state, timers, and triggers event.
   */
  private startFiring(): void {
    this.state = TrapState.ACTIVE;
    this.activeTimer = this.fireDuration;
    this.onTrigger();
  }
  
  /**
   * End a fire burst.
   * Enters cooldown state and resets timer.
   */
  private endFiring(): void {
    this.state = TrapState.COOLDOWN;
    this.fireTimer = this.fireInterval;
    this.particles = []; // Clear particles
    
    // Schedule reset after brief cooldown
    setTimeout(() => {
      if (this.isActive && this.state !== TrapState.DISABLED) {
        this.state = TrapState.ARMED;
      }
    }, 200);
  }
  
  // ============================================================================
  // Particle System
  // ============================================================================
  
  /**
   * Spawn fire particles during active phase.
   * Creates particles that travel outward from the nozzle.
   * 
   * @param deltaTime - Time elapsed since last frame
   */
  private spawnParticles(deltaTime: number): void {
    // Spawn rate based on delta time
    const spawnChance = 0.5 * deltaTime * 60; // Normalize to ~60fps
    
    if (Math.random() < spawnChance) {
      const centerX = this.x + this.width / 2;
      const centerY = this.y + this.height / 2;
      
      // Random angle within spread cone
      const angle = this.flameAngle + (Math.random() - 0.5) * this.spread;
      
      // Variable speed for natural look
      const speed = 50 + Math.random() * 150;
      
      // Create particle
      this.particles.push({
        x: centerX + (Math.random() - 0.5) * 10,
        y: centerY + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: 3 + Math.random() * 5,
      });
    }
    
    // Limit particle count for performance
    if (this.particles.length > 50) {
      this.particles.splice(0, this.particles.length - 50);
    }
  }
  
  /**
   * Update all active particles.
   * Moves them, reduces life, removes dead ones.
   * 
   * @param deltaTime - Time elapsed since last frame
   */
  private updateParticles(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // Move particle
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      
      // Apply slight deceleration
      p.vx *= 0.98;
      p.vy *= 0.98;
      
      // Reduce life
      p.life -= deltaTime * 2.5;
      
      // Shrink as it dies
      p.size *= 0.99;
      
      // Remove dead particles
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
  
  // ============================================================================
  // Collision Override
  // ============================================================================
  
  /**
   * Get trigger area (cone-shaped region).
   * Returns a bounding box approximation of the flame cone.
   * 
   * @returns Bounding box covering the flame area
   */
  public getTriggerArea() {
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    
    // Calculate end point of flame cone center
    const endX = centerX + Math.cos(this.flameAngle) * this.flameLength;
    const endY = centerY + Math.sin(this.flameAngle) * this.flameLength;
    
    return {
      x: Math.min(centerX, endX) - this.width / 2,
      y: Math.min(centerY, endY) - this.height / 2,
      width: Math.abs(endX - centerX) + this.width,
      height: Math.abs(endY - centerY) + this.height,
    };
  }
  
  /**
   * Check if a point is within the flame cone.
   * Uses angular distance from flame center.
   * 
   * @param px - Point X coordinate
   * @param py - Point Y coordinate
   * @returns True if point is inside active flame
   */
  public containsPoint(px: number, py: number): boolean {
    // Only check when actively firing
    if (this.state !== TrapState.ACTIVE) return false;
    
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    
    // Check distance
    const dx = px - centerX;
    const dy = py - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > this.flameLength) return false;
    if (distance < 5) return true; // Always hit near nozzle
    
    // Check angle
    const pointAngle = Math.atan2(dy, dx);
    let angleDiff = Math.abs(pointAngle - this.flameAngle);
    
    // Normalize angle difference
    if (angleDiff > Math.PI) {
      angleDiff = 2 * Math.PI - angleDiff;
    }
    
    return angleDiff < this.spread / 2;
  }
  
  // ============================================================================
  // Type Identifier
  // ============================================================================
  
  /**
   * Get the type identifier for this trap.
   * 
   * @returns 'fire'
   */
  public getType(): string {
    return 'fire';
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the fire trap.
   * 
   * Draws:
   * - Nozzle/base (circular emitter)
   * - Flame glow effect (radial gradient)
   * - Core flame (brighter inner cone)
   * - Animated particles
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    
    // Draw nozzle/emitter base
    context.fillStyle = '#333333';
    context.beginPath();
    context.arc(centerX, centerY, 12, 0, Math.PI * 2);
    context.fill();
    
    // Nozzle detail
    context.fillStyle = '#555555';
    context.beginPath();
    context.arc(centerX, centerY, 8, 0, Math.PI * 2);
    context.fill();
    
    // Nozzle opening (darker)
    context.fillStyle = '#222222';
    context.beginPath();
    context.arc(centerX, centerY, 4, 0, Math.PI * 2);
    context.fill();
    
    // Draw flame effects when active
    if (this.state === TrapState.ACTIVE) {
      this.renderFlames(context, centerX, centerY);
    }
    
    // Draw indicator when about to fire (in cooldown but soon to activate)
    if (this.state === TrapState.COOLDOWN || 
        (this.state !== TrapState.ACTIVE && this.fireTimer < 500)) {
      // Small warning glow
      const warnIntensity = this.fireTimer < 300 
        ? 0.3 + Math.sin(Date.now() * 0.02) * 0.2 
        : 0.15;
      context.fillStyle = `rgba(255, 100, 0, ${warnIntensity})`;
      context.beginPath();
      context.arc(centerX, centerY, 16, 0, Math.PI * 2);
      context.fill();
    }
  }
  
  /**
   * Render the flame effects.
   * Includes glow, core, and particles.
   * 
   * @param context - Canvas 2D rendering context
   * @param centerX - Center X position
   * @param centerY - Center Y position
   */
  private renderFlames(
    context: CanvasRenderingContext2D, 
    centerX: number, 
    centerY: number
  ): void {
    // Outer glow (large, soft radial gradient)
    const glowGradient = context.createRadialGradient(
      centerX, centerY, 0,
      centerX, centerY, this.flameLength
    );
    glowGradient.addColorStop(0, 'rgba(255, 200, 0, 0.8)');
    glowGradient.addColorStop(0.3, 'rgba(255, 100, 0, 0.6)');
    glowGradient.addColorStop(0.6, 'rgba(255, 50, 0, 0.3)');
    glowGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
    
    context.fillStyle = glowGradient;
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(
      centerX, 
      centerY, 
      this.flameLength, 
      this.flameAngle - this.spread / 2, 
      this.flameAngle + this.spread / 2
    );
    context.closePath();
    context.fill();
    
    // Core flame (brighter, smaller cone)
    const coreGradient = context.createRadialGradient(
      centerX, centerY, 0,
      centerX, centerY, this.flameLength * 0.6
    );
    coreGradient.addColorStop(0, 'rgba(255, 255, 200, 0.9)');
    coreGradient.addColorStop(0.5, 'rgba(255, 220, 0, 0.7)');
    coreGradient.addColorStop(1, 'rgba(255, 150, 0, 0)');
    
    context.fillStyle = coreGradient;
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(
      centerX, 
      centerY, 
      this.flameLength * 0.6,
      this.flameAngle - this.spread / 3,
      this.flameAngle + this.spread / 3
    );
    context.closePath();
    context.fill();
    
    // Inner white-hot core
    context.fillStyle = 'rgba(255, 255, 255, 0.8)';
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(
      centerX,
      centerY,
      this.flameLength * 0.25,
      this.flameAngle - this.spread / 5,
      this.flameAngle + this.spread / 5
    );
    context.closePath();
    context.fill();
    
    // Render particles on top
    for (const p of this.particles) {
      context.globalAlpha = p.life;
      
      // Particle color based on life (yellow -> orange -> red)
      const r = 255;
      const g = Math.floor(100 + p.life * 155);
      const b = Math.floor(p.life * 50);
      context.fillStyle = `rgb(${r}, ${g}, ${b})`;
      
      context.beginPath();
      context.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      context.fill();
    }
    
    context.globalAlpha = 1;
  }
  
  // ============================================================================
  // Public API
  // ============================================================================
  
  /**
   * Check if fire is currently active.
   * 
   * @returns True if currently dealing damage
   */
  public getIsActive(): boolean {
    return this.state === TrapState.ACTIVE;
  }
  
  /**
   * Get time until next fire burst.
   * 
   * @returns Milliseconds until next activation
   */
  public getTimeUntilNextFire(): number {
    return Math.max(0, this.fireTimer);
  }
  
  /**
   * Get current fire cycle progress (0-1).
   * 
   * @returns Progress through current interval
   */
  public getCycleProgress(): number {
    return 1 - (this.fireTimer / this.fireInterval);
  }
  
  /**
   * Force trigger a fire burst immediately.
   */
  public forceFire(): void {
    if (this.state !== TrapState.ACTIVE) {
      this.startFiring();
    }
  }
  
  /**
   * Change the fire direction dynamically.
   * 
   * @param angle - New angle in radians
   */
  public setFlameAngle(angle: number): void {
    this.flameAngle = angle;
  }
  
  /**
   * Get fire configuration.
   * 
   * @returns Object containing fire configuration values
   */
  public getFireConfig(): {
    flameLength: number;
    flameAngle: number;
    spread: number;
    fireInterval: number;
    fireDuration: number;
  } {
    return {
      flameLength: this.flameLength,
      flameAngle: this.flameAngle,
      spread: this.spread,
      fireInterval: this.fireInterval,
      fireDuration: this.fireDuration,
    };
  }
  
  /**
   * Get current particle count (for debugging/performance).
   * 
   * @returns Number of active particles
   */
  public getParticleCount(): number {
    return this.particles.length;
  }
}

export default FireTrap;
