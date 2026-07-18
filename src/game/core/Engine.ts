/**
 * Engine.ts - Game Engine Core (Responsive Edition)
 * 
 * Main game loop, rendering, and timing system.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Fixed timestep game loop
 * - Responsive canvas management (auto-scales to any screen)
 * - Device detection and optimization
 * - Delta time calculation
 * - FPS tracking
 * - High DPI support
 * - Orientation change handling
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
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
  devicePixelRatio: number;
  isMobile: boolean;
  isTablet: boolean;
  safeAreaTop: number;
  safeAreaBottom: number;
  safeAreaLeft: number;
  safeAreaRight: number;
}

type UpdateCallback = (time: TimeData) => void;
type RenderCallback = (context: RenderContext, time: TimeData) => void;

// ============================================================================
// DEVICE DETECTION UTILITIES
// ============================================================================

function getDeviceType(): { isMobile: boolean; isTablet: boolean } {
  if (typeof window === 'undefined') return { isMobile: false, isTablet: false };
  
  const ua = navigator.userAgent.toLowerCase();
  const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) && 
                   window.innerWidth < 768;
  const isTablet = (/ipad|android(?!.*mobile)/i.test(ua) || 
                    (window.innerWidth >= 768 && window.innerWidth < 1024));
  
  return { isMobile, isTablet };
}

function getSafeAreas(): { top: number; bottom: number; left: number; right: number } {
  if (typeof window === 'undefined' || !window.CSS?.supports('padding-top: env(safe-area-inset-top)')) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
  
  // These will be 0 on devices without notches
  return {
    top: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0,
    bottom: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0,
    left: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0,
    right: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sar')) || 0,
  };
}

// ============================================================================
// ENGINE CLASS
// ============================================================================

/**
 * Core game engine managing the main loop and rendering.
 * Fully responsive and optimized for all device types.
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
  private boundOrientationHandler: () => void;

  // Device info
  private deviceInfo: { isMobile: boolean; isTablet: boolean } = { isMobile: false, isTablet: false };
  private devicePixelRatio: number = 1;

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
    
    // Bind handlers
    this.boundResizeHandler = this.handleResize.bind(this);
    this.boundOrientationHandler = this.handleOrientationChange.bind(this);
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
    this.context = canvas.getContext('2d', {
      alpha: false,
      desynchronized: true, // Better performance on mobile
      powerPreference: 'high-performance',
    })!;

    // Detect device type
    this.deviceInfo = getDeviceType();
    
    // Get device pixel ratio for sharp rendering
    this.devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2); // Cap at 2x for performance

    // Set initial size
    this.resize();

    // Setup resize handler
    window.addEventListener('resize', this.boundResizeHandler);
    window.addEventListener('orientationchange', this.boundOrientationHandler);

    // Prevent default touch behaviors on canvas
    this.setupTouchPrevention();

    console.log(`[Engine] Initialized - Mobile: ${this.deviceInfo.isMobile}, Tablet: ${this.deviceInfo.isTablet}, DPR: ${this.devicePixelRatio}`);
    
    EventBus.emit(EVENTS.ENGINE_READY);
    
    return canvas;
  }

  /**
   * Prevent default touch behaviors that interfere with gameplay
   */
  private setupTouchPrevention(): void {
    if (!this.canvas) return;

    // Prevent context menu on long press
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Prevent default touch actions (scrolling, zooming)
    this.canvas.style.touchAction = 'none';
    this.canvas.style.webkitTouchCallout = 'none';
    this.canvas.style.webkitUserSelect = 'none';
    this.canvas.style.userSelect = 'none';
  }

  /**
   * Handle resize events with debouncing for mobile
   */
  private handleResize(): void {
    // Debounce resize for mobile (orientation changes can fire multiple times)
    clearTimeout((this as any).resizeTimeout);
    (this as any).resizeTimeout = setTimeout(() => {
      this.resize();
    }, this.deviceInfo.isMobile ? 100 : 16);
  }

  /**
   * Handle orientation change
   */
  private handleOrientationChange(): void {
    // Delay resize to allow browser to complete orientation change
    setTimeout(() => {
      this.deviceInfo = getDeviceType();
      this.resize();
      
      EventBus.emit(EVENTS.ORIENTATION_CHANGE, {
        isPortrait: window.innerHeight > window.innerWidth,
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }, 200);
  }

  /**
   * Resize canvas to fit container while maintaining aspect ratio
   * Fully responsive - works on all screen sizes
   */
  public resize(): void {
    if (!this.canvas || !this.context) return;

    const container = this.canvas.parentElement || document.body;
    const containerWidth = container.clientWidth || window.innerWidth;
    const containerHeight = container.clientHeight || window.innerHeight;

    // Get safe areas for notch devices
    const safeAreas = getSafeAreas();

    // Available space (accounting for safe areas)
    const availableWidth = containerWidth - safeAreas.left - safeAreas.right;
    const availableHeight = containerHeight - safeAreas.top - safeAreas.bottom;

    // Target aspect ratio (16:9 standard, but adaptable)
    const targetAspect = ConfigManager.game.canvasWidth / ConfigManager.game.canvasHeight;
    const containerAspect = availableWidth / availableHeight;

    let renderWidth: number;
    let renderHeight: number;
    let canvasCSSWidth: number;
    let canvasCSSHeight: number;

    if (containerAspect > targetAspect) {
      // Container is wider than needed - fit to height
      renderHeight = availableHeight;
      renderWidth = renderHeight * targetAspect;
      canvasCSSHeight = availableHeight;
      canvasCSSWidth = renderWidth;
    } else {
      // Container is taller than needed - fit to width
      renderWidth = availableWidth;
      renderHeight = renderWidth / targetAspect;
      canvasCSSWidth = availableWidth;
      canvasCSSHeight = renderHeight;
    }

    // Apply CSS size (visual size)
    this.canvas.style.width = `${canvasCSSWidth}px`;
    this.canvas.style.height = `${canvasCSSHeight}px`;
    this.canvas.style.position = 'absolute';
    this.canvas.style.left = `${(containerWidth - canvasCSSWidth) / 2 + safeAreas.left}px`;
    this.canvas.style.top = `${(containerHeight - canvasCSSHeight) / 2 + safeAreas.top}px`;

    // Calculate scale factor
    const baseScale = Math.min(
      canvasCSSWidth / ConfigManager.game.canvasWidth,
      canvasCSSHeight / ConfigManager.game.canvasHeight
    );

    // Apply device pixel ratio for crisp rendering (but cap for performance)
    const finalScale = Math.max(0.5, Math.min(baseScale * this.devicePixelRatio, 4));

    // Set actual pixel size (for crisp rendering)
    this.canvas.width = Math.floor(ConfigManager.game.canvasWidth * finalScale);
    this.canvas.height = Math.floor(ConfigManager.game.canvasHeight * finalScale);

    // Scale context to match logical coordinates
    this.context.setTransform(finalScale, 0, 0, finalScale, 0, 0);

    // Update render context
    this.renderContext = this.createRenderContext(baseScale, finalScale, safeAreas);

    console.log(`[Engine] Resized: ${this.canvas.width}x${this.canvas.height} (scale: ${baseScale.toFixed(2)}, DPR: ${finalScale.toFixed(2)})`);
  }

  /**
   * Create render context object with full device info
   */
  private createRenderContext(
    visualScale: number, 
    pixelScale: number,
    safeAreas: { top: number; bottom: number; left: number; right: number }
  ): RenderContext {
    return {
      canvas: this.canvas!,
      context: this.context!,
      screenWidth: this.canvas!.width,
      screenHeight: this.canvas!.height,
      width: ConfigManager.game.canvasWidth,
      height: ConfigManager.game.canvasHeight,
      scale: visualScale,
      offsetX: 0,
      offsetY: 0,
      devicePixelRatio: pixelScale,
      isMobile: this.deviceInfo.isMobile,
      isTablet: this.deviceInfo.isTablet,
      safeAreaTop: safeAreas.top,
      safeAreaBottom: safeAreas.bottom,
      safeAreaLeft: safeAreas.left,
      safeAreaRight: safeAreas.right,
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
   * Optimized for consistent timing across all devices
   */
  private gameLoopRAF(timestamp: number): void {
    if (!this.isRunning) return;

    this.animationFrameId = requestAnimationFrame((t) => this.gameLoopRAF(t));

    // Calculate delta time
    let deltaTime = timestamp - this.lastTimestamp;
    this.lastTimestamp = timestamp;

    // Cap delta time to prevent spiral of death (especially after tab switch)
    if (deltaTime > this.config.maxFrameTime) {
      deltaTime = this.config.maxFrameTime;
    }

    // Skip very small deltas (can happen on some mobile browsers)
    if (deltaTime < 1) return;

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

      // Run physics/update at fixed intervals
      while (this.accumulator >= this.config.fixedTimeStep) {
        if (this.updateCallback) {
          this.updateCallback({
            ...this.time,
            fixedDeltaTime: this.config.fixedTimeStep,
          });
        }
        
        this.accumulator -= this.config.fixedTimeStep;
      }

      // Calculate interpolation alpha for smooth rendering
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
    this.context.fillRect(0, 0, this.canvas.width / (this.devicePixelRatio || 1), this.canvas.height / (this.devicePixelRatio || 1));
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
  // DEVICE INFO
  // -------------------------------------------------------------------------

  /**
   * Check if running on mobile device
   */
  public isMobile(): boolean {
    return this.deviceInfo.isMobile;
  }

  /**
   * Check if running on tablet device
   */
  public isTablet(): boolean {
    return this.deviceInfo.isTablet;
  }

  /**
   * Get device info object
   */
  public getDeviceInfo(): { isMobile: boolean; isTablet: boolean } {
    return { ...this.deviceInfo };
  }

  // -------------------------------------------------------------------------
  // DEBUG
  // -------------------------------------------------------------------------

  /**
   * Draw debug info overlay
   */
  public drawDebugInfo(): void {
    if (!this.context || !this.renderContext) return;

    const { context, width, isMobile } = this.renderContext;

    // Reset transform for UI
    this.resetTransform();

    // Background
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(10, 10, isMobile ? 160 : 200, isMobile ? 90 : 80);

    // Text
    context.fillStyle = '#00ff00';
    context.font = `${isMobile ? 10 : 12}px monospace`;
    context.textAlign = 'left';

    const y = isMobile ? 24 : 30;
    const step = isMobile ? 16 : 18;
    
    context.fillText(`FPS: ${this.time.fps}`, 20, y);
    context.fillText(`Frame: ${this.time.frameCount}`, 20, y + step);
    context.fillText(`Time: ${this.getElapsedTime().toFixed(2)}s`, 20, y + step * 2);
    
    if (!isMobile) {
      context.fillText(`Delta: ${this.getDeltaTime().toFixed(3)}s`, 20, y + step * 3);
    }
    
    // Device indicator
    context.fillStyle = isMobile ? '#ff9900' : '#00ff00';
    context.fillText(isMobile ? '📱 MOBILE' : '🖥️ DESKTOP', 20, y + (isMobile ? step * 3 : step * 4));
  }

  // -------------------------------------------------------------------------
  // CLEANUP
  // -------------------------------------------------------------------------

  /**
   * Clean up engine resources
   */
  public destroy(): void {
    this.stop();
    
    clearTimeout((this as any).resizeTimeout);
    
    window.removeEventListener('resize', this.boundResizeHandler);
    window.removeEventListener('orientationchange', this.boundOrientationHandler);
    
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
    ORIENTATION_CHANGE: 'ORIENTATION_CHANGE';
  }
}
(EVENTS as any).ENGINE_READY = 'ENGINE_READY';
(EVENTS as any).ORIENTATION_CHANGE = 'ORIENTATION_CHANGE';

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export default Engine.getInstance();
