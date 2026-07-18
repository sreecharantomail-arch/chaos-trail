/**
 * LevelScene.ts - Main Gameplay Scene (Responsive Edition)
 * 
 * Handles all core gameplay including player control, enemy management,
 * collision detection, item collection, and level progression.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Responsibilities:
 * - Player entity management and updates
 * - Enemy spawning and AI updates
 * - Trap activation and damage
 * - Item spawning and collection
 * - Platform collision detection
 * - Camera following
 * - Responsive HUD rendering (adapts to screen size)
 * - Goal/exit detection
 * - Pause functionality
 * - Touch controls integration
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import { BaseScene } from './BaseScene';
import { RenderContext, TimeData } from '../core/Engine';
import { Player } from '../entities/player/Player';
import { EnemyFactory } from '../entities/enemies/EnemyFactory';
import { TrapBase } from '../entities/traps/TrapBase';
import { ItemBase } from '../entities/items/ItemBase';
import InputManager from '../managers/InputManager';
import { CameraSystem } from '../systems/CameraSystem';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { TouchControls } from '../systems/TouchControls';
import EventBus from '../core/EventBus';
import { EVENTS, LAYERS, PLAYER } from '../utils/Constants';
import { GameStateManager } from '../core/GameState';
import { GameState } from '../utils/Constants';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface TileMap {
  width: number;
  height: number;
  tileSize: number;
  tiles: number[][];
}

interface LevelData {
  id: string;
  name: string;
  tilemap: TileMap;
  playerStart: { x: number; y: number };
  enemies: Array<{type: string; x: number; y: number; config?: any}>;
  traps: Array<{type: string; x: number; y: number; config?: any}>;
  items: Array<{type: string; x: number; y: number; config?: any}>;
  checkpoints: Array<{x: number; y: number}>;
  goal: {x: number; y: number; width: number; height: number};
  backgroundColor: string;
}

interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ============================================================================
// LEVEL SCENE CLASS
// ============================================================================

/**
 * Main Gameplay Scene
 * 
 * The core gameplay scene that manages an entire playable level.
 * Fully responsive with adaptive HUD and mobile touch controls.
 */
export class LevelScene extends BaseScene {
  /** Player entity instance */
  private player!: Player;
  
  /** Array of active enemy instances */
  private enemies: any[] = [];
  
  /** Array of active trap instances */
  private traps: TrapBase[] = [];
  
  /** Array of active item instances */
  private items: ItemBase[] = [];
  
  /** Current level data */
  private levelData: LevelData | null = null;
  
  /** Camera system for viewport tracking */
  private cameraSystem!: CameraSystem;
  
  /** Physics system for movement/gravity */
  private physicsSystem!: PhysicsSystem;
  
  /** Collision system for entity interactions */
  private collisionSystem!: CollisionSystem;
  
  /** Input manager reference */
  private inputManager!: InputManager;
  
  /** Touch controls for mobile */
  private touchControls!: TouchControls;
  
  /** Current level identifier */
  private currentLevelId: string = 'level001';
  
  /** Whether gameplay is paused */
  private isPaused: boolean = false;
  
  /** Timer for victory delay before transition */
  private completionTimer: number = 0;
  
  /** Platform collision shapes built from tilemap */
  private platforms: Platform[] = [];

  // Responsive state
  private isMobile: boolean = false;
  private isTablet: boolean = false;
  private hudScale: number = 1;

  /**
   * Initialize the level scene
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager;

    // Initialize core systems
    this.cameraSystem = new CameraSystem();
    this.physicsSystem = new PhysicsSystem();
    this.collisionSystem = new CollisionSystem();

    // Initialize touch controls (always available, rendered conditionally)
    this.touchControls = new TouchControls({
      enabled: true,
      hapticFeedback: true,
    });
    this.touchControls.initialize();

    // Link touch controls to input manager
    this.inputManager.setTouchControls(this.touchControls);

    // Register event handlers
    this.registerEvents();

    console.log('[LevelScene] Initialized');
  }

  /**
   * Enter the level scene with optional level selection
   */
  protected async onEnter(data?: any): Promise<void> {
    const levelId = data?.levelId || this.currentLevelId;
    await this.loadLevel(levelId);
  }

