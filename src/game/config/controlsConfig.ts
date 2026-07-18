/**
 * controlsConfig.ts - Controls Configuration
 */

export interface KeyBinding {
  keys: string[];
  gamepadButton?: number;
}

export interface ControlsConfig {
  moveLeft: KeyBinding;
  moveRight: KeyBinding;
  jump: KeyBinding;
  attack: KeyBinding;
  dash: KeyBinding;
  pause: KeyBinding;
  interact: KeyBinding;
  
  // Sensitivity
  joystickDeadzone: number;
  inputBufferTime: number;
  
  // Enable/disable
  enableKeyboard: boolean;
  enableGamepad: boolean;
}

export const DEFAULT_CONTROLS_CONFIG: ControlsConfig = {
  moveLeft: { keys: ['ArrowLeft', 'KeyA', 'a'] },
  moveRight: { keys: ['ArrowRight', 'KeyD', 'd'] },
  jump: { keys: ['Space', 'KeyW', 'w', 'ArrowUp'], gamepadButton: 0 },
  attack: { keys: ['KeyX', 'x', 'KeyJ', 'j'], gamepadButton: 1 },
  dash: { keys: ['ShiftLeft', 'ShiftRight', 'KeyK', 'k'], gamepadButton: 2 },
  pause: { keys: ['Escape', 'KeyP', 'p'], gamepadButton: 9 },
  interact: { keys: ['KeyE', 'e', 'Enter'], gamepadButton: 3 },
  joystickDeadzone: 0.15,
  inputBufferTime: 150,
  enableKeyboard: true,
  enableGamepad: true,
};
