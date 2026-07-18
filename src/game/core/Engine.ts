/**
 * Engine.ts - Game Engine Core
 * 
 * Main game loop, rendering, and timing system.
 * Handles:
 * - Fixed timestep game loop
 * - Canvas management
 * - Delta time calculation
 * - FPS tracking
 * - Scene management
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { CANVAS } from '../utils/Constants';
import { ConfigManager } from '../config';
import EventBus from './EventBus';
import { EVENTS } from '../utils/Constants';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface EngineConfig {
  targetFPS: number;
  fixedTimeStep: number;
  maxFrameTime: number;
  useRequestAnimationFrame: boolean;
}

export interface TimeData {
  deltaTime: number;       // Actual time since last frame (ms)
  fixedDeltaTime: number;  // Fixed timestep value (ms)
  elapsedTime: number;     // Total elapsed time (ms)
  frameCount: number;      // Total frames rendered
  fps: number;             // Current FPS
  alpha: number;           // Interpolation factor for rendering
}

export interface RenderContext {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  screenWidth: number;
  screenHeight: number;
  width: number;
  height: number;
  scale: number;
  offsetX: number;
  offsetY: number;
}

type UpdateCallback = (time: TimeData) => void;
type RenderCallback = (context: RenderContext, time: TimeData) => void;

// ============================================================================
// ENGINE CLASS
// ============================================================================

/**
 * Core game engine managing the main loop and rendering.
 */
export class Engine {
  private static instance: Engine | null = null;

  // Canvas elements
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;

  // Timing
  private config: EngineConfig;
  private time: TimeData = {
    deltaTime: 0,
    fixedDeltaTime: 1000 / 60,
    elapsedTime: 0,
    frameCount: 0,
    fps: 0,
    alpha: 1,
  };

  // Loop control
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private animationFrameId: number | null = null;
  private lastTimestamp: number = 0;
  private accumulator: number = 0;
  private fpsUpdateTimer: number = 0;
  private frameCounter: number = 0;

  // Callbacks
  private updateCallback: UpdateCallback | null = null;
  private renderCallback: RenderCallback | null = null;

  // Render context cache
  private renderContext: RenderContext | null = null;

  // Bound handlers for proper cleanup
  private boundResizeHandler: () => void;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR & SINGLETON
  // -------------------------------------------------------------------------

  private constructor(config?: Partial<EngineConfig>) {
    this.config = {
      targetFPS: config?.targetFPS ?? ConfigManager.game.targetFPS,
      fixedTimeStep: config?.fixedTimeStep ?? 1000 / 60,
      maxFrameTime: config?.maxFrameTime ?? 250,
      useRequestAnimationFrame: config?.useRequestAnimationFrame ?? true,
    };

    this.time.fixedDeltaTime = this.config.fixedTimeStep;
  }

  /**
   * Get singleton instance
   */
  public static getInstance(config?: Partial<EngineConfig>): Engine {
    if (!Engine.instance) {
      Engine.instance = new Engine(config);
    }
    return Engine.instance;
  }

  /**
   * Destroy instance
   */
  public static destroyInstance(): void {
    if (Engine.instance) {
      Engine.instance.stop();
      Engine.instance = null;
    }
  }

  // -------------------------------------------------------------------------
  // INITIALIZATION
  // -------------------------------------------------------------------------

  /**
   * Initialize the engine with a canvas element
   */
  public initialize(canvasId?: string): HTMLCanvasElement {
    // Get or create canvas
    let canvas: HTMLCanvasElement;

    if (canvasId) {
      const existingCanvas = document.getElementById(canvasId);
      if (existingCanvas instanceof HTMLCanvasElement) {
        canvas = existingCanvas;
      } else {
        // Canvas not found - create it dynamically
        console.warn(`[Engine] Canvas "${canvasId}" not found, creating new canvas`);
        canvas = document.createElement('canvas');
        canvas.id = canvasId;
        document.body.appendChild(canvas);
      }
    } else {
      canvas = document.createElement('canvas');
      canvas.id = 'game-canvas';
      document.body.appendChild(canvas);
    }

    this.canvas = canvas;
    this.context = canvas.getContext('2d')!;

    // Set initial size
    this.resize();

    // Setup resize handler (store bound reference for proper cleanup)
    this.boundResizeHandler = this.resize.bind(this);
    window.addEventListener('resize', this.boundResizeHandler);

    console.log('[Engine] Initialized');
    
    EventBus.emit(EVENTS.ENGINE_READY);
    
    return canvas;
  }

