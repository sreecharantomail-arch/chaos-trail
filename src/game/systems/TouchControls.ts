/**
 * TouchControls.ts - Virtual Touch Controls System
 * 
 * Provides on-screen touch controls for mobile and tablet devices.
 * Includes:
 * - Virtual D-pad (directional controls)
 * - Action buttons (jump, attack, dash, interact)
 * - Swipe gesture recognition
 * - Haptic feedback support
 * - Adaptive layout for different screen sizes
 * 
 * Features:
 * - Semi-transparent overlay that doesn't block gameplay visibility
 * - Responsive sizing based on screen size
 * - Multi-touch support
 * - Visual feedback on press
 * - Configurable button layout
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import { RenderContext } from '../core/Engine';
import EventBus from '../core/EventBus';
import { EVENTS } from '../utils/Constants';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface TouchButton {
  id: string;
  action: string;
  x: number;        // Relative position (0-1)
  y: number;        // Relative position (0-1)
  radius: number;   // Relative size (0-1)
  label: string;    // Display label or icon
  color: string;    // Button color
  pressed: boolean;
  touchId: number | null;
}

export interface DPadState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface TouchControlsConfig {
  /** Enable/disable the entire system */
  enabled: boolean;
  /** Show D-pad on left side */
  showDPad: boolean;
  /** Show action buttons on right side */
  showActionButtons: boolean;
  /** Opacity of controls when not pressed (0-1) */
  idleOpacity: number;
  /** Opacity of controls when pressed (0-1) */
  activeOpacity: number;
  /** Size multiplier for smaller screens */
  scaleFactor: number;
  /** Enable haptic feedback */
  hapticFeedback: boolean;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: TouchControlsConfig = {
  enabled: true,
  showDPad: true,
  showActionButtons: true,
  idleOpacity: 0.4,
  activeOpacity: 0.8,
  scaleFactor: 1,
  hapticFeedback: true,
};

// ============================================================================
// TOUCH CONTROLS CLASS
// ============================================================================

/**
 * Virtual touch controls system for mobile gaming.
 * Renders on-screen buttons and processes touch input.
 */
export class TouchControls {
  private config: TouchControlsConfig;
  
  // D-pad state
  private dPadState: DPadState = { left: false, right: false, up: false, down: false };
  
  // Action buttons
  private actionButtons: TouchButton[] = [];
  
  // Active touches tracking
  private activeTouches: Map<number, string> = new Map();
  
  // Screen dimensions (updated on resize)
  private screenWidth: number = 0;
  private screenHeight: number = 0;
  
  // D-pad geometry (calculated on resize)
  private dPadCenterX: number = 0;
  private dPadCenterY: number = 0;
  private dPadRadius: number = 0;
  
  // Animation
  private pulseTime: number = 0;
  
  // State
  private initialized: boolean = false;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR
  // -------------------------------------------------------------------------

  constructor(config?: Partial<TouchControlsConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.setupDefaultButtons();
  }

  // -------------------------------------------------------------------------
  // INITIALIZATION
  // -------------------------------------------------------------------------

  /**
   * Initialize the touch controls system
   */
  public initialize(): void {
    if (this.initialized || typeof document === 'undefined') return;
    
    this.setupEventListeners();
    this.initialized = true;
    
    console.log('[TouchControls] Initialized');
  }

  /**
   * Set up default action buttons
   */
  private setupDefaultButtons(): void {
    this.actionButtons = [
      {
        id: 'btn-jump',
        action: 'jump',
        x: 0.88,
        y: 0.65,
        radius: 0.06,
        label: 'A',
        color: '#22c55e',
        pressed: false,
        touchId: null,
      },
      {
        id: 'btn-attack',
        action: 'attack',
        x: 0.78,
        y: 0.75,
        radius: 0.05,
        label: 'B',
        color: '#ef4444',
        pressed: false,
        touchId: null,
      },
      {
        id: 'btn-dash',
        action: 'dash',
        x: 0.92,
        y: 0.78,
        radius: 0.045,
        label: '⚡',
        color: '#f59e0b',
        pressed: false,
        touchId: null,
      },
      {
        id: 'btn-pause',
        action: 'pause',
        x: 0.5,
        y: 0.08,
        radius: 0.03,
        label: '⏸',
        color: '#64748b',
        pressed: false,
        touchId: null,
      },
    ];
  }

