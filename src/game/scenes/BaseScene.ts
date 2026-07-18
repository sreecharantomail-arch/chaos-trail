/**
 * BaseScene.ts - Base Scene Class
 * 
 * Abstract base class for all game scenes in Chaos Trial.
 * Provides a standardized lifecycle for scene management:
 * 
 * Lifecycle:
 * 1. initialize() - Called once when scene is first created
 * 2. enter() - Called each time scene becomes active (with optional data)
 * 3. update() / render() - Called every frame while active
 * 4. exit() - Called when transitioning to another scene
 * 5. destroy() - Called when scene is being removed permanently
 * 
 * @example
 * See MenuScene.ts or LevelScene.ts for implementation examples
 */

import EventBus from '../core/EventBus';
import { Engine, RenderContext, TimeData } from '../core/Engine';

/**
 * Abstract base class for all game scenes.
 * 
 * Scenes represent different states/screens of the game such as:
 * - Menu screens
 * - Gameplay levels
 * - Pause menus
 * - Transition screens
 * - Game over/victory screens
 * 
 * Each scene manages its own state and rendering logic,
 * with the Engine handling transitions between scenes.
 */
export abstract class BaseScene {
  /** Reference to the game engine (set during initialize) */
  protected engine: Engine | null = null;
  
  /** Whether initialize() has been called */
  protected isInitialized: boolean = false;
  
  /** Whether scene is currently the active scene */
  protected isActive: boolean = false;

  /**
   * Initialize the scene (called once when first loaded).
   * 
   * Use this for:
   * - Loading assets specific to this scene
   * - Setting up event listeners
   * - Creating persistent objects
   * - One-time configuration
   * 
   * @param engine - Reference to the main game engine
   */
  public async initialize(engine: Engine): Promise<void> {
    this.engine = engine;
    await this.onInitialize();
    this.isInitialized = true;
  }

  /**
   * Override for custom initialization logic.
   * Called automatically by initialize().
   */
  protected async onInitialize(): Promise<void> {}

  /**
   * Enter the scene (called each time scene becomes active).
   * 
   * Use this for:
   * - Resetting scene state
   * - Processing transition data
   * - Starting animations
   * - Playing music
   * 
   * @param data - Optional data passed from previous scene
   */
  public async enter(data?: any): Promise<void> {
    this.isActive = true;
    await this.onEnter(data);
  }

  /**
   * Override for custom enter behavior.
   * Called automatically by enter().
   * 
   * @param _data - Optional data from previous scene (ignore if not needed)
   */
  protected async onEnter(_data?: any): Promise<void> {}

  /**
   * Exit the scene (called when leaving to another scene).
   * 
   * Use this for:
   * - Saving state
   * - Cleaning up temporary objects
   * - Stopping sounds
   * - Fading out effects
   */
  public async exit(): Promise<void> {
    this.isActive = false;
    await this.onExit();
  }

  /**
   * Override for custom exit behavior.
   * Called automatically by exit().
   */
  protected async onExit(): Promise<void> {}

  /**
   * Update scene logic (called every frame while active).
   * 
   * Implementations should:
   * - Process input
   * - Update game objects
   * - Check win/lose conditions
   * - Handle physics/collisions
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public abstract update(deltaTime: number): void;

  /**
   * Render the scene (called every frame while active).
   * 
   * Implementations should:
   * - Clear or draw background
   * - Render game objects
   * - Draw UI/HUD elements
   * - Apply visual effects
   * 
   * @param context - Render context containing canvas info
   * @param time - Timing information for animations
   */
  public abstract render(context: RenderContext, time: TimeData): void;

  /**
   * Handle window/screen resize events.
   * 
   * Override to respond to screen size changes,
   * such as repositioning UI elements.
   * 
   * @param _width - New screen width in pixels
   * @param _height - New screen height in pixels
   */
  public onResize(_width: number, _height: number): void {}

  /**
   * Clean up resources and prepare for removal.
   * 
   * Called when scene is being permanently destroyed
   * (not just deactivated). Use for:
   * - Removing event listeners
   * - Freeing memory
   * - Cancelling async operations
   */
  public destroy(): void {
    this.onDestroy();
    this.isInitialized = false;
    this.isActive = false;
  }

  /**
   * Override for custom cleanup logic.
   * Called automatically by destroy().
   */
  protected onDestroy(): void {}

  /**
   * Get the name of this scene for debugging/logging.
   * @returns String identifier for this scene type
   */
  public abstract getName(): string;
}

export default BaseScene;
