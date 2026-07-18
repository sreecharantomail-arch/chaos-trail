/**
 * SpiderEnemy.ts - Spider Enemy
 * 
 * A spider enemy that can climb walls and shoot webs.
 * Has a distinctive two-part body (abdomen + cephalothorax)
 * with 8 legs.
 * 
 * Characteristics:
 * - Can climb on walls when enabled
 * - Shoots web projectiles at range
 * - Multi-eyed appearance
 * - Distinctive spider body shape
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { Enemy, EnemyConfig } from './Enemy';
import { EntityState, Direction } from '../../utils/Constants';

/**
 * Configuration interface for SpiderEnemy.
 */
export interface SpiderEnemyConfig extends EnemyConfig {
  /** Whether spider can climb walls (default: true) */
  canClimb?: boolean;
  /** Cooldown between web shots in milliseconds (default: 2000) */
  webCooldown?: number;
}

/**
 * Web-shooting wall-climbing spider enemy.
 * 
 * The SpiderEnemy is an arachnid creature that:
 * - Can climb walls when the feature is enabled
 * - Shoots slowing web projectiles at range
 * - Has a realistic two-part body structure
 * - Displays 8 articulated legs
 * - Has multiple small eyes
 * 
 * This enemy is ideal for:
 * - Vertical levels with climbing sections
 * - Creating area denial with webs
 * - Creepy/horror themed areas
 * - Complex platforming challenges
 * 
 * @example
 * ```typescript
 * const spider = new SpiderEnemy({
 *   x: 250,
 *   y: 300,
 *   health: 35,
 *   damage: 15,
 *   canClimb: true,
 *   webCooldown: 1500
 * });
 * ```
 */
export class SpiderEnemy extends Enemy {
  // ============================================================================
  // Configuration
  // ============================================================================
  
  /** Whether this spider can climb walls */
  private canClimb: boolean;
  
  /** Time between web projectile shots */
  private webCooldown: number;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Timer for web shooting cooldown */
  private webTimer: number = 0;
  
  /** Whether currently attached to a wall */
  private isOnWall: boolean = false;
  
  /** Which side of a wall the spider is on */
  private wallSide: 'left' | 'right' | null = null;
  
  /**
   * Creates a new SpiderEnemy instance.
   * 
   * @param config - Configuration object for the spider enemy
   */
  constructor(config: SpiderEnemyConfig) {
    super(config);
    
    this.canClimb = config.canClimb ?? true;
    this.webCooldown = config.webCooldown || 2000;
    
    // Initialize web timer so it can shoot immediately if needed
    this.webTimer = 0;
  }
  
  // ============================================================================
  // AI Implementation
  // ============================================================================
  
  /**
   * Run spider enemy AI behavior.
   * 
   * Implements:
   * - Web shooting when target in range
   * - Ground movement when not on wall
   * - Wall climbing movement when on wall
   * - Target tracking and pursuit
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected runAI(deltaTime: number): void {
    // Update web cooldown timer
    this.webTimer -= deltaTime * 1000;
    
    const distToTarget = this.getDistanceToTarget();
    
    if (distToTarget < this.detectionRange && this.target) {
      // Check for web shooting opportunity
      // Shoot when in medium range (not too close, not too far)
      const webRangeMin = this.attackRange * 1.5;
      const webRangeMax = this.attackRange * 3;
      
      if (distToTarget > webRangeMin && distToTarget < webRangeMax && this.webTimer <= 0) {
        this.shootWeb();
      }
      
      if (!this.isOnWall) {
        // Normal ground movement toward target
        this.direction = this.getDirectionToTarget();
        this.velocityX = this.speed * this.direction;
        this.velocityY *= 0.9; // Dampen vertical velocity on ground
      } else {
        // Wall climbing behavior
        this.climbBehavior();
      }
      
      this.setState(EntityState.WALKING);
    } else {
      // No target detected or out of range
      if (!this.isOnWall) {
        this.velocityX *= 0.95; // Gradual slowdown
      } else {
        // Slow down on wall too
        this.velocityY *= 0.95;
      }
      
      // Stop if very slow
      if (Math.abs(this.velocityX) < 1 && Math.abs(this.velocityY) < 1) {
        this.velocityX = 0;
        this.velocityY = 0;
        this.setState(EntityState.IDLE);
      }
    }
  }
  
  /**
   * Handle climbing behavior while on wall.
   * Moves vertically toward target's Y position.
   */
  private climbBehavior(): void {
    if (!this.target || !this.wallSide) return;
    
    // Move toward target's Y position
    if (this.target.y < this.y - 10) {
      this.velocityY = -this.speed; // Climb up
    } else if (this.target.y > this.y + 10) {
      this.velocityY = this.speed; // Climb down
    } else {
      this.velocityY *= 0.9; // Stop vertical movement near target Y
    }
  }
  
