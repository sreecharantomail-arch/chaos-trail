/**
 * EnemyFactory.ts - Enemy Factory
 * 
 * Creates enemy instances from configuration data.
 * Uses the Factory Pattern to support adding new enemy types
 * without modifying existing code (Open/Closed Principle).
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { Enemy } from './Enemy';
import { WalkingEnemy } from './WalkingEnemy';
import { FlyingEnemy } from './FlyingEnemy';
import { GhostEnemy } from './GhostEnemy';
import { SpiderEnemy } from './SpiderEnemy';

/**
 * Data structure for spawning enemies.
 * Used by level data and spawn systems.
 */
export interface EnemySpawnData {
  /** Type identifier matching registered enemy type */
  type: string;
  /** Spawn X position in world coordinates */
  x: number;
  /** Spawn Y position in world coordinates */
  y: number;
  /** Optional type-specific configuration overrides */
  config?: Record<string, any>;
}

/**
 * Constructor signature for enemy classes.
 * All registered enemy types must match this signature.
 */
type EnemyConstructor = new (config: any) => Enemy;

/**
 * Factory class for creating enemy instances.
 * 
 * The EnemyFactory manages a registry of enemy types and creates
 * instances based on spawn data. This allows for:
 * - Decoupled enemy creation from game logic
 * - Easy addition of new enemy types
 * - Level data-driven enemy spawning
 * - Mod support through dynamic registration
 * 
 * @example
 * ```typescript
 * // Create a single enemy
 * const enemy = EnemyFactory.create({
 *   type: 'walking',
 *   x: 100,
 *   y: 200,
 *   config: { health: 50 }
 * });
 * 
 * // Create multiple enemies from level data
 * const enemies = EnemyFactory.createMany(levelData.enemies);
 * 
 * // Register a custom enemy type
 * EnemyFactory.registerType('boss', BossEnemy);
 * ```
 */
export class EnemyFactory {
  /**
   * Registry of enemy type names to their constructors.
   * @private
   */
  private static enemyTypes: Map<string, EnemyConstructor> = new Map();
  
  /**
   * Flag indicating if default types have been registered.
   * @private
   */
  private static defaultsRegistered: boolean = false;
  
  // ============================================================================
  // Registration Methods
  // ============================================================================
  
  /**
   * Register a new enemy type with the factory.
   * 
   * Once registered, enemies can be created using the type name.
   * Registering an existing type will overwrite it.
   * 
   * @param typeName - Unique identifier for the enemy type
   * @param constructor - Class constructor for the enemy
   * 
   * @example
   * ```typescript
   * EnemyFactory.registerType('custom', CustomEnemy);
   * ```
   */
  public static registerType(typeName: string, constructor: EnemyConstructor): void {
    if (!typeName || typeof typeName !== 'string') {
      console.error('[EnemyFactory] Invalid type name provided');
      return;
    }
    
    if (typeof constructor !== 'function') {
      console.error(`[EnemyFactory] Invalid constructor for type: ${typeName}`);
      return;
    }
    
    EnemyFactory.enemyTypes.set(typeName, constructor);
    console.log(`[EnemyFactory] Registered enemy type: ${typeName}`);
  }
  
  /**
   * Unregister an enemy type from the factory.
   * 
   * @param typeName - Type name to remove
   * @returns True if the type was removed, false if not found
   */
  public static unregisterType(typeName: string): boolean {
    return EnemyFactory.enemyTypes.delete(typeName);
  }
  
  // ============================================================================
  // Creation Methods
  // ============================================================================
  
