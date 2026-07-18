/**
 * LevelScene.ts - Main Gameplay Scene
 * 
 * Handles all core gameplay including player control, enemy management,
 * collision detection, item collection, and level progression.
 * 
 * Responsibilities:
 * - Player entity management and updates
 * - Enemy spawning and AI updates
 * - Trap activation and damage
 * - Item spawning and collection
 * - Platform collision detection
 * - Camera following
 * - HUD rendering
 * - Goal/exit detection
 * - Pause functionality
 * 
 * Data Flow:
 * 1. Load level data (tilemap, entities, items)
 * 2. Initialize systems (physics, camera, collision)
 * 3. Each frame: update -> check collisions -> render
 * 4. Detect win/lose conditions
 * 5. Transition to appropriate scene on completion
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
import EventBus from '../core/EventBus';
import { EVENTS, LAYERS, PLAYER } from '../utils/Constants';
import { GameStateManager } from '../core/GameState';
import { GameState } from '../utils/Constants';

/**
 * Tile map structure for level geometry
 */
interface TileMap {
  /** Width in tiles */
  width: number;
  /** Height in tiles */
  height: number;
  /** Size of each tile in pixels */
  tileSize: number;
  /** 2D array of tile IDs */
  tiles: number[][];
}

/**
 * Complete level data structure
 */
interface LevelData {
  /** Unique level identifier */
  id: string;
  /** Display name for the level */
  name: string;
  /** Tilemap for terrain */
  tilemap: TileMap;
  /** Player spawn position */
  playerStart: { x: number; y: number };
  /** Enemy spawn configurations */
  enemies: Array<{type: string; x: number; y: number; config?: any}>;
  /** Trap placements */
  traps: Array<{type: string; x: number; y: number; config?: any}>;
  /** Item placements */
  items: Array<{type: string; x: number; y: number; config?: any}>;
  /** Checkpoint positions */
  checkpoints: Array<{x: number; y: number}>;
  /** Level goal/exit area */
  goal: {x: number; y: number; width: number; height: number};
  /** Background color for the level */
  backgroundColor: string;
}

/**
 * Platform collision shape
 */
interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Main Gameplay Scene
 * 
 * The core gameplay scene that manages an entire playable level.
 * Handles all game entities, systems, and game loop logic.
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
  
  /** Current level identifier */
  private currentLevelId: string = 'level001';
  
  /** Whether gameplay is paused */
  private isPaused: boolean = false;
  
  /** Timer for victory delay before transition */
  private completionTimer: number = 0;
  
  /** Platform collision shapes built from tilemap */
  private platforms: Platform[] = [];

  /**
   * Initialize the level scene
   * Sets up all required systems and event listeners
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager.getInstance();

    // Initialize core systems
    this.cameraSystem = new CameraSystem();
    this.physicsSystem = new PhysicsSystem();
    this.collisionSystem = new CollisionSystem();

    // Register event handlers
    this.registerEvents();

    console.log('[LevelScene] Initialized');
  }

  /**
   * Enter the level scene with optional level selection
   * @param data - Optional data containing levelId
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
  }

  /**
   * Load a level by ID
   * @param levelId - Identifier of the level to load
   */
  private async loadLevel(levelId: string): Promise<void> {
    console.log(`[LevelScene] Loading level: ${levelId}`);

    // Load level data (would fetch from JSON file in production)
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

    // Create traps (would use trap factory)
    // TODO: Implement trap factory integration

    // Create items (would use item factory)
    // TODO: Implement item factory integration

    // Build platform collision data from tilemap
    this.buildPlatformsFromTilemap();

    // Configure camera to follow player
    this.cameraSystem.setTarget(this.player);
    this.cameraSystem.setBounds(0, 0, 2000, 600); // Level boundaries

    this.currentLevelId = levelId;

    // Notify that level has finished loading
    EventBus.emit(EVENTS.LEVEL_LOADED, { levelId });
  }

  /**
   * Generate demo level data for testing
   * @param levelId - ID to assign to the generated level
   * @returns Complete LevelData object
   */
  private generateDemoLevel(levelId: string): LevelData {
    // Define platform layouts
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
    platforms.push({ x: -32, y: 0, width: 32, height: 544 });   // Left wall
    platforms.push({ x: 1920, y: 0, width: 32, height: 544 });  // Right wall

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
   * In production, this would parse actual tilemap data
   */
  private buildPlatformsFromTilemap(): void {
    // Platforms already built in generateDemoLevel
    // This method exists for when real tilemaps are implemented
  }

  /**
   * Update gameplay state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    // Skip update if paused or no level loaded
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

    // Check if player reached the goal
    this.checkGoalReached();

    // Process any queued events
    EventBus.processQueue();
  }

  /**
   * Render the complete gameplay frame
   * @param context - Render context with canvas info
   * @param _time - Timing data
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;

    // Clear canvas with level background color
    ctx.fillStyle = this.levelData?.backgroundColor || '#1a1a2e';
    ctx.fillRect(0, 0, context.screenWidth, context.screenHeight);

    // Apply camera transform for world-space rendering
    const camPos = this.cameraSystem.getPosition();
    ctx.save();
    ctx.translate(-camPos.x, -camPos.y);

    // Render world objects in order (back to front)
    this.renderPlatforms(ctx);     // Platforms (background layer)
    
    for (const item of this.items) {  // Items
      item.render(ctx);
    }
    
    for (const trap of this.traps) {  // Traps
      trap.render(ctx);
    }
    
    for (const enemy of this.enemies) {  // Enemies
      enemy.render(ctx);
    }
    
    this.player.render(ctx);         // Player (foreground)
    
    this.renderGoal(ctx);            // Goal/exit flag

    // Restore canvas state for UI rendering
    ctx.restore();

    // Render HUD in screen space (no camera transform)
    this.renderHUD(ctx, context);
  }

  /**
   * Render all platform tiles
   * @param ctx - Canvas 2D context
   */
  private renderPlatforms(ctx: CanvasRenderingContext2D): void {
    for (const plat of this.platforms) {
      // Main platform body with vertical gradient
      const gradient = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
      gradient.addColorStop(0, '#4a5568');  // Lighter top
      gradient.addColorStop(1, '#2d3748');  // Darker bottom
      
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
   * @param ctx - Canvas 2D context
   */
  private renderGoal(ctx: CanvasRenderingContext2D): void {
    if (!this.levelData) return;

    const goal = this.levelData.goal;
    const pulse = Math.sin(Date.now() * 0.003) * 0.2 + 0.8; // Pulsing opacity

    // Glow effect around goal
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse * 0.3})`;
    ctx.fillRect(goal.x - 10, goal.y - 10, goal.width + 20, goal.height + 20);

    // Flag pole
    ctx.fillStyle = '#854d0e'; // Brown/gold
    ctx.fillRect(goal.x + goal.width - 10, goal.y, 6, goal.height);

    // Flag (triangular pennant)
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`; // Green
    ctx.beginPath();
    ctx.moveTo(goal.x + goal.width - 4, goal.y);              // Top of pole
    ctx.lineTo(goal.x + goal.width + 40, goal.y + 25);        // Right point
    ctx.lineTo(goal.x + goal.width - 4, goal.y + 50);         // Bottom of pole
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Render the heads-up display (HUD)
   * @param ctx - Canvas 2D context
   * @param context - Render context for screen dimensions
   */
  private renderHUD(ctx: CanvasRenderingContext2D, context: RenderContext): void {
    const padding = 20;

    // === Health Bar ===
    const healthBarWidth = 200;
    const healthBarHeight = 20;
    const healthPercent = this.player.health.currentHealth / this.player.health.maxHealth;

    // Health bar background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(padding - 2, padding - 2, healthBarWidth + 4, healthBarHeight + 4);

    // Health bar fill with gradient
    const healthGradient = ctx.createLinearGradient(padding, 0, padding + healthBarWidth, 0);
    if (healthPercent > 0.3) {
      healthGradient.addColorStop(0, '#22c55e'); // Green when healthy
      healthGradient.addColorStop(1, '#16a34a');
    } else {
      healthGradient.addColorStop(0, '#ef4444'); // Red when low
      healthGradient.addColorStop(1, '#dc2626');
    }

    ctx.fillStyle = healthGradient;
    ctx.fillRect(padding, padding, healthBarWidth * healthPercent, healthBarHeight);

    // Health bar border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(padding - 2, padding - 2, healthBarWidth + 4, healthBarHeight + 4);

    // Health text overlay
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${Math.ceil(this.player.health.currentHealth)} / ${this.player.health.maxHealth}`,
      padding + 8,
      padding + healthBarHeight / 2
    );

    // === Coins Counter ===
    ctx.fillStyle = '#ffd700'; // Gold
    ctx.font = 'bold 18px "Press Start 2P", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`× ${this.player.coins}`, context.screenWidth - padding, padding + 15);

    // === Keys Counter (if any) ===
    if (this.player.keys > 0) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`🔑 × ${this.player.keys}`, context.screenWidth - padding, padding + 40);
    }

    // === Score Display ===
    ctx.fillStyle = '#94a3b8'; // Slate
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText(`Score: ${this.player.score}`, context.screenWidth - padding, padding + 65);
  }

  /**
   * Check and resolve collisions between player and platforms
   */
  private checkPlatformCollisions(): void {
    const playerBox = this.player.getBoundingBox();

    for (const plat of this.platforms) {
      const collision = this.checkAABB(playerBox, plat);

      if (collision.collided) {
        // Determine collision direction and resolve appropriately
        if (collision.overlapY > 0 && this.player.velocityY >= 0) {
          // Landing on top of platform
          this.player.onGroundCollision(plat.y);
        } else if (collision.overlapY < 0) {
          // Hitting underside of platform
          this.player.y = plat.y + plat.height;
          this.player.velocityY = 0;
        } else if (collision.overlapX !== 0) {
          // Side collision (wall)
          this.player.x += collision.overlapX;
          this.player.velocityX = 0;
        }
      }
    }
  }

  /**
   * Perform AABB collision detection between two rectangles
   * @param a - First rectangle (must have x, y, width, height)
   * @param b - Second rectangle (must have x, y, width, height)
   * @returns Collision result with overlap values
   */
  private checkAABB(a: any, b: any): {
    collided: boolean;
    overlapX: number;
    overlapY: number;
  } {
    // Calculate overlap on each axis
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    return {
      collided: overlapX > 0 && overlapY > 0,
      // Signed overlap indicates push direction
      overlapX: a.x < b.x ? -(overlapX) : overlapX,
      overlapY: a.y < b.y ? -(overlapY) : overlapY,
    };
  }

  /**
   * Check if player has collected an item
   * @param item - Item to check collection for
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
    this.completionTimer = 2; // Show victory for 2 seconds before transition
    console.log('[LevelScene] Level complete!');
  }

  /**
   * Handle player death event
   */
  private onPlayerDied(): void {
    console.log('[LevelScene] Player died!');
    // TODO: Implement respawn logic (checkpoint or level restart)
  }

  /**
   * Handle checkpoint reached event
   * @param data - Checkpoint position data
   */
  private onCheckpointReached(data: any): void {
    console.log(`[LevelScene] Checkpoint reached at (${data.x}, ${data.y})`);
    // TODO: Save checkpoint as respawn location
  }

  /**
   * Get scene name for debugging
   * @returns 'LevelScene'
   */
  public getName(): string {
    return 'LevelScene';
  }
}

// Extend EventsType interface with scene-specific events
declare module '../utils/Constants' {
  interface EventsType {
    PAUSE_REQUEST: 'PAUSE_REQUEST';
    LEVEL_LOADED: 'LEVEL_LOADED';
  }
}

// Register additional event constants
(EVENTS as any).PAUSE_REQUEST = 'PAUSE_REQUEST';
(EVENTS as any).LEVEL_LOADED = 'LEVEL_LOADED';

export default LevelScene;
