/**
 * difficultyConfig.ts - Difficulty Configuration
 */

export interface DifficultySettings {
  name: string;
  enemyDamageMult: number;
  playerDamageMult: number;
  trapDamageMult: number;
  enemySpeedMult: number;
  extraLives: number;
  healthPickupAmount: number;
  timeLimit?: number;
}

export interface DifficultyConfig {
  difficulties: Record<string, DifficultySettings>;
  defaultDifficulty: string;
}

export const DEFAULT_DIFFICULTY_CONFIG: DifficultyConfig = {
  difficulties: {
    easy: {
      name: 'Easy',
      enemyDamageMult: 0.7,
      playerDamageMult: 0.7,
      trapDamageMult: 0.5,
      enemySpeedMult: 0.8,
      extraLives: 5,
      healthPickupAmount: 35,
    },
    normal: {
      name: 'Normal',
      enemyDamageMult: 1.0,
      playerDamageMult: 1.0,
      trapDamageMult: 1.0,
      enemySpeedMult: 1.0,
      extraLives: 3,
      healthPickupAmount: 25,
    },
    hard: {
      name: 'Hard',
      enemyDamageMult: 1.3,
      playerDamageMult: 1.2,
      trapDamageMult: 1.5,
      enemySpeedMult: 1.2,
      extraLives: 1,
      healthPickupAmount: 15,
    },
    chaos: {
      name: 'Chaos Mode',
      enemyDamageMult: 1.5,
      playerDamageMult: 1.5,
      trapDamageMult: 2.0,
      enemySpeedMult: 1.4,
      extraLives: 0,
      healthPickupAmount: 10,
    },
  },
  defaultDifficulty: 'normal',
};
