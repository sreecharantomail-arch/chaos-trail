/**
 * InputManager.ts - Input Handling System (Responsive Edition)
 * 
 * Manages all user input from keyboard, mouse, touch, and gamepad.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Keyboard, Mouse, Touch, Gamepad support
 * - Input buffering for responsive controls
 * - Configurable key bindings
 * - Action system (abstracts raw input)
 * - Context-sensitive input
 * - Virtual touch control integration
 * - Gesture recognition (swipe, tap)
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import { DEFAULT_CONTROLS_CONFIG } from '../config/controlsConfig';
import EventBus from '../core/EventBus';
import { EVENTS } from '../utils/Constants';
import { TouchControls } from '../systems/TouchControls';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type InputDevice = 'keyboard' | 'mouse' | 'touch' | 'gamepad';

export interface InputState {
  pressed: boolean;
  held: boolean;
  released: boolean;
  duration: number; // How long held in ms
}

export interface MousePosition {
  x: number;
  y: number;
  worldX: number;
  worldY: number;
}

export interface MouseState extends InputState {
  position: MousePosition;
  scrollDelta: number;
  button: number;
}

export interface GamepadState {
  connected: boolean;
  buttons: Map<number, InputState>;
  axes: Map<number, number>;
  deadzone: number;
}

export interface BufferedInput {
  action: string;
  timestamp: number;
  consumed: boolean;
}

export interface ActionBinding {
  name: string;
  keys: string[];
  gamepadButton?: number;
  mouseButton?: number;
}

export interface GestureState {
  type: 'tap' | 'swipe' | 'longpress' | null;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startTime: number;
  direction: 'left' | 'right' | 'up' | 'down' | null;
}

// ============================================================================
// INPUT MANAGER CLASS
// ============================================================================

/**
 * Centralized input management system.
 * Supports all input types and integrates with virtual touch controls.
 */
export class InputManager {
  private static instance: InputManager | null = null;

  // Current input states
  private keyboardStates: Map<string, InputState> = new Map();
  private mouseStates: Map<number, MouseState> = new Map();
  private gamepadState: GamepadState;

  // Previous frame states (for edge detection)
  private prevKeyboardStates: Map<string, InputState> = new Map();
  private prevMouseStates: Map<number, MouseState> = new Map();

  // Action bindings
  private actions: Map<string, ActionBinding> = new Map();
  private actionStates: Map<string, InputState> = new Map();

  // Input buffer
  private inputBuffer: BufferedInput[] = [];
  private bufferDuration: number;

  // Mouse position
  private mousePosition: MousePosition = { x: 0, y: 0, worldX: 0, worldY: 0 };

  // Touch controls integration
  private touchControls: TouchControls | null = null;

  // Gesture tracking
  private gestureState: GestureState = {
    type: null,
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    startTime: 0,
    direction: null,
  };
  private longPressTimer: number | null = null;
  private tapTimeout: number | null = null;
  private lastTapTime: number = 0;
  private tapCount: number = 0;

  // State
  private enabled: boolean = true;
  private context: string = 'default';
  private gamepadIndex: number | null = null;
  
  // Device detection
  private isTouchDevice: boolean = false;
  private isMobile: boolean = false;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR & SINGLETON
  // -------------------------------------------------------------------------

  private constructor() {
    this.bufferDuration = DEFAULT_CONTROLS_CONFIG.inputBufferTime;
    
    this.gamepadState = {
      connected: false,
      buttons: new Map(),
      axes: new Map(),
      deadzone: DEFAULT_CONTROLS_CONFIG.joystickDeadzone,
    };

    // Detect touch device
    if (typeof window !== 'undefined') {
      this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      this.isMobile = window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    }

    // Bind event handlers
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
    this.handleGamepadConnected = this.handleGamepadConnected.bind(this);
    this.handleGamepadDisconnected = this.handleGamepadDisconnected.bind(this);
    
    // Touch handlers (bound for proper removal)
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): InputManager {
    if (!InputManager.instance) {
      InputManager.instance = new InputManager();
    }
    return InputManager.instance;
  }