  // ============================================================================
  // Web Shooting
  // ============================================================================
  
  /**
   * Shoot a web projectile toward the target.
   * 
   * Resets the web cooldown timer and emits
   * an event for the projectile system to handle.
   */
  private shootWeb(): void {
    this.webTimer = this.webCooldown;
    
    // Emit web projectile event
    // The projectile system would listen for this and create a web projectile
    console.log('[Spider] Shot web toward target!');
    
    // TODO: Integrate with projectile system
    // EventBus.emit(WEB_SHOT, {
    //   source: this,
    //   targetX: this.target.x,
    //   targetY: this.target.y,
    // });
  }
  
  /**
   * Get remaining web cooldown time.
   * 
   * @returns Milliseconds until next web shot available
   */
  public getWebCooldownRemaining(): number {
    return Math.max(0, this.webTimer);
  }
  
  // ============================================================================
  // Wall Climbing
  // ============================================================================
  
  /**
   * Called when spider contacts a wall (for climbing).
   * 
   * If climbing is enabled, attaches to wall and switches
   * to vertical movement mode.
   * 
   * @param wallSide - Which side of the wall was hit
   * @param wallX - X position of the wall surface
   */
  public onWallContact(wallSide: 'left' | 'right', wallX: number): void {
    if (!this.canClimb) return;
    
    this.isOnWall = true;
    this.wallSide = wallSide;
    this.velocityX = 0;
    this.velocityY = this.speed; // Start moving down
    
    // Position against wall
    if (wallSide === 'left') {
      this.x = wallX - this.width + 2;
    } else {
      this.x = wallX - 2;
    }
  }
  
  /**
   * Called when spider leaves a wall.
   * 
   * Switches back to ground movement mode
   * and reverses direction.
   */
  public leaveWall(): void {
    this.isOnWall = false;
    this.wallSide = null;
    this.velocityY = 0;
    
    // Reverse direction to move away from wall
    this.direction = this.direction === Direction.LEFT ? Direction.RIGHT : Direction.LEFT;
  }
  
  /**
   * Check if spider is currently on a wall.
   * 
   * @returns True if climbing a wall
   */
  public getIsOnWall(): boolean {
    return this.isOnWall;
  }
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the spider enemy.
   * 
   * Draws a detailed spider with:
   * - Two-part body (abdomen + cephalothorax)
   * - 8 articulated legs (4 per side)
   * - Multiple red eyes
   * - Color change when hurt
   * 
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;
    
    // Body color (changes when hurt)
    const bodyColor = this.state === EntityState.HURT ? '#ff9999' : '#2d3436';
    context.fillStyle = bodyColor;
    
    // Calculate body positions based on facing direction
    const abdomenX = this.direction === Direction.RIGHT 
      ? this.x + this.width * 0.3 
      : this.x + this.width * 0.7;
    const cephalothoraxX = this.direction === Direction.RIGHT 
      ? this.x + this.width * 0.7 
      : this.x + this.width * 0.3;
    
    // Draw abdomen (larger rear part)
    context.beginPath();
    context.ellipse(
      abdomenX,
      this.y + this.height * 0.65,
      this.width * 0.4,
      this.height * 0.35,
      0, 0, Math.PI * 2
    );
    context.fill();
    
    // Draw cephalothorax (front part, head region)
    context.beginPath();
    context.ellipse(
      cephalothoraxX,
      this.y + this.height * 0.45,
      this.width * 0.28,
      this.height * 0.25,
      0, 0, Math.PI * 2
    );
    context.fill();
    