  /**
   * Register event listeners for game events
   */
  private registerEvents(): void {
    EventBus.on(EVENTS.PAUSE_REQUEST, () => this.togglePause());
    EventBus.on(EVENTS.LEVEL_COMPLETE, () => this.onLevelComplete());
    EventBus.on(EVENTS.PLAYER_DIED, () => this.onPlayerDied());
    EventBus.on(EVENTS.CHECKPOINT_REACHED, (data) => this.onCheckpointReached(data));
    
    // Touch control events
    EventBus.on(EVENTS.TOUCH_PAUSE, () => this.togglePause());
  }

  /**
   * Load a level by ID
   */
  private async loadLevel(levelId: string): Promise<void> {
    console.log(`[LevelScene] Loading level: ${levelId}`);

    // Load level data
    this.levelData = this.generateDemoLevel(levelId);

    // Create player at spawn point
    this.player = new Player({
      x: this.levelData.playerStart.x,
      y: this.levelData.playerStart.y,
    });
    this.player.setInputManager(this.inputManager);

    // Create enemies from level data
    this.enemies = EnemyFactory.createMany(this.levelData.enemies);
    this.enemies.forEach(e => e.setTarget(this.player));

    // Create items
    this.items = this.createItemsFromData(this.levelData.items);

    // Build platform collision data from tilemap
    this.buildPlatformsFromTilemap();

    // Configure camera to follow player
    this.cameraSystem.setTarget(this.player);
    this.cameraSystem.setBounds(0, 0, 2000, 600);

    this.currentLevelId = levelId;

    EventBus.emit(EVENTS.LEVEL_LOADED, { levelId });
  }

  /**
   * Create item entities from level data
   */
  private createItemsFromData(itemData: Array<{type: string; x: number; y: number}>): ItemBase[] {
    // Simplified item creation - in production would use factory
    return [] as ItemBase[];
  }

  /**
   * Generate demo level data for testing
   */
  private generateDemoLevel(levelId: string): LevelData {
    const platforms: Platform[] = [];

    // Ground platform spanning level width
    for (let x = 0; x < 30; x++) {
      platforms.push({ x: x * 32, y: 480, width: 32, height: 64 });
    }

    // Floating platforms at various heights
    platforms.push({ x: 256, y: 360, width: 128, height: 24 });
    platforms.push({ x: 480, y: 280, width: 96, height: 24 });
    platforms.push({ x: 672, y: 350, width: 128, height: 24 });
    platforms.push({ x: 900, y: 260, width: 96, height: 24 });

    // Boundary walls
    platforms.push({ x: -32, y: 0, width: 32, height: 544 });
    platforms.push({ x: 1920, y: 0, width: 32, height: 544 });

    this.platforms = platforms;

    return {
      id: levelId,
      name: 'Trial Grounds',
      tilemap: { width: 60, height: 17, tileSize: 32, tiles: [] },
      playerStart: { x: 80, y: 380 },
      enemies: [
        { type: 'walking', x: 400, y: 420 },
        { type: 'walking', x: 700, y: 290 },
        { type: 'flying', x: 500, y: 200 },
      ],
      traps: [],
      items: [
        { type: 'coin', x: 280, y: 320 },
        { type: 'coin', x: 310, y: 320 },
        { type: 'coin', x: 340, y: 320 },
        { type: 'health', x: 520, y: 240 },
        { type: 'key', x: 930, y: 220 },
      ],
      checkpoints: [{ x: 900, y: 420 }],
      goal: { x: 1800, y: 380, width: 64, height: 100 },
      backgroundColor: '#1a1a2e',
    };
  }

  /**
   * Build platform array from tilemap data
   */
  private buildPlatformsFromTilemap(): void {
    // Platforms already built in generateDemoLevel
  }