  /**
   * Set up touch event listeners
   */
  private setupEventListeners(): void {
    const canvas = document.getElementById('chaos-trial-canvas') || document.querySelector('canvas');
    
    if (!canvas) {
      console.warn('[TouchControls] No canvas found for touch events');
      return;
    }

    // Touch events
    canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
    canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false });
    canvas.addEventListener('touchcancel', this.handleTouchEnd.bind(this), { passive: false });

    console.log('[TouchControls] Event listeners set up');
  }

  // -------------------------------------------------------------------------
  // UPDATE
  // -------------------------------------------------------------------------

  /**
   * Update touch controls state each frame
   * @param deltaTime - Time since last frame in seconds
   */
  public update(deltaTime: number): void {
    this.pulseTime += deltaTime;
  }

  // -------------------------------------------------------------------------
  // RENDERING
  // -------------------------------------------------------------------------

  /**
   * Render the touch controls overlay
   * @param ctx - Canvas 2D context
   * @param context - Render context with screen info
   */
  public render(ctx: CanvasRenderingContext2D, context: RenderContext): void {
    if (!this.config.enabled) return;

    this.screenWidth = context.width;
    this.screenHeight = context.height;

    // Calculate scale factor for different screens
    const minDimension = Math.min(this.screenWidth, this.screenHeight);
    const baseSize = Math.max(320, minDimension);
    const scale = (baseSize / 320) * this.config.scaleFactor;

    // Save context state
    ctx.save();

    // Render D-pad (left side)
    if (this.config.showDPad) {
      this.renderDPad(ctx, scale);
    }

    // Render action buttons (right side)
    if (this.config.showActionButtons) {
      this.renderActionButtons(ctx, scale);
    }

    // Restore context state
    ctx.restore();
  }

  /**
   * Render the virtual D-pad
   */
  private renderDPad(ctx: CanvasRenderingContext2D, scale: number): void {
    const centerX = 70 * scale;
    const centerY = this.screenHeight - 80 * scale;
    const radius = 45 * scale;
    const buttonRadius = 28 * scale;

    // Store for hit detection
    this.dPadCenterX = centerX;
    this.dPadCenterY = centerY;
    this.dPadRadius = radius;

    // D-pad background circle (subtle)
    ctx.globalAlpha = this.config.idleOpacity * 0.5;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Direction buttons
    const directions = [
      { dir: 'left' as keyof DPadState, angle: Math.PI, x: -1, y: 0, label: '◀' },
      { dir: 'right' as keyof DPadState, angle: 0, x: 1, y: 0, label: '▶' },
      { dir: 'up' as keyof DPadState, angle: -Math.PI / 2, x: 0, y: -1, label: '▲' },
      { dir: 'down' as keyof DPadState, angle: Math.PI / 2, x: 0, y: 1, label: '▼' },
    ];

    for (const dir of directions) {
      const bx = centerX + dir.x * (radius * 0.55);
      const by = centerY + dir.y * (radius * 0.55);
      const isPressed = this.dPadState[dir.dir];

      // Button background
      ctx.globalAlpha = isPressed ? this.config.activeOpacity : this.config.idleOpacity;
      
      // Outer glow when pressed
      if (isPressed) {
        ctx.fillStyle = '#6366f1';
        ctx.beginPath();
        ctx.arc(bx, by, buttonRadius + 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Button body
      ctx.fillStyle = isPressed ? '#818cf8' : '#334155';
      ctx.beginPath();
      ctx.arc(bx, by, buttonRadius, 0, Math.PI * 2);
      ctx.fill();

      // Button border
      ctx.strokeStyle = isPressed ? '#a5b4fc' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Direction arrow/label
      ctx.fillStyle = isPressed ? '#fff' : '#94a3b8';
      ctx.font = `bold ${14 * scale}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dir.label, bx, by);
    }

    ctx.globalAlpha = 1;
  }

  /**
   * Render action buttons
   */
  private renderActionButtons(ctx: CanvasRenderingContext2D, scale: number): void {
    for (const btn of this.actionButtons) {
      const bx = btn.x * this.screenWidth;
      const by = btn.y * this.screenHeight;
      const br = btn.radius * Math.min(this.screenWidth, this.screenHeight);

      // Skip pause button on very small screens
      if (btn.id === 'btn-pause' && this.screenWidth < 400) continue;

      // Button glow when pressed
      if (btn.pressed) {
        ctx.globalAlpha = this.config.activeOpacity * 0.5;
        ctx.fillStyle = btn.color;
        ctx.beginPath();
        ctx.arc(bx, by, br + 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Button body
      ctx.globalAlpha = btn.pressed ? this.config.activeOpacity : this.config.idleOpacity;
      ctx.fillStyle = btn.pressed ? btn.color : '#334155';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();

      // Button border
      ctx.strokeStyle = btn.pressed ? '#fff' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Button label
      ctx.fillStyle = btn.pressed ? '#fff' : '#cbd5e1';
      ctx.font = `bold ${br * 0.7}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, bx, by);

      // Subtle pulse animation for jump button
      if (btn.id === 'btn-jump' && !btn.pressed) {
        const pulse = Math.sin(this.pulseTime * 3) * 0.1 + 0.9;
        ctx.globalAlpha = this.config.idleOpacity * 0.3 * pulse;
        ctx.fillStyle = btn.color;
        ctx.beginPath();
        ctx.arc(bx, by, br + 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // TOUCH EVENT HANDLERS
  // -------------------------------------------------------------------------

  /**
   * Handle touch start event
   */
  private handleTouchStart(event: TouchEvent): void {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];
      const pos = this.getTouchPosition(touch);

      // Check D-pad first (left half of screen)
      if (pos.x < this.screenWidth * 0.5 && this.config.showDPad) {
        const dPadDir = this.getDPadDirection(pos.x, pos.y);
        if (dPadDir) {
          this.setDPadDirection(dPadDir, true);
          this.activeTouches.set(touch.identifier, `dpad-${dPadDir}`);
          this.triggerHaptic();
          EventBus.emit(EVENTS.TOUCH_ACTION, { action: dPadDir, phase: 'start' });
          continue;
        }
      }

      // Check action buttons (right half of screen)
      if (pos.x >= this.screenWidth * 0.4 && this.config.showActionButtons) {
        const button = this.getTouchedButton(pos.x, pos.y);
        if (button) {
          button.pressed = true;
          button.touchId = touch.identifier;
          this.activeTouches.set(touch.identifier, `button-${button.id}`);
          this.triggerHaptic();
          EventBus.emit(EVENTS.TOUCH_ACTION, { action: button.action, phase: 'start' });
          
          // Emit specific action events
          if (button.action === 'jump') EventBus.emit(EVENTS.TOUCH_JUMP);
          if (button.action === 'attack') EventBus.emit(EVENTS.TOUCH_ATTACK);
          if (button.action === 'dash') EventBus.emit(EVENTS.TOUCH_DASH);
          if (button.action === 'pause') EventBus.emit(EVENTS.TOUCH_PAUSE);
          continue;
        }
      }
    }
  }

  /**
   * Handle touch move event
   */
  private handleTouchMove(event: TouchEvent): void {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];
      const pos = this.getTouchPosition(touch);
      const existingAction = this.activeTouches.get(touch.identifier);

      // Update D-pad direction if dragging on D-pad
      if (existingAction?.startsWith('dpad-')) {
        // Clear current direction
        const oldDir = existingAction.replace('dpad-', '') as keyof DPadState;
        this.setDPadDirection(oldDir, false);

        // Get new direction
        const newDir = this.getDPadDirection(pos.x, pos.y);
        if (newDir) {
          this.setDPadDirection(newDir, true);
          this.activeTouches.set(touch.identifier, `dpad-${newDir}`);
        } else {
          this.activeTouches.delete(touch.identifier);
        }
      }
    }
  }

  /**
   * Handle touch end/cancel event
   */
  private handleTouchEnd(event: TouchEvent): void {
    event.preventDefault();

    for (let i = 0; i < event.changedTouches.length; i++) {
      const touch = event.changedTouches[i];
      const action = this.activeTouches.get(touch.identifier);

      if (!action) continue;

      if (action.startsWith('dpad-')) {
        const dir = action.replace('dpad-', '') as keyof DPadState;
        this.setDPadDirection(dir, false);
        EventBus.emit(EVENTS.TOUCH_ACTION, { action: dir, phase: 'end' });
      } else if (action.startsWith('button-')) {
        const buttonId = action.replace('button-', '');
        const button = this.actionButtons.find(b => b.id === buttonId);
        if (button) {
          button.pressed = false;
          button.touchId = null;
          EventBus.emit(EVENTS.TOUCH_ACTION, { action: button.action, phase: 'end' });
        }
      }

      this.activeTouches.delete(touch.identifier);
    }
  }

  // -------------------------------------------------------------------------
  // HIT DETECTION HELPERS
  // -------------------------------------------------------------------------

  /**
   * Convert touch coordinates to game coordinates
   */
  private getTouchPosition(touch: Touch): { x: number; y: number } {
    const canvas = document.getElementById('chaos-trial-canvas') as HTMLCanvasElement | null;
    if (!canvas) return { x: touch.clientX, y: touch.clientY };

    const rect = canvas.getBoundingClientRect();
    const scaleX = this.screenWidth / rect.width;
    const scaleY = this.screenHeight / rect.height;

    return {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY,
    };
  }

  /**
   * Determine which D-pad direction was touched
   */
  private getDPadDirection(x: number, y: number): keyof DPadState | null {
    const dx = x - this.dPadCenterX;
    const dy = y - this.dPadCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Check if within D-pad area
    if (distance > this.dPadRadius || distance < 10) return null;

    // Determine direction based on angle
    const angle = Math.atan2(dy, dx);
    const degAngle = (angle * 180 / Math.PI + 360) % 360;

    if (degAngle >= 315 || degAngle < 45) return 'right';
    if (degAngle >= 45 && degAngle < 135) return 'down';
    if (degAngle >= 135 && degAngle < 225) return 'left';
    if (degAngle >= 225 && degAngle < 315) return 'up';

    return null;
  }

  /**
   * Determine which action button was touched
   */
  private getTouchedButton(x: number, y: number): TouchButton | null {
    for (const btn of this.actionButtons) {
      const bx = btn.x * this.screenWidth;
      const by = btn.y * this.screenHeight;
      const br = btn.radius * Math.min(this.screenWidth, this.screenHeight);

      const dx = x - bx;
      const dy = y - by;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance <= br) {
        return btn;
      }
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // STATE MANAGEMENT
  // -------------------------------------------------------------------------

  /**
   * Set a D-pad direction's pressed state
   */
  private setDPadDirection(direction: keyof DPadState, pressed: boolean): void {
    this.dPadState[direction] = pressed;
  }

  /**
   * Get current D-pad state
   */
  public getDPadState(): DPadState {
    return { ...this.dPadState };
  }

  /**
   * Check if a specific direction is pressed
   */
  public isDPadPressed(direction: keyof DPadState): boolean {
    return this.dPadState[direction];
  }

  /**
   * Check if any D-pad direction is pressed
   */
  public isAnyDPadPressed(): boolean {
    return this.dPadState.left || this.dPadState.right || 
           this.dPadState.up || this.dPadState.down;
  }

  /**
   * Check if left or right is pressed (for horizontal movement)
   */
  public getHorizontalInput(): number {
    if (this.dPadState.left && !this.dPadState.right) return -1;
    if (this.dPadState.right && !this.dPadState.left) return 1;
    return 0;
  }

  /**
   * Check if up is pressed (for jumping)
   */
  public getJumpInput(): boolean {
    return this.dPadState.up;
  }

  /**
   * Check if an action button is pressed
   */
  public isActionButtonPressed(action: string): boolean {
    const btn = this.actionButtons.find(b => b.action === action);
    return btn?.pressed ?? false;
  }

  // -------------------------------------------------------------------------
  // CONFIGURATION
  // -------------------------------------------------------------------------

  /**
   * Update configuration
   */
  public setConfig(config: Partial<TouchControlsConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  public getConfig(): TouchControlsConfig {
    return { ...this.config };
  }

  /**
   * Enable/disable the controls
   */
  public setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
  }

  // -------------------------------------------------------------------------
  // HAPTIC FEEDBACK
  // -------------------------------------------------------------------------

  /**
   * Trigger haptic feedback if supported
   */
  private triggerHaptic(): void {
    if (!this.config.hapticFeedback) return;

    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(10);
      }
    } catch (e) {
      // Vibration not supported, ignore
    }
  }

  // -------------------------------------------------------------------------
  // CLEANUP
  // -------------------------------------------------------------------------

  /**
   * Clean up resources
   */
  public destroy(): void {
    this.activeTouches.clear();
    this.dPadState = { left: false, right: false, up: false, down: false };
    
    for (const btn of this.actionButtons) {
      btn.pressed = false;
      btn.touchId = null;
    }

    this.initialized = false;
    console.log('[TouchControls] Destroyed');
  }
}

// ============================================================================
// ADDITIONAL EVENTS
// ============================================================================

declare module '../utils/Constants' {
  interface EventsType {
    TOUCH_ACTION: 'TOUCH_ACTION';
    TOUCH_JUMP: 'TOUCH_JUMP';
    TOUCH_ATTACK: 'TOUCH_ATTACK';
    TOUCH_DASH: 'TOUCH_DASH';
    TOUCH_PAUSE: 'TOUCH_PAUSE';
  }
}
(EVENTS as any).TOUCH_ACTION = 'TOUCH_ACTION';
(EVENTS as any).TOUCH_JUMP = 'TOUCH_JUMP';
(EVENTS as any).TOUCH_ATTACK = 'TOUCH_ATTACK';
(EVENTS as any).TOUCH_DASH = 'TOUCH_DASH';
(EVENTS as any).TOUCH_PAUSE = 'TOUCH_PAUSE';

export default TouchControls;