    // Draw 8 legs (4 on each side)
    this.renderLegs(context);
    
    // Draw eyes (multiple small spider eyes)
    this.renderEyes(context, cephalothoraxX);
    
    // Health bar when damaged
    if (this.health < this.maxHealth) {
      this.renderHealthBar(context);
    }
  }
  
  /**
   * Render the spider's 8 legs.
   * 
   * Legs are drawn as angled lines extending from
   * the body, with varying lengths for realism.
   * 
   * @param context - Canvas 2D rendering context
   */
  private renderLegs(context: CanvasRenderingContext2D): void {
    context.strokeStyle = this.state === EntityState.HURT ? '#ff9999' : '#2d3436';
    context.lineWidth = 2;
    context.lineCap = 'round';
    
    // Draw 4 legs on each side
    for (let i = 0; i < 4; i++) {
      // Calculate leg angle and length (varies by position)
      const legAngle = (i - 1.5) * 0.4;
      const legLength = 10 + i * 2; // Legs get longer toward back
      
      // Leg attachment point
      const attachY = this.y + this.height * (0.35 + i * 0.12);
      
      // Left-side legs (extend leftward)
      context.beginPath();
      context.moveTo(this.x + this.width * 0.4, attachY);
      context.lineTo(
        this.x + this.width * 0.4 - Math.cos(legAngle) * legLength,
        attachY + Math.sin(legAngle) * legLength * 0.5
      );
      context.stroke();
      
      // Right-side legs (extend rightward)
      context.beginPath();
      context.moveTo(this.x + this.width * 0.6, attachY);
      context.lineTo(
        this.x + this.width * 0.6 + Math.cos(legAngle) * legLength,
        attachY + Math.sin(legAngle) * legLength * 0.5
      );
      context.stroke();
    }
  }
  
  /**
   * Render the spider's multiple eyes.
   * 
   * Spiders typically have 8 eyes arranged in patterns.
   * We draw 4 visible eyes on the front.
   * 
   * @param context - Canvas 2D rendering context
   * @param headX - X position of the head center
   */
  private renderEyes(context: CanvasRenderingContext2D, headX: number): void {
    // Eye positions based on facing direction
    const eyeX = this.direction === Direction.RIGHT 
      ? this.x + this.width * 0.75 
      : this.x + this.width * 0.25;
    
    // Draw 4 eyes in a pattern
    context.fillStyle = '#e74c3c'; // Red spider eyes
    
    for (let i = 0; i < 4; i++) {
      const eyeY = this.y + this.height * (0.32 + i * 0.06);
      const eyeSize = i < 2 ? 2.5 : 1.8; // Front eyes slightly larger
      
      context.beginPath();
      context.arc(eyeX, eyeY, eyeSize, 0, Math.PI * 2);
      context.fill();
    }
  }
  
  /**
   * Render health bar above spider.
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
    
    // Health fill (dark theme to match spider)
    context.fillStyle = '#8e44ad';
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
   * Enable or disable wall climbing ability.
   * 
   * @param canClimb - Whether spider should be able to climb
   */
  public setClimbingEnabled(canClimb: boolean): void {
    this.canClimb = canClimb;
    
    // If disabling while on wall, leave wall
    if (!canClimb && this.isOnWall) {
      this.leaveWall();
    }
  }
  
  /**
   * Get current configuration state.
   * 
   * @returns Object containing spider configuration
   */
  public getConfig(): {
    canClimb: boolean;
    webCooldown: number;
    isOnWall: boolean;
    wallSide: 'left' | 'right' | null;
  } {
    return {
      canClimb: this.canClimb,
      webCooldown: this.webCooldown,
      isOnWall: this.isOnWall,
      wallSide: this.wallSide,
    };
  }
  
  /**
   * Override reset to also reset spider-specific state.
   * 
   * @param x - New X position
   * @param y - New Y position
   */
  public reset(x: number, y: number): void {
    super.reset(x, y);
    this.isOnWall = false;
    this.wallSide = null;
    this.webTimer = 0;
  }
}

export default SpiderEnemy;
