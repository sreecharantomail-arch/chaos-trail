/**
 * PlayerHealth.ts - Health Component
 * 
 * Manages player health system including:
 * - Damage calculation and application
 * - Healing mechanics
 * - Death handling and respawn hooks
 * - Health UI event emission
 * - Damage cooldown for i-frames coordination
 * - Permanent max health upgrades
 * 
 * @description This component encapsulates all health-related logic,
 * keeping it decoupled from other systems through event emission.
 * It works alongside Player's invincibility system but tracks its
 * own damage cooldown for additional control.
 * 
 * @example
 * ```typescript
 * const health = new PlayerHealth(player, { maxHealth: 100 });
 * 
 * // Take damage
 * const damageTaken = health.takeDamage(25);
 * console.log(`Took ${damageTaken} damage, HP: ${health.currentHealth}`);
 * 
 * // Heal
 * const healed = health.heal(30);
 * console.log(`Healed ${healed} HP`);
 * 
 * // Check status
 * if (health.isDead) {
 *   console.log('Game Over');
 * }
 * ```
 */

import { PLAYER, EntityState } from '../../utils/Constants';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration options for the Health component
 */
export interface HealthConfig {
  /** Maximum health points */
  maxHealth: number;
}

/**
 * Data emitted when health changes
 */
export interface HealthChangeData {
  /** Current health after change */
  currentHealth: number;
  /** Maximum possible health */
  maxHealth: number;
  /** Damage taken (if damaged) */
  damage?: number;
  /** Heal amount (if healed) */
  heal?: number;
}

/**
 * Data emitted on player death
 */
export interface DeathEventData {
  /** X position at death */
  x: number;
  /** Y position at death */
  y: number;
  /** Final score */
  score: number;
  /** Coins collected */
  coins: number;
}

/**
 * Data emitted on player respawn
 */
export interface RespawnEventData {
  /** Whether full heal was applied */
  fullHeal: boolean;
  /** Health after respawn */
  currentHealth: number;
}

/**
 * Data emitted on max health increase
 */
export interface MaxHealthIncreaseData {
  /** New maximum health */
  newMaxHealth: number;
  /** Amount increased */
  increase: number;
}

/**
 * PlayerHealth Component
 * 
 * Manages the player's health pool, damage intake, healing,
 * death state, and related events.
 */
export class PlayerHealth {
  // ========================
  // Public properties
  // ========================
  
  /** Current health points */
  public currentHealth: number;
  
  /** Maximum health points */
  public maxHealth: number;
  
  /** Whether player is currently dead */
  public isDead: boolean = false;
  
  // ========================
  // Private members
  // ========================
  
  /** Reference to parent Player entity */
  private player: any;
  
  /** Health configuration */
  private config: HealthConfig;
  
  /** Damage cooldown timer (milliseconds) */
  private damageCooldown: number = 0;
  
  /** Default damage cooldown duration */
  private readonly DAMAGE_COOLDOWN_MS: number = 500;
  
  /**
   * Creates a new PlayerHealth component
   * @param player - The parent Player entity
   * @param config - Health configuration options
   */
  constructor(player: any, config: HealthConfig) {
    this.player = player;
    this.config = config;
    this.maxHealth = config.maxHealth;
    this.currentHealth = config.maxHealth;
  }
  
  /**
   * Update health state (called every frame)
   * @param deltaTime - Time elapsed since last update in seconds
   */
  public update(deltaTime: number): void {
    // Update damage cooldown
    if (this.damageCooldown > 0) {
      this.damageCooldown -= deltaTime * 1000;
      if (this.damageCooldown < 0) {
        this.damageCooldown = 0;
      }
    }
    
    // Check for death condition
    if (this.currentHealth <= 0 && !this.isDead) {
      this.die();
    }
  }
  
  /**
   * Take damage
   * Applies damage to player health with cooldown check
   * @param amount - Raw damage amount to attempt
   * @returns Actual damage dealt (0 if blocked by cooldown or death)
   */
  public takeDamage(amount: number): number {
    // Block damage if dead or in cooldown
    if (this.isDead || this.damageCooldown > 0) {
      return 0;
    }
    
    // Calculate final damage (could be modified by difficulty, armor, etc.)
    const modifiedAmount = this.calculateDamage(amount);
    
    // Apply damage
    this.currentHealth = Math.max(0, this.currentHealth - modifiedAmount);
    
    // Start damage cooldown
    this.damageCooldown = this.DAMAGE_COOLDOWN_MS;
    
    // Emit health change event
    this.emitHealthChange({ damage: modifiedAmount });
    
    return modifiedAmount;
  }
  
  /**
   * Calculate final damage after modifiers
   * Override this subclass for special damage calculations
   * @param rawDamage - Raw incoming damage
   * @returns Modified damage amount
   */
  protected calculateDamage(rawDamage: number): number {
    // Base implementation just returns raw damage
    // Could be extended for armor, resistances, difficulty scaling, etc.
    return rawDamage;
  }
  