  /**
   * Resize canvas to fit container while maintaining aspect ratio
   */
  public resize(): void {
    if (!this.canvas || !this.context) return;

    const container = this.canvas.parentElement || document.body;
    const containerWidth = container.clientWidth || window.innerWidth;
    const containerHeight = container.clientHeight || window.innerHeight;

    // Target aspect ratio
    const targetAspect = ConfigManager.game.canvasWidth / ConfigManager.game.canvasHeight;
    const containerAspect = containerWidth / containerHeight;

    let width: number;
    let height: number;

    if (containerAspect > targetAspect) {
      height = containerHeight;
      width = height * targetAspect;
    } else {
      width = containerWidth;
      height = width / targetAspect;
    }

    // Apply CSS size
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    // Set actual pixel size (for crisp rendering)
    const scale = Math.min(
      width / ConfigManager.game.canvasWidth,
      height / ConfigManager.game.canvasHeight
    );

    this.canvas.width = ConfigManager.game.canvasWidth * scale;
    this.canvas.height = ConfigManager.game.canvasHeight * scale;

    // Update render context
    this.renderContext = this.createRenderContext(scale);

    console.log(`[Engine] Resized to ${this.canvas.width}x${this.canvas.height} (scale: ${scale.toFixed(2)})`);
  }

  /**
   * Create render context object
   */
  private createRenderContext(scale: number): RenderContext {
    return {
      canvas: this.canvas!,
      context: this.context!,
      screenWidth: this.canvas!.width,
      screenHeight: this.canvas!.height,
      width: ConfigManager.game.canvasWidth,
      height: ConfigManager.game.canvasHeight,
      scale,
      offsetX: 0,
      offsetY: 0,
    };
  }

  // -------------------------------------------------------------------------
  // CALLBACK REGISTRATION
  // -------------------------------------------------------------------------

  /**
   * Set the update callback (called at fixed intervals)
   */
  public onUpdate(callback: UpdateCallback): Engine {
    this.updateCallback = callback;
    return this;
  }

  /**
   * Set the render callback (called every frame)
   */
  public onRender(callback: RenderCallback): Engine {
    this.renderCallback = callback;
    return this;
  }

  // -------------------------------------------------------------------------
  // GAME LOOP CONTROL
  // -------------------------------------------------------------------------

  /**
   * Start the game loop
   */
  public start(): void {
    if (this.isRunning) {
      console.warn('[Engine] Already running');
      return;
    }

    this.isRunning = true;
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.accumulator = 0;

    console.log('[Engine] Starting game loop');

    if (this.config.useRequestAnimationFrame) {
      this.gameLoopRAF(performance.now());
    } else {
      this.gameLoopSetInterval();
    }
  }

  /**
   * Stop the game loop
   */
  public stop(): void {
    this.isRunning = false;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    console.log('[Engine] Stopped');
  }

  /**
   * Pause the game loop (update stops, rendering continues)
   */
  public pause(): void {
    this.isPaused = true;
    console.log('[Engine] Paused');
  }

  /**
   * Resume the game loop
   */
  public resume(): void {
    if (this.isPaused) {
      this.isPaused = false;
      this.lastTimestamp = performance.now();
      console.log('[Engine] Resumed');
    }
  }

  /**
   * Check if engine is running
   */
  public getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Check if engine is paused
   */
  public getIsPaused(): boolean {
    return this.isPaused;
  }

  // -------------------------------------------------------------------------
  // GAME LOOP IMPLEMENTATIONS
  // -------------------------------------------------------------------------

  /**
   * Main game loop using requestAnimationFrame
   */
  private gameLoopRAF(timestamp: number): void {
    if (!this.isRunning) return;

    this.animationFrameId = requestAnimationFrame((t) => this.gameLoopRAF(t));

    // Calculate delta time
    let deltaTime = timestamp - this.lastTimestamp;
    this.lastTimestamp = timestamp;

    // Cap delta time to prevent spiral of death
    if (deltaTime > this.config.maxFrameTime) {
      deltaTime = this.config.maxFrameTime;
    }

    // Update time data
    this.time.deltaTime = deltaTime;
    this.time.elapsedTime += deltaTime;
    this.time.frameCount++;

    // FPS calculation
    this.frameCounter++;
    this.fpsUpdateTimer += deltaTime;
    if (this.fpsUpdateTimer >= 1000) {
      this.time.fps = this.frameCounter;
      this.frameCounter = 0;
      this.fpsUpdateTimer -= 1000;
    }

    // Fixed timestep update
    if (!this.isPaused) {
      this.accumulator += deltaTime;

      while (this.accumulator >= this.config.fixedTimeStep) {
        // Run update callback
        if (this.updateCallback) {
          this.updateCallback({
            ...this.time,
            fixedDeltaTime: this.config.fixedTimeStep,
          });
        }
        
        this.accumulator -= this.config.fixedTimeStep;
      }

      // Calculate interpolation alpha
      this.time.alpha = this.accumulator / this.config.fixedTimeStep;
    }

    // Render (always runs, even when paused)
    if (this.renderCallback && this.renderContext) {
      this.renderCallback(this.renderContext, this.time);
    }
  }

