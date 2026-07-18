/**
 * gameConfig.ts - Main Game Configuration
 * 
 * Central configuration for all game settings.
 * All values are data-driven and can be modified without code changes.
 */

export interface GameConfig {
  // Display
  title: string;
  version: string;
  
  // Canvas
  canvasWidth: number;
  canvasHeight: number;
  targetFPS: number;
  
  // Debug
  showFPS: boolean;
  showHitboxes: boolean;
  showGrid: boolean;
  godMode: boolean;
  
  // Gameplay
  startLives: number;
  maxLives: number;
  startHealth: number;
  invincibilityTime: number;
  
  // Scoring
  coinValue: number;
  killBonus: number;
  timeBonusMultiplier: number;
  completionBonus: number;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  title: 'Chaos Trial',
  version: '1.0.0',
  canvasWidth: 960,
  canvasHeight: 540,
  targetFPS: 60,
  showFPS: false,
  showHitboxes: false,
  showGrid: false,
  godMode: false,
  startLives: 3,
  maxLives: 9,
  startHealth: 100,
  invincibilityTime: 1500,
  coinValue: 10,
  killBonus: 50,
  timeBonusMultiplier: 10,
  completionBonus: 1000,
};
