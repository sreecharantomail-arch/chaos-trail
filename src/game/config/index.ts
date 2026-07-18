/**
 * index.ts - Configuration Manager
 * 
 * Central access point for all game configurations.
 * Supports runtime modification and persistence.
 */

import { GameConfig, DEFAULT_GAME_CONFIG } from './gameConfig';
import { PhysicsConfig, DEFAULT_PHYSICS_CONFIG } from './physicsConfig';
import { ControlsConfig, DEFAULT_CONTROLS_CONFIG } from './controlsConfig';
import { DifficultyConfig, DEFAULT_DIFFICULTY_CONFIG } from './difficultyConfig';
import { AudioConfig, DEFAULT_AUDIO_CONFIG } from './audioConfig';
import { GraphicsConfig, DEFAULT_GRAPHICS_CONFIG } from './graphicsConfig';
import { UIConfig, DEFAULT_UI_CONFIG } from './uiConfig';

// Deep clone utility
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

class ConfigManagerClass {
  private configs: {
    game: GameConfig;
    physics: PhysicsConfig;
    controls: ControlsConfig;
    difficulty: DifficultyConfig;
    audio: AudioConfig;
    graphics: GraphicsConfig;
    ui: UIConfig;
  };

  constructor() {
    this.configs = {
      game: deepClone(DEFAULT_GAME_CONFIG),
      physics: deepClone(DEFAULT_PHYSICS_CONFIG),
      controls: deepClone(DEFAULT_CONTROLS_CONFIG),
      difficulty: deepClone(DEFAULT_DIFFICULTY_CONFIG),
      audio: deepClone(DEFAULT_AUDIO_CONFIG),
      graphics: deepClone(DEFAULT_GRAPHICS_CONFIG),
      ui: deepClone(DEFAULT_UI_CONFIG),
    };
  }

  // Getters
  get game(): GameConfig { return this.configs.game; }
  get physics(): PhysicsConfig { return this.configs.physics; }
  get controls(): ControlsConfig { return this.configs.controls; }
  get difficulty(): DifficultyConfig { return this.configs.difficulty; }
  get audio(): AudioConfig { return this.configs.audio; }
  get graphics(): GraphicsConfig { return this.configs.graphics; }
  get ui(): UIConfig { return this.configs.ui; }

  // Update methods
  updateGame(partial: Partial<GameConfig>): void {
    Object.assign(this.configs.game, partial);
  }

  updatePhysics(partial: Partial<PhysicsConfig>): void {
    Object.assign(this.configs.physics, partial);
  }

  updateControls(partial: Partial<ControlsConfig>): void {
    Object.assign(this.configs.controls, partial);
  }

  updateDifficulty(partial: Partial<DifficultyConfig>): void {
    Object.assign(this.configs.difficulty, partial);
  }

  updateAudio(partial: Partial<AudioConfig>): void {
    Object.assign(this.configs.audio, partial);
  }

  updateGraphics(partial: Partial<GraphicsConfig>): void {
    Object.assign(this.configs.graphics, partial);
  }

  updateUI(partial: Partial<UIConfig>): void {
    Object.assign(this.configs.ui, partial);
  }

  // Reset to defaults
  resetAll(): void {
    this.configs.game = deepClone(DEFAULT_GAME_CONFIG);
    this.configs.physics = deepClone(DEFAULT_PHYSICS_CONFIG);
    this.configs.controls = deepClone(DEFAULT_CONTROLS_CONFIG);
    this.configs.difficulty = deepClone(DEFAULT_DIFFICULTY_CONFIG);
    this.configs.audio = deepClone(DEFAULT_AUDIO_CONFIG);
    this.configs.graphics = deepClone(DEFAULT_GRAPHICS_CONFIG);
    this.configs.ui = deepClone(DEFAULT_UI_CONFIG);
  }

  // Export/Import for save system
  exportAll(): string {
    return JSON.stringify(this.configs, null, 2);
  }

  importAll(jsonString: string): void {
    try {
      const imported = JSON.parse(jsonString);
      if (imported.game) this.configs.game = imported.game;
      if (imported.physics) this.configs.physics = imported.physics;
      if (imported.controls) this.configs.controls = imported.controls;
      if (imported.difficulty) this.configs.difficulty = imported.difficulty;
      if (imported.audio) this.configs.audio = imported.audio;
      if (imported.graphics) this.configs.graphics = imported.graphics;
      if (imported.ui) this.configs.ui = imported.ui;
    } catch (error) {
      console.error('[ConfigManager] Failed to import config:', error);
    }
  }
}

// Singleton export
export const ConfigManager = new ConfigManagerClass();

// Re-export types
export type {
  GameConfig,
  PhysicsConfig,
  ControlsConfig,
  DifficultySettings,
  DifficultyConfig,
  AudioConfig,
  GraphicsConfig,
  UIConfig,
};

// Re-export defaults
export {
  DEFAULT_GAME_CONFIG,
  DEFAULT_PHYSICS_CONFIG,
  DEFAULT_CONTROLS_CONFIG,
  DEFAULT_DIFFICULTY_CONFIG,
  DEFAULT_AUDIO_CONFIG,
  DEFAULT_GRAPHICS_CONFIG,
  DEFAULT_UI_CONFIG,
};