  /**
   * Fallback game loop using setInterval (less accurate)
   */
  private gameLoopSetInterval(): void {
    // Not recommended, but available as fallback
    console.warn('[Engine] Using setInterval fallback (not recommended)');
    
    const interval = 1000 / this.config.targetFPS;
    const loop = setInterval(() => {
      if (!this.isRunning) {
        clearInterval(loop);
        return;
      }

      this.time.deltaTime = interval;
      this.time.elapsedTime += interval;
      this.time.frameCount++;

      if (!this.isPaused && this.updateCallback) {
        this.updateCallback(this.time);
      }

      if (this.renderCallback && this.renderContext) {
        this.renderCallback(this.renderContext, this.time);
      }
    }, interval);
  }

  // -------------------------------------------------------------------------
  // TIME ACCESSORS
  // -------------------------------------------------------------------------

  /**
   * Get current time data
   */
  public getTime(): TimeData {
    return { ...this.time };
  }

  /**
   * Get current FPS
   */
  public getFPS(): number {
    return this.time.fps;
  }

  /**
   * Get total elapsed time in seconds
   */
  public getElapsedTime(): number {
    return this.time.elapsedTime / 1000;
  }

  /**
   * Get delta time in seconds
   */
  public getDeltaTime(): number {
    return this.time.deltaTime / 1000;
  }

  // -------------------------------------------------------------------------
  // RENDERING HELPERS
  // -------------------------------------------------------------------------

  /**
   * Clear the canvas
   */
  public clear(color?: string): void {
    if (!this.context || !this.canvas) return;

    this.context.fillStyle = color || CANVAS.BACKGROUND_COLOR;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Get the current render context
   */
  public getRenderContext(): RenderContext | null {
    return this.renderContext;
  }

  /**
   * Save canvas state
   */
  public saveState(): void {
    this.context?.save();
  }

  /**
   * Restore canvas state
   */
  public restoreState(): void {
    this.context?.restore();
  }

  /**
   * Apply camera transform
   */
  public applyCamera(cameraX: number, cameraY: number, zoom: number = 1): void {
    if (!this.context || !this.renderContext) return;

    const { scale } = this.renderContext;
    
    this.context.setTransform(zoom * scale, 0, 0, zoom * scale, 0, 0);
    this.context.translate(-cameraX, -cameraY);

    if (this.renderContext) {
      this.renderContext.offsetX = cameraX;
      this.renderContext.offsetY = cameraY;
    }
  }

  /**
   * Reset transforms to default
   */
  public resetTransform(): void {
    if (!this.context || !this.renderContext) return;

    const { scale } = this.renderContext;
    this.context.setTransform(scale, 0, 0, scale, 0, 0);

    this.renderContext.offsetX = 0;
    this.renderContext.offsetY = 0;
  }

  // -------------------------------------------------------------------------
  // DEBUG
  // -------------------------------------------------------------------------

  /**
   * Draw debug info overlay
   */
  public drawDebugInfo(): void {
    if (!this.context || !this.renderContext) return;

    const { context, width } = this.renderContext;

    // Reset transform for UI
    this.resetTransform();

    // Background
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(10, 10, 200, 80);

    // Text
    context.fillStyle = '#00ff00';
    context.font = '12px monospace';
    context.textAlign = 'left';

    context.fillText(`FPS: ${this.time.fps}`, 20, 30);
    context.fillText(`Frame: ${this.time.frameCount}`, 20, 48);
    context.fillText(`Time: ${this.getElapsedTime().toFixed(2)}s`, 20, 66);
    context.fillText(`Delta: ${this.getDeltaTime().toFixed(3)}s`, 20, 84);
  }

  // -------------------------------------------------------------------------
  // CLEANUP
  // -------------------------------------------------------------------------

  /**
   * Clean up engine resources
   */
  public destroy(): void {
    this.stop();
    if (this.boundResizeHandler) {
      window.removeEventListener('resize', this.boundResizeHandler);
    }
    
    if (this.canvas && this.canvas.parentNode === document.body) {
      document.body.removeChild(this.canvas);
    }

    this.canvas = null;
    this.context = null;
    this.renderContext = null;

    console.log('[Engine] Destroyed');
  }
}

// ============================================================================
// ADDITIONAL EVENT
// ============================================================================

declare module '../utils/Constants' {
  interface EventsType {
    ENGINE_READY: 'ENGINE_READY';
  }
}

(EVENTS as any).ENGINE_READY = 'ENGINE_READY';

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export default Engine.getInstance();
