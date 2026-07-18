/**
 * PlayerAnimation.ts - Animation Component
 * 
 * Handles player visual representation including:
 * - State-based animation selection and playback
 * - Sprite flipping based on facing direction
 * - Invincibility flashing effect
 * - Animation timing and frame advancement
 * - Placeholder rendering for development
 * 
 * @description This component manages how the player looks at any given moment.
 * It reads the player's current state and renders the appropriate animation.
 * During development, it draws simple colored shapes instead of sprites.
 * 
 * @example
 * ```typescript
 * const animation = new PlayerAnimation(player);
 * 
 * // In render loop
 * animation.update(deltaTime);
 * animation.render(context);
 * ```
 */

import { EntityState, Direction, ANIMATION } from '../../utils/Constants';
import { AnimationHelper, AnimationDefinition, AnimationFrame } from '../../utils/AnimationHelper';

/**
 * Color configuration for placeholder graphics
 */
interface StateColors {
  body: string;
  accent?: string;
}

/**
 * PlayerAnimation Component
 * 
 * Responsible for rendering the player entity with appropriate
 * animations based on current state and direction.
 */
export class PlayerAnimation {
  // ========================
  // Private members
  // ========================
  
  /** Reference to parent Player entity */
  private player: any;
  
  /** Map of animations indexed by entity state */
  private animations: Map<EntityState, AnimationDefinition> = new Map();
  
  /** Currently playing animation state */
  private currentState: EntityState = EntityState.IDLE;
  
  /** Accumulated time for animation frame calculation */
  private elapsedTime: number = 0;
  
  // ========================
  // Visual effects
  // ========================
  
  /** Timer for invincibility flash effect */
  private flashTimer: number = 0;
  
  /** Whether player is currently visible (for flashing) */
  private visible: boolean = true;
  
  // ========================
  // Color mappings for placeholder art
  // ========================
  
  /** Colors for each animation state */
  private static readonly STATE_COLORS: Map<EntityState, StateColors> = new Map([
    [EntityState.IDLE, { body: '#6366f1', accent: '#818cf8' }],
    [EntityState.WALKING, { body: '#818cf8', accent: '#a5b4fc' }],
    [EntityState.RUNNING, { body: '#6366f1', accent: '#818cf8' }],
    [EntityState.JUMPING, { body: '#4f46e5', accent: '#6366f1' }],
    [EntityState.FALLING, { body: '#4338ca', accent: '#4f46e5' }],
    [EntityState.ATTACKING, { body: '#f59e0b', accent: '#fbbf24' }],
    [EntityState.HURT, { body: '#ef4444', accent: '#f87171' }],
    [EntityState.DASHING, { body: '#06b6d4', accent: '#22d3ee' }],
    [EntityState.DYING, { body: '#7c3aed', accent: '#8b5cf6' }],
  ]);
  
  /**
   * Creates a new PlayerAnimation component
   * @param player - The parent Player entity
   */
  constructor(player: any) {
    this.player = player;
    this.initializeAnimations();
  }
  
