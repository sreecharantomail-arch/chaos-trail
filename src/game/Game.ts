/**
 * Game.ts - Main Game Class
 * 
 * Central game controller that orchestrates all systems.
 * Manages the game loop, scene management, and system initialization.
 * 
 * This is the primary entry point for the game logic.
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import Engine, { RenderContext, TimeData } from './core/Engine';
import EventBus from './core/EventBus';
import InputManager from './managers/InputManager';
import GameStateManager from './core/GameState';
import AssetLoader from './core/AssetLoader';
import { ConfigManager } from './config';

// Scenes
import { BaseScene } from './scenes/BaseScene';
import { MenuScene } from './scenes/MenuScene';
import { LevelScene } from './scenes/LevelScene';
import { GameOverScene } from './scenes/GameOverScene';
import { VictoryScene } from './scenes/VictoryScene';

// Systems
import { ParticleSystem } from './effects/Particles';
import { ScreenShake } from './effects/ScreenShake';
import { CameraEffects } from './effects/CameraEffects';

// Constants
import { EVENTS, GameState, CANVAS } from './utils/Constants';

// ============================================================================
// GAME CONFIGURATION
// ============================================================================

export interface GameConfig {
  canvasId?: string;
  debugMode?: boolean;
  startScene?: string;
}

// ============================================================================
// GAME CLASS
// ============================================================================

/**
 * Main game class - orchestrates all game systems and scenes.
 */
export class Game {
  // Core systems
  private engine!: Engine;
  private inputManager!: InputManager;
  private gameStateManager!: typeof GameStateManager;
  private eventBus!: EventBus;
  private assetLoader!: AssetLoader;

  // Visual effects
  public particles: ParticleSystem;
  public screenShake: ScreenShake;
  public cameraEffects: CameraEffects;

  // Scene management
  private scenes: Map<string, BaseScene> = new Map();
  private currentScene: BaseScene | null = null;

  // State
  private isInitialized: boolean = false;
  private isRunning: boolean = false;
  private config: GameConfig;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR
  // -------------------------------------------------------------------------

  constructor(config: GameConfig = {}) {
    this.config = {
      canvasId: config.canvasId || 'game-canvas',
      debugMode: config.debugMode ?? ConfigManager.game.showFPS,
      startScene: config.startScene || 'menu',
    };

    // Initialize effects systems
    this.particles = new ParticleSystem();
    this.screenShake = new ScreenShake();
    this.cameraEffects = new CameraEffects();

    console.log('[Game] Game instance created');
  }

  // -------------------------------------------------------------------------
  // INITIALIZATION
  // -------------------------------------------------------------------------

  /**
   * Initialize the game (call once before starting)
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('[Game] Already initialized');
      return;
    }

    console.log('[Game] Initializing...');

    try {
      // Initialize core systems
      await this.initializeCoreSystems();

      // Register scenes
      this.registerScenes();

      // Register event listeners
      this.registerGlobalEvents();

      // Load initial assets
      await this.loadInitialAssets();

      this.isInitialized = true;
      console.log('[Game] Initialization complete!');

      // Emit ready event
      EventBus.emit(EVENTS.GAME_READY);
    } catch (error) {
      console.error('[Game] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Initialize core engine systems
   */
  private async initializeCoreSystems(): Promise<void> {
    // Get or create engine (already a singleton instance)
    this.engine = Engine;

    // Initialize input manager
    this.inputManager = InputManager;
    this.inputManager.registerDefaultActions();

    // Get other singletons (already instances)
    this.eventBus = EventBus;
    this.assetLoader = AssetLoader;

    // Configure event bus for debugging
    if (this.config.debugMode) {
      this.eventBus.setDebugMode(true);
    }
  }

  /**
   * Register all game scenes
   */
  private registerScenes(): void {
    // Create scene instances
    const menuScene = new MenuScene();
    const levelScene = new LevelScene();
    const gameOverScene = new GameOverScene();
    const victoryScene = new VictoryScene();

    // Register in map
    this.scenes.set('menu', menuScene);
    this.scenes.set('level', levelScene);
    this.scenes.set('gameOver', gameOverScene);
    this.scenes.set('victory', victoryScene);

    console.log(`[Game] Registered ${this.scenes.size} scenes`);
  }

  /**
   * Register global event listeners
   */
  private registerGlobalEvents(): void {
    // State change events
    GameStateManager.onTransition('*', 'PLAYING', () => this.changeScene('level'));
    GameStateManager.onTransition('*', 'MENU', () => this.changeScene('menu'));
    GameStateManager.onTransition('*', 'GAME_OVER', () => this.changeScene('gameOver'));
    GameStateManager.onTransition('*', 'VICTORY', () => this.changeScene('victory'));

    // Game events
    EventBus.on(EVENTS.SCREEN_SHAKE, (data) => {
      this.screenShake.shake(data);
    });

    EventBus.on(EVENTS.PARTICLE_SPAWN, (data) => {
      this.particles.emit(data);
    });

    console.log('[Game] Global events registered');
  }

  /**
   * Load initial assets
   */
  private async loadInitialAssets(): Promise<void> {
    // Register base assets (would be more extensive)
    this.assetLoader.setBasePath('/game/assets/');
    
    console.log('[Game] Initial assets registered');
  }

  // -------------------------------------------------------------------------
  // GAME LOOP CONTROL
  // -------------------------------------------------------------------------