  // -------------------------------------------------------------------------
  // INITIALIZATION
  // -------------------------------------------------------------------------

  /**
   * Initialize input listeners on a DOM element
   */
  public initialize(element: HTMLElement | Window): void {
    // Keyboard events (always on window for global capture)
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    // Mouse events
    if (element instanceof HTMLElement) {
      element.addEventListener('mousedown', this.handleMouseDown);
      element.addEventListener('mouseup', this.handleMouseUp);
      element.addEventListener('mousemove', this.handleMouseMove);
      element.addEventListener('wheel', this.handleWheel);

      // Touch events for gestures
      if (this.isTouchDevice) {
        element.addEventListener('touchstart', this.handleTouchStart, { passive: false });
        element.addEventListener('touchmove', this.handleTouchMove, { passive: true });
        element.addEventListener('touchend', this.handleTouchEnd, { passive: false });
      }
    }

    // Gamepad events
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);

    console.log(`[InputManager] Initialized (Touch: ${this.isTouchDevice}, Mobile: ${this.isMobile})`);
  }

  /**
   * Register default action bindings from config
   */
  public registerDefaultActions(): void {
    const config = DEFAULT_CONTROLS_CONFIG;

    this.addAction('moveLeft', config.moveLeft.keys, undefined, undefined);
    this.addAction('moveRight', config.moveRight.keys, undefined, undefined);
    this.addAction('jump', config.jump.keys, config.jump.gamepadButton, undefined);
    this.addAction('attack', config.attack.keys, config.attack.gamepadButton, undefined);
    this.addAction('dash', config.dash.keys, config.dash.gamepadButton, undefined);
    this.addAction('pause', config.pause.keys, config.pause.gamepadButton, undefined);
    this.addAction('interact', config.interact.keys, config.interact.gamepadButton, undefined);

    console.log('[InputManager] Default actions registered');
  }

  /**
   * Set up touch controls integration
   */
  public setTouchControls(controls: TouchControls): void {
    this.touchControls = controls;
    console.log('[InputManager] Touch controls linked');
  }

  // -------------------------------------------------------------------------
  // ACTION BINDINGS
  // -------------------------------------------------------------------------

  /**
   * Add an action binding
   */
  public addAction(
    name: string,
    keys: string[],
    gamepadButton?: number,
    mouseButton?: number
  ): void {
    this.actions.set(name, { name, keys, gamepadButton, mouseButton });
    this.actionStates.set(name, {
      pressed: false,
      held: false,
      released: false,
      duration: 0,
    });
  }

  /**
   * Remove an action binding
   */
  public removeAction(name: string): void {
    this.actions.delete(name);
    this.actionStates.delete(name);
  }

  /**
   * Get state of an action (includes touch input)
   */
  public getAction(actionName: string): InputState {
    const state = this.actionStates.get(actionName);
    if (!state) return { pressed: false, held: false, released: false, duration: 0 };

    // If we have touch controls, merge their state
    if (this.touchControls && this.isTouchDevice) {
      const dPadState = this.touchControls.getDPadState();
      
      // Check D-pad for movement
      if (actionName === 'moveLeft' && dPadState.left) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
      if (actionName === 'moveRight' && dPadState.right) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
      if (actionName === 'jump' && (dPadState.up || this.touchControls.isActionButtonPressed('jump'))) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
      if (actionName === 'attack' && this.touchControls.isActionButtonPressed('attack')) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
      if (actionName === 'dash' && this.touchControls.isActionButtonPressed('dash')) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
      if (actionName === 'pause' && this.touchControls.isActionButtonPressed('pause')) {
        return { ...state, held: true, pressed: state.pressed || !state.held };
      }
    }

    return state;
  }

  /**
   * Check if action was just pressed this frame
   */
  public isActionPressed(actionName: string): boolean {
    return this.getAction(actionName).pressed;
  }

  /**
   * Check if action is being held
   */
  public isActionHeld(actionName: string): boolean {
    return this.getAction(actionName).held;
  }

  /**
   * Check if action was just released this frame
   */
  public isActionReleased(actionName: string): boolean {
    return this.getAction(actionName).released;
  }

  // -------------------------------------------------------------------------
  // KEYBOARD INPUT
  // -------------------------------------------------------------------------

  /**
   * Check if key was just pressed
   */
  public isKeyPressed(key: string): boolean {
    const state = this.keyboardStates.get(key);
    return state?.pressed ?? false;
  }

  /**
   * Check if key is being held
   */
  public isKeyHeld(key: string): boolean {
    const state = this.keyboardStates.get(key);
    return state?.held ?? false;
  }

  /**
   * Check if key was just released
   */
  public isKeyReleased(key: string): boolean {
    const state = this.keyboardStates.get(key);
    return state?.released ?? false;
  }

  /**
   * Get any key that was just pressed (for menu navigation)
   */
  public getAnyKeyPressed(): string | null {
    for (const [key, state] of this.keyboardStates) {
      if (state.pressed) return key;
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // MOUSE INPUT
  // -------------------------------------------------------------------------

  /**
   * Get current mouse position
   */
  public getMousePosition(): MousePosition {
    return { ...this.mousePosition };
  }

  /**
   * Check if mouse button was just pressed
   */
  public isMouseButtonPressed(button: number = 0): boolean {
    const state = this.mouseStates.get(button);
    return state?.pressed ?? false;
  }

  /**
   * Check if mouse button is held
   */
  public isMouseButtonHeld(button: number = 0): boolean {
    const state = this.mouseStates.get(button);
    return state?.held ?? false;
  }

  /**
   * Update world coordinates for mouse (call after camera update)
   */
  public updateWorldMouse(cameraX: number, cameraY: number, zoom: number = 1): void {
    this.mousePosition.worldX = (this.mousePosition.x / zoom) + cameraX;
    this.mousePosition.worldY = (this.mousePosition.y / zoom) + cameraY;
  }

  // -------------------------------------------------------------------------
  // GAMEPAD INPUT
  // -------------------------------------------------------------------------

  /**
   * Check if gamepad is connected
   */
  public isGamepadConnected(): boolean {
    return this.gamepadState.connected;
  }

  /**
   * Get gamepad button state
   */
  public getGamepadButton(button: number): InputState {
    const state = this.gamepadState.buttons.get(button);
    return state || { pressed: false, held: false, released: false, duration: 0 };
  }

  /**
   * Get gamepad axis value (-1 to 1)
   */
  public getGamepadAxis(axis: number): number {
    const value = this.gamepadState.axes.get(axis) || 0;
    // Apply deadzone
    return Math.abs(value) < this.gamepadState.deadzone ? 0 : value;
  }

  /**
   * Get left stick values
   */
  public getLeftStick(): { x: number; y: number } {
    return {
      x: this.getGamepadAxis(0),
      y: this.getGamepadAxis(1),
    };
  }

  /**
   * Get right stick values
   */
  public getRightStick(): { x: number; y: number } {
    return {
      x: this.getGamepadAxis(2),
      y: this.getGamepadAxis(3),
    };
  }

  // -------------------------------------------------------------------------
  // TOUCH & GESTURE INPUT
  // -------------------------------------------------------------------------

  /**
   * Check if device supports touch
   */
  public isTouchDeviceCheck(): boolean {
    return this.isTouchDevice;
  }

  /**
   * Check if running on mobile
   */
  public isMobileCheck(): boolean {
    return this.isMobile;
  }

  /**
   * Get current gesture state
   */
  public getGestureState(): GestureState {
    return { ...this.gestureState };
  }

  /**
   * Check if there was a tap gesture
   */
  public wasTap(): boolean {
    return this.gestureState.type === 'tap';
  }

  /**
   * Check if there was a swipe gesture
   */
  public wasSwipe(): boolean {
    return this.gestureState.type === 'swipe';
  }

  /**
   * Get swipe direction
   */
  public getSwipeDirection(): 'left' | 'right' | 'up' | 'down' | null {
    return this.gestureState.direction;
  }

  // -------------------------------------------------------------------------
  // INPUT BUFFER
  // -------------------------------------------------------------------------

  /**
   * Add input to buffer
   */
  public bufferInput(action: string): void {
    this.inputBuffer.push({
      action,
      timestamp: Date.now(),
      consumed: false,
    });
  }

  /**
   * Check and consume buffered input
   */
  public consumeBufferedInput(action: string): boolean {
    const now = Date.now();
    const buffered = this.inputBuffer.find(
      (b) => b.action === action && !b.consumed && (now - b.timestamp) < this.bufferDuration
    );

    if (buffered) {
      buffered.consumed = true;
      return true;
    }

    return false;
  }

  /**
   * Clear input buffer
   */
  public clearBuffer(): void {
    this.inputBuffer = [];
  }

  // -------------------------------------------------------------------------
  // UPDATE METHOD
  // -------------------------------------------------------------------------

  /**
   * Update input states (call once per frame)
   */
  public update(deltaTime: number): void {
    if (!this.enabled) return;

    // Store previous states
    this.prevKeyboardStates = new Map(this.keyboardStates);
    this.prevMouseStates = new Map(this.mouseStates);

    // Update keyboard durations and reset edge states
    for (const [key, state] of this.keyboardStates) {
      if (state.held) {
        state.duration += deltaTime * 1000;
      }
      state.pressed = false;
      state.released = false;
    }

    // Update mouse durations and reset edge states
    for (const [, state] of this.mouseStates) {
      if (state.held) {
        state.duration += deltaTime * 1000;
      }
      state.pressed = false;
      state.released = false;
      state.scrollDelta = 0;
    }

    // Poll gamepad state
    this.pollGamepad();

    // Update action states (includes touch input merging)
    this.updateActionStates();

    // Clean up old buffered inputs
    const now = Date.now();
    this.inputBuffer = this.inputBuffer.filter(
      (b) => !b.consumed && (now - b.timestamp) < this.bufferDuration
    );

    // Reset gesture state each frame (it's consumed once)
    if (this.gestureState.type) {
      this.gestureState = {
        type: null,
        startX: 0,
        startY: 0,
        endX: 0,
        endY: 0,
        startTime: 0,
        direction: null,
      };
    }
  }

  /**
   * Update action states based on bound inputs
   */
  private updateActionStates(): void {
    for (const [actionName, binding] of this.actions) {
      let pressed = false;
      let held = false;
      let released = false;

      // Check keyboard keys
      for (const key of binding.keys) {
        if (this.isKeyHeld(key)) held = true;
        if (this.isKeyPressed(key)) pressed = true;
        if (this.isKeyReleased(key)) released = true;
      }

      // Check gamepad button
      if (binding.gamepadButton !== undefined) {
        const btnState = this.getGamepadButton(binding.gamepadButton);
        if (btnState.held) held = true;
        if (btnState.pressed) pressed = true;
        if (btnState.released) released = true;
      }

      // Check mouse button
      if (binding.mouseButton !== undefined) {
        const mouseState = this.mouseStates.get(binding.mouseButton);
        if (mouseState?.held) held = true;
        if (mouseState?.pressed) pressed = true;
        if (mouseState?.released) released = true;
      }

      // Merge with touch controls if available
      if (this.touchControls && this.isTouchDevice) {
        const dPadState = this.touchControls.getDPadState();
        
        if (actionName === 'moveLeft' && dPadState.left) { held = true; pressed = !this.wasActionHeldLastFrame(actionName); }
        if (actionName === 'moveRight' && dPadState.right) { held = true; pressed = !this.wasActionHeldLastFrame(actionName); }
        if (actionName === 'jump' && (dPadState.up || this.touchControls.isActionButtonPressed('jump'))) { 
          held = true; pressed = !this.wasActionHeldLastFrame(actionName); 
        }
        if (actionName === 'attack' && this.touchControls.isActionButtonPressed('attack')) { 
          held = true; pressed = !this.wasActionHeldLastFrame(actionName); 
        }
        if (actionName === 'dash' && this.touchControls.isActionButtonPressed('dash')) { 
          held = true; pressed = !this.wasActionHeldLastFrame(actionName); 
        }
      }

      // Update action state
      const prevState = this.actionStates.get(actionName);
      this.actionStates.set(actionName, {
        pressed,
        held,
        released,
        duration: held ? (prevState?.duration || 0) + 16.67 : 0,
      });

      // Buffer press inputs
      if (pressed) {
        this.bufferInput(actionName);
      }
    }
  }

  /**
   * Check if an action was held last frame (for edge detection with touch)
   */
  private wasActionHeldLastFrame(actionName: string): boolean {
    const prevState = this.actionStates.get(actionName);
    return prevState?.held ?? false;
  }

  // -------------------------------------------------------------------------
  // GAMEPAD POLLING
  // -------------------------------------------------------------------------

  private pollGamepad(): void {
    if (typeof navigator === 'undefined') return;
    
    const gamepads = navigator.getGamepads();

    // Find connected gamepad
    if (this.gamepadIndex === null || !gamepads[this.gamepadIndex]) {
      for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i]) {
          this.gamepadIndex = i;
          break;
        }
      }
    }

    const gamepad = this.gamepadIndex !== null ? gamepads[this.gamepadIndex] : null;

    if (!gamepad) {
      this.gamepadState.connected = false;
      return;
    }

    this.gamepadState.connected = true;

    // Store previous button states for edge detection
    const prevButtons = new Map(this.gamepadState.buttons);

    // Update buttons
    for (let i = 0; i < gamepad.buttons.length; i++) {
      const button = gamepad.buttons[i];
      const prevBtn = prevButtons.get(i);
      const wasHeld = prevBtn?.held || false;

      this.gamepadState.buttons.set(i, {
        pressed: button.pressed && !wasHeld,
        held: button.pressed,
        released: !button.pressed && wasHeld,
        duration: button.pressed ? (prevBtn?.duration || 0) + 16.67 : 0,
      });
    }

    // Update axes
    for (let i = 0; i < gamepad.axes.length; i++) {
      this.gamepadState.axes.set(i, gamepad.axes[i]);
    }
  }

  // -------------------------------------------------------------------------
  // EVENT HANDLERS
  // -------------------------------------------------------------------------

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.enabled) return;

    const code = event.code;
    const existing = this.keyboardStates.get(code);

    if (!existing?.held) {
      this.keyboardStates.set(code, {
        pressed: true,
        held: true,
        released: false,
        duration: 0,
      });
    }

    EventBus.emit(EVENTS.KEY_DOWN, { code: event.code, key: event.key });
  }

  private handleKeyUp(event: KeyboardEvent): void {
    if (!this.enabled) return;

    const code = event.code;
    const existing = this.keyboardStates.get(code);

    this.keyboardStates.set(code, {
      pressed: false,
      held: false,
      released: true,
      duration: 0,
    });

    EventBus.emit(EVENTS.KEY_UP, { code: event.code, key: event.key });
  }

  private handleMouseDown(event: MouseEvent): void {
    if (!this.enabled) return;

    const button = event.button;
    this.mousePosition.x = event.clientX;
    this.mousePosition.y = event.clientY;

    this.mouseStates.set(button, {
      pressed: true,
      held: true,
      released: false,
      duration: 0,
      position: { ...this.mousePosition },
      scrollDelta: 0,
      button,
    });

    EventBus.emit(EVENTS.MOUSE_DOWN, { button, x: event.clientX, y: event.clientY });
  }

  private handleMouseUp(event: MouseEvent): void {
    if (!this.enabled) return;

    const button = event.button;
    const existing = this.mouseStates.get(button);

    this.mouseStates.set(button, {
      pressed: false,
      held: false,
      released: true,
      duration: 0,
      position: existing?.position || { ...this.mousePosition, worldX: 0, worldY: 0 },
      scrollDelta: 0,
      button,
    });

    EventBus.emit(EVENTS.MOUSE_UP, { button, x: event.clientX, y: event.clientY });
  }

  private handleMouseMove(event: MouseEvent): void {
    this.mousePosition.x = event.clientX;
    this.mousePosition.y = event.clientY;

    EventBus.emit(EVENTS.MOUSE_MOVE, { x: event.clientX, y: event.clientY });
  }

  private handleWheel(event: WheelEvent): void {
    // Update scroll delta for any mouse button state
    for (const [, state] of this.mouseStates) {
      state.scrollDelta = event.deltaY;
    }
  }

  // -------------------------------------------------------------------------
  // TOUCH/GESTURE HANDLERS
  // -------------------------------------------------------------------------

  private handleTouchStart(event: TouchEvent): void {
    if (!this.enabled || !this.isTouchDevice) return;

    const touch = event.touches[0];
    if (!touch) return;

    // Start tracking potential gesture
    this.gestureState.startX = touch.clientX;
    this.gestureState.startY = touch.clientY;
    this.gestureState.startTime = Date.now();
    this.gestureState.type = null;

    // Set up long press detection
    this.longPressTimer = window.setTimeout(() => {
      this.gestureState.type = 'longpress';
      EventBus.emit(EVENTS.GESTURE_LONGPRESS, { 
        x: touch.clientX, 
        y: touch.clientY 
      });
    }, 500);

    // Double-tap detection
    const now = Date.now();
    if (now - this.lastTapTime < 300) {
      this.tapCount++;
      if (this.tapCount >= 2) {
        EventBus.emit(EVENTS.GESTURE_DOUBLETAP, {
          x: touch.clientX,
          y: touch.clientY,
        });
        this.tapCount = 0;
      }
    } else {
      this.tapCount = 1;
    }
    this.lastTapTime = now;
  }

  private handleTouchMove(event: TouchEvent): void {
    if (!this.enabled || !this.isTouchDevice) return;

    // Cancel long press if moved too far
    if (event.touches.length > 0) {
      const touch = event.touches[0];
      const dx = Math.abs(touch.clientX - this.gestureState.startX);
      const dy = Math.abs(touch.clientY - this.gestureState.startY);
      
      if (dx > 10 || dy > 10) {
        if (this.longPressTimer) {
          clearTimeout(this.longPressTimer);
          this.longPressTimer = null;
        }
      }
    }
  }

  private handleTouchEnd(event: TouchEvent): void {
    if (!this.enabled || !this.isTouchDevice) return;

    // Cancel long press timer
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    if (event.changedTouches.length > 0) {
      const touch = event.changedTouches[0];
      this.gestureState.endX = touch.clientX;
      this.gestureState.endY = touch.clientY;

      const dx = this.gestureState.endX - this.gestureState.startX;
      const dy = this.gestureState.endY - this.gestureState.startY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const duration = Date.now() - this.gestureState.startTime;

      // Determine gesture type
      if (distance < 10 && duration < 200) {
        // Tap
        this.gestureState.type = 'tap';
        EventBus.emit(EVENTS.GESTURE_TAP, {
          x: touch.clientX,
          y: touch.clientY,
        });
      } else if (distance > 30 && duration < 500) {
        // Swipe
        this.gestureState.type = 'swipe';
        
        if (Math.abs(dx) > Math.abs(dy)) {
          this.gestureState.direction = dx > 0 ? 'right' : 'left';
        } else {
          this.gestureState.direction = dy > 0 ? 'down' : 'up';
        }

        EventBus.emit(EVENTS.GESTURE_SWIPE, {
          direction: this.gestureState.direction,
          distance,
          velocity: distance / duration,
        });
      }
    }
  }

  private handleGamepadConnected(event: GamepadEvent): void {
    console.log(`[InputManager] Gamepad connected: ${event.gamepad.id}`);
    this.gamepadIndex = event.gamepad.index;
    this.gamepadState.connected = true;
    EventBus.emit(EVENTS.GAMEPAD_CONNECTED, { id: event.gamepad.id });
  }

  private handleGamepadDisconnected(event: GamepadEvent): void {
    console.log(`[InputManager] Gamepad disconnected: ${event.gamepad.id}`);
    if (this.gamepadIndex === event.gamepad.index) {
      this.gamepadIndex = null;
    }
    this.gamepadState.connected = false;
    EventBus.emit(EVENTS.GAMEPAD_DISCONNECTED, { id: event.gamepad.id });
  }

  // -------------------------------------------------------------------------
  // STATE MANAGEMENT
  // -------------------------------------------------------------------------

  /**
   * Enable or disable input processing
   */
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Set input context (for context-sensitive actions)
   */
  public setContext(context: string): void {
    this.context = context;
  }

  /**
   * Get current context
   */
  public getContext(): string {
    return this.context;
  }

  /**
   * Reset all input states
   */
  public reset(): void {
    this.keyboardStates.clear();
    this.mouseStates.clear();
    this.gamepadState.buttons.clear();
    this.gamepadState.axes.clear();
    this.actionStates.clear();
    this.inputBuffer = [];
    this.gestureState = {
      type: null,
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0,
      startTime: 0,
      direction: null,
    };

    for (const [name] of this.actions) {
      this.actionStates.set(name, {
        pressed: false,
        held: false,
        released: false,
        duration: 0,
      });
    }
  }

  /**
   * Clean up event listeners
   */
  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);

    // Remove touch listeners
    if (typeof document !== 'undefined') {
      const canvas = document.getElementById('chaos-trial-canvas');
      if (canvas) {
        canvas.removeEventListener('touchstart', this.handleTouchStart);
        canvas.removeEventListener('touchmove', this.handleTouchMove);
        canvas.removeEventListener('touchend', this.handleTouchEnd);
      }
    }

    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
    }

    this.reset();
    console.log('[InputManager] Destroyed');
  }
}