  /**
   * Heal the player
   * Restores health up to maximum
   * @param amount - Raw healing amount
   * @returns Actual healing done (0 if dead or at full health)
   */
  public heal(amount: number): number {
    // Cannot heal if dead
    if (this.isDead) return 0;
    
    // Calculate actual healing (can't exceed max)
    const missingHealth = this.maxHealth - this.currentHealth;
    const actualHeal = Math.min(amount, missingHealth);
    
    if (actualHeal <= 0) return 0;
    
    // Apply healing
    this.currentHealth = Math.min(this.maxHealth, this.currentHealth + actualHeal);
    
    // Emit health change event
    this.emitHealthChange({ heal: actualHeal });
    
    return actualHeal;
  }
  
  /**
   * Kill player instantly
   * Sets health to zero and triggers death
   */
  public kill(): void {
    if (this.isDead) return;
    
    this.currentHealth = 0;
    this.die();
  }
  
  /**
   * Handle death logic
   * Emits death event and sets state
   */
  private die(): void {
    this.isDead = true;
    this.currentHealth = 0;
    
    // Update player state
    this.player.setState(EntityState.DEAD);
    
    // Emit death event
    const deathData: DeathEventData = {
      x: this.player.x,
      y: this.player.y,
      score: this.player.score,
      coins: this.player.coins,
    };
    
    EventBus.emit(EVENTS.PLAYER_DIED, deathData);
    
    console.log('[PlayerHealth] Player died at', deathData.x, deathData.y);
  }
  
  /**
   * Revive player (for checkpoints, continue screens, etc.)
   * @param fullHeal - If true, restore to full health; otherwise 50%
   */
  public revive(fullHeal: boolean = true): void {
    if (!this.isDead) return;
    
    this.isDead = false;
    
    if (fullHeal) {
      this.currentHealth = this.maxHealth;
    } else {
      // Revive with partial health (50% rounded up)
      this.currentHealth = Math.ceil(this.maxHealth * PARTIAL_HEAL_PERCENTAGE);
    }
    
    // Reset damage cooldown
    this.damageCooldown = 0;
    
    // Emit respawn event
    const respawnData: RespawnEventData = {
      fullHeal,
      currentHealth: this.currentHealth,
    };
    
    EventBus.emit(EVENTS.PLAYER_RESPAWN, respawnData);
    
    console.log('[PlayerHealth] Player revived with', this.currentHealth, 'HP');
  }
  
  /**
   * Get health as percentage (0 to 1)
   * @returns Health percentage
   */
  public getHealthPercentage(): number {
    if (this.maxHealth <= 0) return 0;
    return this.currentHealth / this.maxHealth;
  }
  
  /**
   * Check if player is at full health
   * @returns True if health equals max
   */
  public isFullHealth(): boolean {
    return this.currentHealth >= this.maxHealth;
  }
  
  /**
   * Check if player is at critical health (below threshold)
   * @param threshold - Critical threshold percentage (default 0.25)
   * @returns True if health is at or below threshold
   */
  public isCritical(threshold: number = 0.25): boolean {
    return this.getHealthPercentage() <= threshold;
  }
  
  /**
   * Reset health to initial state (for level restart)
   */
  public reset(): void {
    this.currentHealth = this.maxHealth;
    this.isDead = false;
    this.damageCooldown = 0;
  }
  
  /**
   * Permanently increase maximum health
   * Also heals the player by the increase amount
   * @param amount - Amount to increase max health by
   */
  public increaseMaxHealth(amount: number): void {
    const oldMax = this.maxHealth;
    this.maxHealth += amount;
    this.currentHealth += amount; // Also heal the increase
    
    // Emit upgrade event
    const upgradeData: MaxHealthIncreaseData = {
      newMaxHealth: this.maxHealth,
      increase: amount,
    };
    
    EventBus.emit(EVENTS.PLAYER_MAX_HEALTH_INCREASED, upgradeData);
    
    console.log('[PlayerHealth] Max health increased:', oldMax, '->', this.maxHealth);
  }
  
  /**
   * Set health to specific value (for cheats/debug/cutscenes)
   * @param value - Target health value
   * @param clamp - If true, clamp to valid range (default: true)
   */
  public setHealth(value: number, clamp: boolean = true): void {
    this.currentHealth = clamp 
      ? Math.max(0, Math.min(value, this.maxHealth))
      : value;
    
    this.emitHealthChange({});
  }
  
  /**
   * Emit health change event
   * @param extraData - Additional data to include
   */
  private emitHealthChange(extraData: { damage?: number; heal?: number }): void {
    const data: HealthChangeData = {
      currentHealth: this.currentHealth,
      maxHealth: this.maxHealth,
      ...extraData,
    };
    
    EventBus.emit(EVENTS.PLAYER_HEALTH_CHANGED, data);
  }
}

// ========================
// Constants
// ========================

/** Percentage of max health given on partial revive */
const PARTIAL_HEAL_PERCENTAGE = 0.5;

// Extend events module declaration for type safety
declare module '../../utils/Constants' {
  interface EventsType {
    PLAYER_HEALTH_CHANGED: 'PLAYER_HEALTH_CHANGED';
    PLAYER_MAX_HEALTH_INCREASED: 'PLAYER_MAX_HEALTH_INCREASED';
  }
}

// Register event constants
(EVENTS as any).PLAYER_HEALTH_CHANGED = 'PLAYER_HEALTH_CHANGED';
(EVENTS as any).PLAYER_MAX_HEALTH_INCREASED = 'PLAYER_MAX_HEALTH_INCREASED';