  /**
   * Update gameplay state each frame
   */
  public update(deltaTime: number): void {
    if (this.isPaused || !this.levelData) return;

    // Update player entity
    this.player.update(deltaTime);

    // Apply physics (gravity, friction)
    this.physicsSystem.update(this.player, deltaTime);

    // Check and resolve platform collisions
    this.checkPlatformCollisions();

    // Update all enemies
    for (const enemy of this.enemies) {
      enemy.update(deltaTime);
    }

    // Update all traps
    for (const trap of this.traps) {
      trap.update(deltaTime);
    }

    // Update all items and check for collection
    for (const item of this.items) {
      item.update(deltaTime);
      this.checkItemCollection(item);
    }

    // Update camera to follow player
    this.cameraSystem.update(deltaTime);

    // Update mouse world position
    const camPos = this.cameraSystem.getPosition();
    this.inputManager.updateWorldMouse(camPos.x, camPos.y);

    // Update touch controls
    this.touchControls.update(deltaTime);

    // Check if player reached the goal
    this.checkGoalReached();

    // Process any queued events
    EventBus.processQueue();
  }

  /**
   * Render the complete gameplay frame with responsive HUD
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;

    // Update responsive flags
    this.isMobile = context.isMobile;
    this.isTablet = context.isTablet;
    this.hudScale = Math.min(context.width / 960, context.height / 540);

    // Clear canvas with level background color
    ctx.fillStyle = this.levelData?.backgroundColor || '#1a1a2e';
    ctx.fillRect(0, 0, context.width, context.height);

    // Apply camera transform for world-space rendering
    const camPos = this.cameraSystem.getPosition();
    ctx.save();
    ctx.translate(-camPos.x, -camPos.y);

    // Render world objects in order (back to front)
    this.renderPlatforms(ctx);
    
    for (const item of this.items) {
      item.render(ctx);
    }
    
    for (const trap of this.traps) {
      trap.render(ctx);
    }
    
    for (const enemy of this.enemies) {
      enemy.render(ctx);
    }
    
    this.player.render(ctx);
    
    this.renderGoal(ctx);

    // Restore canvas state for UI rendering
    ctx.restore();

    // Render touch controls on mobile/tablet
    if (this.isMobile || this.isTablet) {
      this.touchControls.render(ctx, context);
    }

    // Render HUD in screen space (no camera transform)
    this.renderHUD(ctx, context);

    // Render pause overlay if paused
    if (this.isPaused) {
      this.renderPauseOverlay(ctx, context);
    }
  }

  /**
   * Render all platform tiles
   */
  private renderPlatforms(ctx: CanvasRenderingContext2D): void {
    for (const plat of this.platforms) {
      // Main platform body with vertical gradient
      const gradient = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
      gradient.addColorStop(0, '#4a5568');
      gradient.addColorStop(1, '#2d3748');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

      // Top edge highlight for depth
      ctx.fillStyle = '#718096';
      ctx.fillRect(plat.x, plat.y, plat.width, 4);

      // Decorative pattern
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let i = 0; i < plat.width; i += 16) {
        ctx.fillRect(plat.x + i, plat.y + 8, 8, plat.height - 16);
      }
    }
  }

  /**
   * Render the level goal/exit area
   */
  private renderGoal(ctx: CanvasRenderingContext2D): void {
    if (!this.levelData) return;

    const goal = this.levelData.goal;
    const pulse = Math.sin(Date.now() * 0.003) * 0.2 + 0.8;

    // Glow effect around goal
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse * 0.3})`;
    ctx.fillRect(goal.x - 10, goal.y - 10, goal.width + 20, goal.height + 20);

    // Flag pole
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(goal.x + goal.width - 10, goal.y, 6, goal.height);

    // Flag (triangular pennant)
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
    ctx.beginPath();
    ctx.moveTo(goal.x + goal.width - 4, goal.y);
    ctx.lineTo(goal.x + goal.width + 40, goal.y + 25);
    ctx.lineTo(goal.x + goal.width - 4, goal.y + 50);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Render the heads-up display (HUD) - fully responsive
   */
  private renderHUD(ctx: CanvasRenderingContext2D, context: RenderContext): void {
    const padding = Math.max(10, 20 * this.hudScale);
    const w = context.width;
    const h = context.height;

    // === Health Bar ===
    this.renderHealthBar(ctx, padding, w);

    // === Coins Counter ===
    this.renderCoinsCounter(ctx, padding, w);

    // === Keys Counter ===
    this.renderKeysCounter(ctx, padding, w);

    // === Score Display ===
    this.renderScoreDisplay(ctx, padding, w);

    // === Mobile-specific indicators ===
    if (this.isMobile) {
      this.renderMobileIndicators(ctx, w, h);
    }
  }

  /**
   * Render health bar with responsive sizing
   */
  private renderHealthBar(ctx: CanvasRenderingContext2D, padding: number, screenWidth: number): void {
    const healthBarWidth = this.isMobile ? 120 : 200;
    const healthBarHeight = this.isMobile ? 14 : 20;
    const healthPercent = this.player.health.currentHealth / this.player.health.maxHealth;

    // Health bar background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(padding - 2, padding - 2, healthBarWidth + 4, healthBarHeight + 4);

    // Health bar fill with gradient
    const healthGradient = ctx.createLinearGradient(padding, 0, padding + healthBarWidth, 0);
    if (healthPercent > 0.3) {
      healthGradient.addColorStop(0, '#22c55e');
      healthGradient.addColorStop(1, '#16a34a');
    } else {
      healthGradient.addColorStop(0, '#ef4444');
      healthGradient.addColorStop(1, '#dc2626');
    }

    ctx.fillStyle = healthGradient;
    ctx.fillRect(padding, padding, healthBarWidth * healthPercent, healthBarHeight);

    // Health bar border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(padding - 2, padding - 2, healthBarWidth + 4, healthBarHeight + 4);

    // Health text overlay
    const fontSize = this.isMobile ? 10 : 14;
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${Math.ceil(this.player.health.currentHealth)} / ${this.player.health.maxHealth}`,
      padding + (this.isMobile ? 4 : 8),
      padding + healthBarHeight / 2
    );
  }

  /**
   * Render coins counter
   */
  private renderCoinsCounter(ctx: CanvasRenderingContext2D, padding: number, screenWidth: number): void {
    const fontSize = this.isMobile ? 14 : 18;
    
    ctx.fillStyle = '#ffd700';
    ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(`× ${this.player.coins}`, screenWidth - padding, padding + (this.isMobile ? 12 : 15));
  }

  /**
   * Render keys counter
   */
  private renderKeysCounter(ctx: CanvasRenderingContext2D, padding: number, screenWidth: number): void {
    if (this.player.keys > 0) {
      const fontSize = this.isMobile ? 14 : 18;
      ctx.fillStyle = '#ffd700';
      ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
      ctx.fillText(`🔑 × ${this.player.keys}`, screenWidth - padding, padding + (this.isMobile ? 32 : 40));
    }
  }

  /**
   * Render score display
   */
  private renderScoreDisplay(ctx: CanvasRenderingContext2D, padding: number, screenWidth: number): void {
    const fontSize = this.isMobile ? 11 : 14;
    
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.fillText(`Score: ${this.player.score}`, screenWidth - padding, padding + (this.isMobile ? 54 : 65));
  }

  /**
   * Render mobile-specific indicators
   */
  private renderMobileIndicators(ctx: CanvasRenderingContext2D, screenWidth: number, screenHeight: number): void {
    // Small indicator showing touch controls are active
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🎮 Touch Active', 10, screenHeight - 10);
  }

  /**
   * Render pause overlay
   */
  private renderPauseOverlay(ctx: CanvasRenderingContext2D, context: RenderContext): void {
    const w = context.width;
    const h = context.height;

    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, w, h);

    // Pause text
    const fontSize = this.isMobile ? 28 : 48;
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', w / 2, h / 2 - 30);

    // Resume hint
    const hintSize = this.isMobile ? 12 : 16;
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${hintSize}px "Press Start 2P", monospace`;
    ctx.fillText(
      this.isMobile ? 'Tap ⏸ to resume' : 'Press ESC or P to resume',
      w / 2,
      h / 2 + 20
    );
  }

  /**
   * Check and resolve collisions between player and platforms
   */
  private checkPlatformCollisions(): void {
    const playerBox = this.player.getBoundingBox();

    for (const plat of this.platforms) {
      const collision = this.checkAABB(playerBox, plat);

      if (collision.collided) {
        if (collision.overlapY > 0 && this.player.velocityY >= 0) {
          this.player.onGroundCollision(plat.y);
        } else if (collision.overlapY < 0) {
          this.player.y = plat.y + plat.height;
          this.player.velocityY = 0;
        } else if (collision.overlapX !== 0) {
          this.player.x += collision.overlapX;
          this.player.velocityX = 0;
        }
      }
    }
  }

  /**
   * Perform AABB collision detection between two rectangles
   */
  private checkAABB(a: any, b: any): {
    collided: boolean;
    overlapX: number;
    overlapY: number;
  } {
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    return {
      collided: overlapX > 0 && overlapY > 0,
      overlapX: a.x < b.x ? -(overlapX) : overlapX,
      overlapY: a.y < b.y ? -(overlapY) : overlapY,
    };
  }

  /**
   * Check if player has collected an item
   */
  private checkItemCollection(item: ItemBase): void {
    if (!item.isActive) return;

    const playerBox = this.player.getBoundingBox();
    const itemBox = item.getBoundingBox();

    if (this.checkAABB(playerBox, itemBox).collided) {
      item.collect(this.player);
    }
  }

  /**
   * Check if player has reached the level goal
   */
  private checkGoalReached(): void {
    if (!this.levelData) return;

    const goal = this.levelData.goal;
    const playerBox = this.player.getBoundingBox();

    if (this.checkAABB(playerBox, goal).collided) {
      EventBus.emit(EVENTS.LEVEL_COMPLETE);
    }
  }

  /**
   * Toggle pause state
   */
  private togglePause(): void {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      GameStateManager.changeState(GameState.PAUSED);
    } else {
      GameStateManager.changeState(GameState.PLAYING);
    }
  }

  /**
   * Handle level completion event
   */
  private onLevelComplete(): void {
    this.completionTimer = 2;
    console.log('[LevelScene] Level complete!');
  }

  /**
   * Handle player death event
   */
  private onPlayerDied(): void {
    console.log('[LevelScene] Player died!');
  }

  /**
   * Handle checkpoint reached event
   */
  private onCheckpointReached(data: any): void {
    console.log(`[LevelScene] Checkpoint reached at (${data.x}, ${data.y})`);
  }

  /**
   * Get scene name for debugging
   */
  public getName(): string {
    return 'LevelScene';
  }

  /**
   * Clean up resources when leaving scene
   */
  public destroy(): void {
    this.touchControls.destroy();
    super.destroy?.();
  }
}

// Extend EventsType interface with scene-specific events
declare module '../utils/Constants' {
  interface EventsType {
    PAUSE_REQUEST: 'PAUSE_REQUEST';
    LEVEL_LOADED: 'LEVEL_LOADED';
    SETTINGS_OPEN: 'SETTINGS_OPEN';
    GAME_QUIT: 'GAME_QUIT';
  }
}
(EVENTS as any).PAUSE_REQUEST = 'PAUSE_REQUEST';
(EVENTS as any).LEVEL_LOADED = 'LEVEL_LOADED';
(EVENTS as any).SETTINGS_OPEN = 'SETTINGS_OPEN';
(EVENTS as any).GAME_QUIT = 'GAME_QUIT';

export default LevelScene;