// ============================================================================
// ADDITIONAL EVENTS
// ============================================================================

declare module '../utils/Constants' {
  interface EventsType {
    KEY_DOWN: 'KEY_DOWN';
    KEY_UP: 'KEY_UP';
    MOUSE_DOWN: 'MOUSE_DOWN';
    MOUSE_UP: 'MOUSE_UP';
    MOUSE_MOVE: 'MOUSE_MOVE';
    GAMEPAD_CONNECTED: 'GAMEPAD_CONNECTED';
    GAMEPAD_DISCONNECTED: 'GAMEPAD_DISCONNECTED';
    GESTURE_TAP: 'GESTURE_TAP';
    GESTURE_SWIPE: 'GESTURE_SWIPE';
    GESTURE_LONGPRESS: 'GESTURE_LONGPRESS';
    GESTURE_DOUBLETAP: 'GESTURE_DOUBLETAP';
  }
}
(EVENTS as any).KEY_DOWN = 'KEY_DOWN';
(EVENTS as any).KEY_UP = 'KEY_UP';
(EVENTS as any).MOUSE_DOWN = 'MOUSE_DOWN';
(EVENTS as any).MOUSE_UP = 'MOUSE_UP';
(EVENTS as any).MOUSE_MOVE = 'MOUSE_MOVE';
(EVENTS as any).GAMEPAD_CONNECTED = 'GAMEPAD_CONNECTED';
(EVENTS as any).GAMEPAD_DISCONNECTED = 'GAMEPAD_DISCONNECTED';
(EVENTS as any).GESTURE_TAP = 'GESTURE_TAP';
(EVENTS as any).GESTURE_SWIPE = 'GESTURE_SWIPE';
(EVENTS as any).GESTURE_LONGPRESS = 'GESTURE_LONGPRESS';
(EVENTS as any).GESTURE_DOUBLETAP = 'GESTURE_DOUBLETAP';

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export default InputManager.getInstance();