  /**
   * Initialize all animation definitions
   * Sets up placeholder animations that would be replaced with real sprite data
   */
  private initializeAnimations(): void {
    // Idle animation - standing still, breathing
    this.animations.set(EntityState.IDLE, {
      name: 'idle',
      frames: [{ 
        sourceX: 0, 
        sourceY: 0, 
        sourceWidth: 32, 
        sourceHeight: 48, 
        duration: 1 
      }],
      frameRate: ANIMATION.FRAME_RATE,
      loop: true,
      pingPong: false,
    });
    
    // Walking animation - 4 frame walk cycle
    this.animations.set(EntityState.WALKING, {
      name: 'walk',
      frames: [
        { sourceX: 0, sourceY: 48, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 32, sourceY: 48, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 64, sourceY: 48, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 32, sourceY: 48, sourceWidth: 32, sourceHeight: 48, duration: 1 },
      ],
      frameRate: ANIMATION.FRAME_RATE * 1.5,
      loop: true,
      pingPong: false,
    });
    
    // Running animation (if differentiated from walking)
    this.animations.set(EntityState.RUNNING, {
      name: 'run',
      frames: [
        { sourceX: 0, sourceY: 96, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 32, sourceY: 96, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 64, sourceY: 96, sourceWidth: 32, sourceHeight: 48, duration: 1 },
        { sourceX: 32, sourceY: 96, sourceWidth: 32, sourceHeight: 48, duration: 1 },
      ],
      frameRate: ANIMATION.FRAME_RATE * 2,
      loop: true,
      pingPong: false,
    });
    
    // Jumping animation - ascending pose
    this.animations.set(EntityState.JUMPING, {
      name: 'jump',
      frames: [{ 
        sourceX: 96, 
        sourceY: 0, 
        sourceWidth: 32, 
        sourceHeight: 48, 
        duration: 1 
      }],
      frameRate: ANIMATION.FRAME_RATE,
      loop: false,
      pingPong: false,
    });
    
    // Falling animation - descending pose
    this.animations.set(EntityState.FALLING, {
      name: 'fall',
      frames: [{ 
        sourceX: 128, 
        sourceY: 0, 
        sourceWidth: 32, 
        sourceHeight: 48, 
        duration: 1 
      }],
      frameRate: ANIMATION.FRAME_RATE,
      loop: false,
      pingPong: false,
    });
    
    // Hurt/hit animation - recoil pose
    this.animations.set(EntityState.HURT, {
      name: 'hurt',
      frames: [{ 
        sourceX: 160, 
        sourceY: 0, 
        sourceWidth: 32, 
        sourceHeight: 48, 
        duration: 1 
      }],
      frameRate: ANIMATION.FRAME_RATE,
      loop: true,
      pingPong: false,
    });
    
    // Attack animation - strike sequence
    this.animations.set(EntityState.ATTACKING, {
      name: 'attack',
      frames: [
        { sourceX: 192, sourceY: 0, sourceWidth: 40, sourceHeight: 48, duration: 1 },
        { sourceX: 232, sourceY: 0, sourceWidth: 44, sourceHeight: 48, duration: 1 },
        { sourceX: 276, sourceY: 0, sourceWidth: 40, sourceHeight: 48, duration: 1 },
      ],
      frameRate: ANIMATION.FRAME_RATE * 2,
      loop: false,
      pingPong: false,
    });
    
    // Dashing animation - speed lines effect
    this.animations.set(EntityState.DASHING, {
      name: 'dash',
      frames: [
        { sourceX: 320, sourceY: 0, sourceWidth: 48, sourceHeight: 48, duration: 1 },
        { sourceX: 368, sourceY: 0, sourceWidth: 52, sourceHeight: 48, duration: 1 },
      ],
      frameRate: ANIMATION.FRAME_RATE * 3,
      loop: true,
      pingPong: false,
    });
  }
  
  /**
   * Update animation state (called every frame)
   * @param deltaTime - Time elapsed since last update in seconds
   */
  public update(deltaTime: number): void {
    // Advance animation time
    this.elapsedTime += deltaTime * 1000;
    
    // Update invincibility flashing effect
    this.updateFlashEffect(deltaTime);
  }
  
  /**
   * Update the invincibility flash effect
   * @param deltaTime - Frame delta time in seconds
   */
  private updateFlashEffect(deltaTime: number): void {
    if (this.player.isInvincible) {
      this.flashTimer += deltaTime * 1000;
      // Toggle visibility every FLASH_INTERVAL ms
      this.visible = Math.floor(this.flashTimer / FLASH_INTERVAL) % 2 === 0;
    } else {
      this.visible = true;
      this.flashTimer = 0;
    }
  }
  
  /**
   * Render the player to the canvas
   * @param context - Canvas 2D rendering context
   */
  public render(context: CanvasRenderingContext2D): void {
    // Skip rendering if invisible (flashing)
    if (!this.visible) return;
    
    // Get current animation definition
    const anim = this.animations.get(this.player.state) 
      || this.animations.get(EntityState.IDLE)!;
    
    // Calculate current frame
    const { frame, frameIndex } = AnimationHelper.getFrameAtTime(anim, this.elapsedTime);
    
    context.save();
    
    // Handle horizontal flip based on facing direction
    this.applyDirectionTransform(context);
    
    // Render the player (placeholder or sprite)
    this.drawPlayerBody(context, anim.name);
    
    context.restore();
  }
  
  /**
   * Apply canvas transformation for sprite flipping
   * @param context - Canvas 2D rendering context
   */
  private applyDirectionTransform(context: CanvasRenderingContext2D): void {
    if (this.player.direction === Direction.LEFT) {
      const centerX = this.player.x + this.player.width / 2;
      context.translate(centerX * 2, 0);
      context.scale(-1, 1);
    }
  }
  