  /**
   * Create a single enemy from spawn data.
   * 
   * @param spawnData - Configuration data for the enemy
   * @returns Enemy instance or null if creation failed
   * 
   * @example
   * ```typescript
   * const enemy = EnemyFactory.create({
   *   type: 'walking',
   *   x: 100,
   *   y: 200
   * });
   * ```
   */
  public static create(spawnData: EnemySpawnData): Enemy | null {
    // Ensure defaults are registered
    EnemyFactory.ensureDefaultsRegistered();
    
    const Constructor = EnemyFactory.enemyTypes.get(spawnData.type);
    
    if (!Constructor) {
      console.error(`[EnemyFactory] Unknown enemy type: ${spawnData.type}`);
      console.error(`[EnemyFactory] Available types: ${EnemyFactory.getRegisteredTypes().join(', ')}`);
      return null;
    }
    
    // Merge position with optional config
    const config = {
      x: spawnData.x,
      y: spawnData.y,
      ...spawnData.config,
    };
    
    try {
      return new Constructor(config);
    } catch (error) {
      console.error(`[EnemyFactory] Error creating enemy of type ${spawnData.type}:`, error);
      return null;
    }
  }
  
  /**
   * Create multiple enemies from an array of spawn data.
   * 
   * Failed creations are silently skipped.
   * 
   * @param spawnDataArray - Array of enemy spawn configurations
   * @returns Array of successfully created Enemy instances
   * 
   * @example
   * ```typescript
   * const spawns: EnemySpawnData[] = [
   *   { type: 'walking', x: 100, y: 200 },
   *   { type: 'flying', x: 300, y: 100 },
   *   { type: 'ghost', x: 500, y: 250 }
   * ];
   * 
   * const enemies = EnemyFactory.createMany(spawns);
   * ```
   */
  public static createMany(spawnDataArray: EnemySpawnData[]): Enemy[] {
    const enemies: Enemy[] = [];
    
    for (const data of spawnDataArray) {
      const enemy = EnemyFactory.create(data);
      if (enemy) {
        enemies.push(enemy);
      }
    }
    
    return enemies;
  }
  
  // ============================================================================
  // Query Methods
  // ============================================================================
  
  /**
   * Check if an enemy type is registered.
   * 
   * @param typeName - Type name to check
   * @returns True if the type is registered
   */
  public static hasType(typeName: string): boolean {
    EnemyFactory.ensureDefaultsRegistered();
    return EnemyFactory.enemyTypes.has(typeName);
  }
  
  /**
   * Get list of all registered enemy type names.
   * 
   * @returns Array of registered type name strings
   */
  public static getRegisteredTypes(): string[] {
    EnemyFactory.ensureDefaultsRegistered();
    return Array.from(EnemyFactory.enemyTypes.keys());
  }
  
  /**
   * Get the total count of registered enemy types.
   * 
   * @returns Number of registered types
   */
  public static getRegisteredCount(): number {
    EnemyFactory.ensureDefaultsRegistered();
    return EnemyFactory.enemyTypes.size;
  }
  
  // ============================================================================
  // Utility Methods
  // ============================================================================
  
  /**
   * Clear all registered types (including defaults).
   * 
   * Useful for testing or mod unloading.
   * Call ensureDefaultsRegistered() after to restore defaults.
   */
  public static clearAll(): void {
    EnemyFactory.enemyTypes.clear();
    EnemyFactory.defaultsRegistered = false;
  }
  
  /**
   * Ensure default enemy types are registered.
   * Called automatically before creation operations.
   * @private
   */
  private static ensureDefaultsRegistered(): void {
    if (!EnemyFactory.defaultsRegistered) {
      EnemyFactory.registerDefaultTypes();
      EnemyFactory.defaultsRegistered = true;
    }
  }
  
  /**
   * Register all built-in enemy types.
   * @private
   */
  private static registerDefaultTypes(): void {
    // Core enemy types
    EnemyFactory.enemyTypes.set('walking', WalkingEnemy);
    EnemyFactory.enemyTypes.set('flying', FlyingEnemy);
    EnemyFactory.enemyTypes.set('ghost', GhostEnemy);
    EnemyFactory.enemyTypes.set('spider', SpiderEnemy);
  }
}

// Export as default
export default EnemyFactory;