  /**
   * Start the game
   */
  public start(canvasElement?: HTMLElement): HTMLCanvasElement {
    if (!this.isInitialized) {
      throw new Error('[Game] Must call initialize() before start()');
    }

    if (this.isRunning) {
      console.warn('[Game] Already running');
      return this.engine.getRenderContext()?.canvas || document.createElement('canvas');
    }

    console.log('[Game] Starting...');

    // Initialize engine with canvas
    const canvas = this.engine.initialize(this.config.canvasId);

    // Setup input on canvas/window
    this.inputManager.initialize(canvasElement || window);

    // Set up update callback
    this.engine.onUpdate((time) => this.update(time));

    // Set up render callback
    this.engine.onRender((context, time) => this.render(context, time));

    // Start the engine/game loop
    this.engine.start();

    // Change to initial scene
    this.changeScene(this.config.startScene || 'menu');

    // Set initial state (follow proper state machine: BOOT → LOADING → MENU)
    // Use try-catch since we may already be past BOOT state during hot-reload
    try {
      GameStateManager.changeState(GameState.LOADING);
    } catch (e) {
      // May fail if not in BOOT state, that's okay
      console.log('[Game] State note: Already past BOOT state');
    }
    
    // Small delay to simulate loading, then go to menu
    setTimeout(() => {
      try {
        GameStateManager.changeState(GameState.MENU);
      } catch (e) {
        // Menu scene should be active now regardless
      }
    }, 100);

    this.isRunning = true;

    console.log('[Game] Started successfully!');

    return canvas;
  }

  /**
   * Stop the game
   */
  public stop(): void {
    if (!this.isRunning) return;

    this.engine.stop();
    this.isRunning = false;

    console.log('[Game] Stopped');
  }

  /**
   * Pause/unpause the game
   */
  public togglePause(): void {
    if (this.engine.getIsPaused()) {
      this.engine.resume();
      GameStateManager.changeState(GameState.PLAYING);
    } else {
      this.engine.pause();
      GameStateManager.changeState(GameState.PAUSED);
    }
  }

  // -------------------------------------------------------------------------
  // UPDATE & RENDER
  // -------------------------------------------------------------------------

  /**
   * Main update loop (called by engine at fixed intervals)
   */
  private update(time: TimeData): void {
    // Update input
    this.inputManager.update(time.deltaTime);

    // Update current scene
    if (this.currentScene) {
      this.currentScene.update(time.deltaTime);
    }

    // Update effects
    this.particles.update(time.deltaTime);
    this.screenShake.update(time.deltaTime);
    this.cameraEffects.updateZoom(time.deltaTime);

    // Process queued events
    EventBus.processQueue();
  }

  /**
   * Main render loop (called by engine every frame)
   */
  private render(context: RenderContext, time: TimeData): void {
    const ctx = context.context;

    // Get screen shake offset
    const shakeOffset = this.screenShake.getOffset();

    // Apply shake offset
    ctx.save();
    ctx.translate(shakeOffset.x, shakeOffset.y);

    // Render current scene
    if (this.currentScene) {
      this.currentScene.render(context, time);
    }

    // Render particles on top
    this.particles.render(ctx);

    ctx.restore();

    // Render camera effects (flash, fade, vignette)
    this.cameraEffects.renderEffects(ctx, context.screenWidth, context.screenHeight);

    // Debug info
    if (this.config.debugMode) {
      this.engine.drawDebugInfo();
    }
  }

  // -------------------------------------------------------------------------
  // SCENE MANAGEMENT
  // -------------------------------------------------------------------------

  /**
   * Change to a different scene
   */
  public async changeScene(sceneName: string, data?: any): Promise<void> {
    const newScene = this.scenes.get(sceneName);

    if (!newScene) {
      console.error(`[Game] Scene not found: ${sceneName}`);
      return;
    }

    console.log(`[Game] Changing scene to: ${sceneName}`);

    // Exit current scene
    if (this.currentScene) {
      await this.currentScene.exit();
    }

    // Initialize new scene if needed
    if (!newScene.getName()) { // Simple check for initialized state
      await newScene.initialize(this.engine);
    }

    // Enter new scene
    await newScene.enter(data);

    this.currentScene = newScene;

    EventBus.emit(EVENTS.SCENE_CHANGED, { scene: sceneName });
  }

  /**
   * Get current scene name
   */
  public getCurrentSceneName(): string | null {
    return this.currentScene?.getName() || null;
  }

  /**
   * Get a registered scene by name
   */
  public getScene(name: string): BaseScene | undefined {
    return this.scenes.get(name);
  }

  // -------------------------------------------------------------------------
  // UTILITY METHODS
  // -------------------------------------------------------------------------

  /**
   * Get the engine instance
   */
  public getEngine(): Engine {
    return this.engine;
  }

  /**
   * Get the input manager
   */
  public getInputManager(): InputManager {
    return this.inputManager;
  }

  /**
   * Check if game is running
   */
  public getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Check if game is initialized
   */
  public getIsInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Restart the game completely
   */
  public restart(): void {
    console.log('[Game] Restarting...');
    this.stop();
    
    setTimeout(() => {
      this.start();
    }, 100);
  }

  /**
   * Clean up all resources
   */
  public destroy(): void {
    this.stop();

    // Destroy current scene
    if (this.currentScene) {
      this.currentScene.destroy();
    }

    // Clear scenes
    this.scenes.clear();

    // Clear particles
    this.particles.clear();

    // Destroy input
    this.inputManager.destroy();

    // Destroy engine
    this.engine.destroy();

    this.isInitialized = false;
    this.currentScene = null;

    console.log('[Game] Destroyed');
  }
}

// ============================================================================
// ADDITIONAL EVENT
// ============================================================================

declare module './utils/Constants' {
  interface EventsType {
    GAME_READY: 'GAME_READY';
    SCENE_CHANGED: 'SCENE_CHANGED';
  }
}
(EVENTS as any).GAME_READY = 'GAME_READY';
(EVENTS as any).SCENE_CHANGED = 'SCENE_CHANGED';

// ============================================================================
// EXPORT
// ============================================================================

export default Game;