  /**
   * Draw the player body (placeholder graphics)
   * @param context - Canvas 2D rendering context
   * @param animName - Name of current animation for color selection
   */
  private drawPlayerBody(context: CanvasRenderingContext2D, animName: string): void {
    const { x, y, width, height } = this.player;
    
    // Get colors for current state
    const colors = PlayerAnimation.STATE_COLORS.get(this.player.state as EntityState) 
      || PlayerAnimation.STATE_COLORS.get(EntityState.IDLE)!;
    
    // Draw shadow
    this.drawShadow(context, x, y, width, height);
    
    // Draw main body
    this.drawBody(context, x, y, width, height, colors.body);
    
    // Draw head
    this.drawHead(context, x, y, width, colors.body);
    
    // Draw face (eyes)
    this.drawFace(context, x, y, width);
    
    // Draw legs (animated based on state)
    this.drawLegs(context, x, y, width, height, colors.body, animName);
  }
  
  /**
   * Draw ground shadow
   */
  private drawShadow(
    context: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    width: number, 
    height: number
  ): void {
    context.fillStyle = 'rgba(0, 0, 0, 0.2)';
    context.beginPath();
    context.ellipse(
      x + width / 2, 
      y + height + 2, 
      width / 2.5, 
      4, 
      0, 
      0, 
      Math.PI * 2
    );
    context.fill();
  }
  
  /**
   * Draw main body rectangle
   */
  private drawBody(
    context: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    width: number, 
    height: number, 
    color: string
  ): void {
    context.fillStyle = color;
    // Body starts below head area
    context.fillRect(x + 4, y + 14, width - 8, height - 18);
  }
  
  /**
   * Draw head circle
   */
  private drawHead(
    context: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    width: number, 
    color: string
  ): void {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x + width / 2, y + 12, 12, 0, Math.PI * 2);
    context.fill();
  }
  
  /**
   * Draw eyes and pupils
   */
  private drawFace(
    context: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    width: number
  ): void {
    const eyeOffset = this.player.direction === Direction.RIGHT ? 3 : -3;
    
    // Eye whites
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(x + width / 2 + eyeOffset, y + 10, 3, 0, Math.PI * 2);
    context.fill();
    
    // Pupils (look in facing direction)
    context.fillStyle = '#1e1b4b';
    context.beginPath();
    context.arc(
      x + width / 2 + eyeOffset + (this.player.direction * 0.5), 
      y + 10, 
      1.5, 
      0, 
      Math.PI * 2
    );
    context.fill();
  }
  
  /**
   * Draw legs with optional animation
   */
  private drawLegs(
    context: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    width: number, 
    height: number, 
    color: string,
    animName: string
  ): void {
    context.fillStyle = color;
    
    if (animName === 'walk' || animName === 'run') {
      // Animated leg movement
      const speed = animName === 'run' ? 0.018 : 0.012;
      const amplitude = animName === 'run' ? 6 : 4;
      const legOffset = Math.sin(this.elapsedTime * speed) * amplitude;
      
      // Left leg
      context.fillRect(x + 5, y + height - 10, 7, 10 + legOffset);
      // Right leg (opposite phase)
      context.fillRect(x + width - 12, y + height - 10, 7, 10 - legOffset);
    } else if (animName === 'jump' || animName === 'fall') {
      // Jumping pose - legs tucked
      context.fillRect(x + 5, y + height - 8, 7, 8);
      context.fillRect(x + width - 12, y + height - 8, 7, 8);
    } else {
      // Standing pose
      context.fillRect(x + 5, y + height - 10, 7, 10);
      context.fillRect(x + width - 12, y + height - 10, 7, 10);
    }
  }
  
  /**
   * Handle state change notification
   * Called by Player when state transitions occur
   * @param previousState - The previous entity state
   * @param newState - The new entity state
   */
  public onStateChanged(previousState: EntityState, newState: EntityState): void {
    if (previousState !== newState) {
      this.currentState = newState;
      this.elapsedTime = 0; // Reset animation timer on state change
    }
  }
  
  /**
   * Reset animation state (for respawn)
   */
  public reset(): void {
    this.elapsedTime = 0;
    this.currentState = EntityState.IDLE;
    this.visible = true;
    this.flashTimer = 0;
  }
  
  /**
   * Get current visibility state
   * @returns True if player is currently visible
   */
  public isVisible(): boolean {
    return this.visible;
  }
  
  /**
   * Get current animation name
   * @returns Name of the currently playing animation
   */
  public getCurrentAnimationName(): string {
    const anim = this.animations.get(this.player.state);
    return anim?.name || 'idle';
  }
}

// ========================
// Constants
// ========================

/** Interval between flash toggles in milliseconds */
const FLASH_INTERVAL = 50;
