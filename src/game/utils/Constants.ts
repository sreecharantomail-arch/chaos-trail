/**
 * Constants.ts - Game-wide constants and enumerations
 * 
 * Central location for all magic numbers, enum values, and constants.
 * No magic numbers should exist outside this file.
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

// ============================================================================
// GAME METADATA
// ============================================================================

export const GAME_METADATA = {
  TITLE: 'Chaos Trial',
  VERSION: '1.0.0',
  AUTHOR: 'Chaos Studio',
  DESCRIPTION: 'A challenging platformer with traps, enemies, and chaos',
  SAVE_VERSION: '1.0.0',
} as const;

// ============================================================================
// CANVAS & RENDERING CONSTANTS
// ============================================================================

export const CANVAS = {
  BASE_WIDTH: 960,
  BASE_HEIGHT: 540,
  MAX_WIDTH: 1920,
  MAX_HEIGHT: 1080,
  MIN_WIDTH: 320,
  MIN_HEIGHT: 240,
  BACKGROUND_COLOR: '#1a1a2e',
  GRID_COLOR: 'rgba(255, 255, 255, 0.05)',
} as const;

// ============================================================================
// PHYSICS CONSTANTS
// ============================================================================

export const PHYSICS = {
  GRAVITY: 980,
  MAX_FALL_SPEED: 800,
  FRICTION: 0.85,
  AIR_FRICTION: 0.98,
  GROUND_FRICTION: 0.9,
  BOUNCE_FACTOR: 0.3,
  MIN_VELOCITY: 0.1,
} as const;

// ============================================================================
// PLAYER CONSTANTS
// ============================================================================

export const PLAYER = {
  WIDTH: 32,
  HEIGHT: 48,
  SPEED: 200,
  JUMP_FORCE: -420,
  DOUBLE_JUMP_FORCE: -380,
  MAX_JUMPS: 2,
  HEALTH: 100,
  MAX_HEALTH: 100,
  INVINCIBILITY_DURATION: 1500,
  COYOTE_TIME: 100,
  JUMP_BUFFER_TIME: 150,
  DASH_SPEED: 400,
  DASH_DURATION: 150,
  DASH_COOLDOWN: 500,
  ATTACK_DURATION: 200,
  ATTACK_COOLDOWN: 300,
  ATTACK_RANGE: 50,
  ATTACK_DAMAGE: 25,
} as const;

// ============================================================================
// ENEMY CONSTANTS
// ============================================================================

export const ENEMY = {
  DETECTION_RANGE: 200,
  ATTACK_RANGE: 40,
  PATROL_SPEED: 60,
  CHASE_SPEED: 120,
  KNOCKBACK_FORCE: 300,
  KNOCKBACK_DURATION: 200,
  STUN_DURATION: 500,
} as const;

// ============================================================================
// TRAP CONSTANTS
// ============================================================================

export const TRAP = {
  SPIKE_DAMAGE: 30,
  FIRE_DAMAGE: 15,
  LASER_DAMAGE: 40,
  ARROW_DAMAGE: 25,
  TRIGGER_RESET_TIME: 2000,
  DAMAGE_COOLDOWN: 1000,
} as const;

// ============================================================================
// ITEM CONSTANTS
// ============================================================================

export const ITEM = {
  COIN_VALUE: 10,
  HEAL_AMOUNT: 25,
  MAGNET_RANGE: 80,
  MAGNET_SPEED: 400,
  DESPAWN_TIME: 15000,
} as const;

// ============================================================================
// CAMERA CONSTANTS
// ============================================================================

export const CAMERA = {
  SMOOTHING: 0.08,
  LOOK_AHEAD_DISTANCE: 100,
  DEADZONE_X: 50,
  DEADZONE_Y: 30,
  ZOOM_MIN: 0.5,
  ZOOM_MAX: 2.0,
  SHAKE_INTENSITY: 10,
  SHAKE_DECAY: 0.9,
} as const;

// ============================================================================
// PARTICLE CONSTANTS
// ============================================================================

export const PARTICLE = {
  MAX_PARTICLES: 500,
  DEFAULT_LIFETIME: 1.0,
  DEFAULT_FADE_SPEED: 2.0,
  GRAVITY: 400,
} as const;

// ============================================================================
// LAYER CONSTANTS (for rendering order)
// ============================================================================

export const LAYERS = {
  BACKGROUND: 0,
  FAR_BACKGROUND: 1,
  TILEMAP_BACK: 2,
  ITEMS: 3,
  ENTITIES: 4,
  PLAYER: 5,
  ENEMIES: 6,
  TRAPS: 7,
  FOREGROUND: 8,
  EFFECTS: 9,
  UI: 10,
} as const;

// ============================================================================
// COLLISION LAYERS
// ============================================================================

export const COLLISION = {
  NONE: 0,
  WALL: 1 << 0,
  PLAYER: 1 << 1,
  ENEMY: 1 << 2,
  TRAP: 1 << 3,
  ITEM: 1 << 4,
  PROJECTILE: 1 << 5,
  SENSOR: 1 << 6,
  ALL: 0xFFFFFFFF,
} as const;

// ============================================================================
// GAME STATES ENUM
// ============================================================================

export enum GameState {
  BOOT = 'BOOT',
  LOADING = 'LOADING',
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
  CREDITS = 'CREDITS',
  TRANSITION = 'TRANSITION',
}

// ============================================================================
// ENTITY STATES
// ============================================================================

export enum EntityState {
  IDLE = 'IDLE',
  WALKING = 'WALKING',
  RUNNING = 'RUNNING',
  JUMPING = 'JUMPING',
  FALLING = 'FALLING',
  ATTACKING = 'ATTACKING',
  HURT = 'HURT',
  DYING = 'DYING',
  DEAD = 'DEAD',
}

// ============================================================================
// DIRECTION ENUM
// ============================================================================

export enum Direction {
  LEFT = -1,
  RIGHT = 1,
  UP = -2,
  DOWN = 2,
  NONE = 0,
}

// ============================================================================
// EVENT TYPES (Global Event Bus Events)
// ============================================================================

export const EVENTS = {
  // Game lifecycle
  GAME_START: 'GAME_START',
  GAME_PAUSE: 'GAME_PAUSE',
  GAME_RESUME: 'GAME_RESUME',
  GAME_OVER: 'GAME_OVER',
  GAME_RESTART: 'GAME_RESTART',
  GAME_VICTORY: 'GAME_VICTORY',
  
  // Player events
  PLAYER_SPAWN: 'PLAYER_SPAWN',
  PLAYER_DIED: 'PLAYER_DIED',
  PLAYER_RESPAWN: 'PLAYER_RESPAWN',
  PLAYER_JUMP: 'PLAYER_JUMP',
  PLAYER_ATTACK: 'PLAYER_ATTACK',
  PLAYER_HURT: 'PLAYER_HURT',
  PLAYER_HEAL: 'PLAYER_HEAL',
  PLAYER_DASH: 'PLAYER_DASH',
  PLAYER_LAND: 'PLAYER_LAND',
  
  // Level events
  LEVEL_LOAD: 'LEVEL_LOAD',
  LEVEL_LOADED: 'LEVEL_LOADED',
  LEVEL_START: 'LEVEL_START',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  LEVEL_FAILED: 'LEVEL_FAILED',
  CHECKPOINT_REACHED: 'CHECKPOINT_REACHED',
  
  // Combat events
  ENEMY_KILLED: 'ENEMY_KILLED',
  ENEMY_SPAWNED: 'ENEMY_SPAWNED',
  BOSS_DEFEATED: 'BOSS_DEFEATED',
  BOSS_PHASE_CHANGE: 'BOSS_PHASE_CHANGE',
  
  // Item/Collectible events
  ITEM_COLLECTED: 'ITEM_COLLECTED',
  COIN_COLLECTED: 'COIN_COLLECTED',
  KEY_COLLECTED: 'KEY_COLLECTED',
  POWERUP_COLLECTED: 'POWERUP_COLLECTED',
  
  // Trap events
  TRAP_TRIGGERED: 'TRAP_TRIGGERED',
  TRAP_RESET: 'TRAP_RESET',
  TRAP_ACTIVATED: 'TRAP_ACTIVATED',
  
  // UI events
  UI_OPEN: 'UI_OPEN',
  UI_CLOSE: 'UI_CLOSE',
  SETTINGS_CHANGED: 'SETTINGS_CHANGED',
  
  // Audio events
  SOUND_PLAY: 'SOUND_PLAY',
  MUSIC_PLAY: 'MUSIC_PLAY',
  MUSIC_STOP: 'MUSIC_STOP',
  VOLUME_CHANGED: 'VOLUME_CHANGED',
  
  // Save events
  SAVE_GAME: 'SAVE_GAME',
  LOAD_GAME: 'LOAD_GAME',
  SAVE_COMPLETE: 'SAVE_COMPLETE',
  SAVE_ERROR: 'SAVE_ERROR',
  
  // Achievement events
  ACHIEVEMENT_UNLOCKED: 'ACHIEVEMENT_UNLOCKED',
  STAT_UPDATED: 'STAT_UPDATED',
  
  // Effect events
  SCREEN_SHAKE: 'SCREEN_SHAKE',
  SLOW_MOTION: 'SLOW_MOTION',
  FLASH_EFFECT: 'FLASH_EFFECT',
  PARTICLE_SPAWN: 'PARTICLE_SPAWN',
  
  // Camera events
  CAMERA_SHAKE: 'CAMERA_SHAKE',
  CAMERA_ZOOM: 'CAMERA_ZOOM',
  CAMERA_FOLLOW: 'CAMERA_FOLLOW',
} as const;

// ============================================================================
// INPUT KEY CODES
// ============================================================================

export const INPUT = {
  // Keyboard keys
  KEYBOARD: {
    LEFT: ['ArrowLeft', 'KeyA', 'a'],
    RIGHT: ['ArrowRight', 'KeyD', 'd'],
    UP: ['ArrowUp', 'KeyW', 'w', 'Space'],
    DOWN: ['ArrowDown', 'KeyS', 's'],
    JUMP: ['Space', 'KeyW', 'w', 'ArrowUp'],
    ATTACK: ['KeyX', 'x', 'KeyJ', 'j'],
    DASH: ['ShiftLeft', 'ShiftRight', 'KeyK', 'k'],
    PAUSE: ['Escape', 'KeyP', 'p'],
    INTERACT: ['KeyE', 'e', 'Enter'],
  },
  
  // Gamepad buttons
  GAMEPAD: {
    A: 0,      // Jump / Confirm
    B: 1,      // Attack / Cancel
    X: 2,      // Dash
    Y: 3,      // Special
    LB: 4,     // Previous
    RB: 5,     // Next
    LT: 6,     // Trigger
    RT: 7,     // Trigger
    START: 9,  // Pause
    SELECT: 8, // Menu
  },
  
  // Input states
  STATE: {
    PRESSED: 'PRESSED',
    HELD: 'HELD',
    RELEASED: 'RELEASED',
  },
} as const;

// ============================================================================
// DIFFICULTY SETTINGS
// ============================================================================

export const DIFFICULTY = {
  EASY: {
    name: 'Easy',
    enemyDamageMultiplier: 0.7,
    playerDamageMultiplier: 0.7,
    trapDamageMultiplier: 0.5,
    enemySpeedMultiplier: 0.8,
    extraLives: 5,
  },
  NORMAL: {
    name: 'Normal',
    enemyDamageMultiplier: 1.0,
    playerDamageMultiplier: 1.0,
    trapDamageMultiplier: 1.0,
    enemySpeedMultiplier: 1.0,
    extraLives: 3,
  },
  HARD: {
    name: 'Hard',
    enemyDamageMultiplier: 1.3,
    playerDamageMultiplier: 1.2,
    trapDamageMultiplier: 1.5,
    enemySpeedMultiplier: 1.2,
    extraLives: 1,
  },
  CHAOS: {
    name: 'Chaos',
    enemyDamageMultiplier: 1.5,
    playerDamageMultiplier: 1.5,
    trapDamageMultiplier: 2.0,
    enemySpeedMultiplier: 1.4,
    extraLives: 0,
  },
} as const;

// ============================================================================
// ANIMATION CONSTANTS
// ============================================================================

export const ANIMATION = {
  FRAME_RATE: 12,
  SPRITE_SCALE: 1,
  FLIP_X: -1,
  FLIP_Y: -1,
} as const;
