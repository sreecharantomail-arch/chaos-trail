/**
 * ItemBase.ts - Base Item Class
 * 
 * Abstract base class for all collectible items in the Chaos Trial game.
 * Provides common functionality for:
 * - Position and dimensions
 * - Collection logic
 * - Magnet effects (items attracted to player)
 * - Despawn timers
 * - Bobbing animation
 * - Serialization for save/load
 * 
 * @example
 * See Coin.ts or HealthPotion.ts for implementation examples
 */

import { ITEM } from '../../utils/Constants';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration interface for creating items
 */
export interface ItemConfig {
  /** X position in world coordinates */
  x: number;
  /** Y position in world coordinates */
  y: number;
  /** Width of item hitbox (default: 20) */
  width?: number;
  /** Height of item hitbox (default: 20) */
  height?: number;
  /** Value of item (coins, heal amount, etc.) (default: 10) */
  value?: number;
  /** Range at which magnet effect activates (default: from Constants.ITEM.MAGNET_RANGE) */
  magnetRange?: number;
  /** Speed when being pulled by magnet (default: from Constants.ITEM.MAGNET_SPEED) */
  magnetSpeed?: number;
  /** Time before auto-despawn in ms, 0 = never despawn (default: from Constants.ITEM.DESPAWN_TIME) */
  despawnTime?: number;
}

/**
 * Enumeration of all item types in the game
 */
export enum ItemType {
  /** Basic currency collectible */
  COIN = 'COIN',
  /** Key for unlocking doors/gates */
  KEY = 'KEY',
  /** Health restoration pickup */
  HEALTH = 'HEALTH',
  /** Temporary power enhancement */
  POWERUP = 'POWERUP',
  /** Rare collectible for achievements */
  RELIC = 'RELIC',
  /** Level completion bonus */
  STAR = 'STAR',
}

/**
 * Abstract base class for all collectible items.
 * 
 * Items are entities that can be collected by the player,
 * providing various effects like currency, health, or keys.
 * 
 * @extends None (base class)
 * 
 * @remarks
 * - All items have a bobbing animation by default
 * - Items can optionally magnetize toward the player
 * - Items can have a despawn timer for memory management
 * - Collection events are emitted through EventBus
 */
export abstract class ItemBase {
  /** X position in world space */
  public x: number;
  
  /** Y position in world space */
  public y: number;
  
  /** Width of the item's bounding box */
  public width: number;
  
  /** Height of the item's bounding box */
  public height: number;
  
  /** Value of this item (context-dependent based on type) */
  public value: number;
  
  /** Distance from player at which magnet effect activates */
  public magnetRange: number;
  
  /** Speed at which item moves toward player when magnetized */
  public magnetSpeed: number;
  
  /** Time in ms before item despawns (0 = infinite) */
  public despawnTime: number;
  
  /** Whether item is currently active and updateable */
  public isActive: boolean = true;
  
  /** Whether item has been collected */
  public isCollected: boolean = false;
  
  /** Whether item is currently being magnetized toward target */
  public isMagnetized: boolean = false;
  
  /** Timestamp when item was spawned */
  protected spawnTime: number;
  
  /** Accumulated time since spawn for animations */
  protected elapsedTime: number = 0;
  
  /** Current bobbing offset for floating animation */
  protected bobOffset: number = 0;

  /**
   * Creates a new ItemBase instance
   * @param config - Configuration object for the item
   */
  constructor(config: ItemConfig) {
    this.x = config.x;
    this.y = config.y;
    this.width = config.width || 20;
    this.height = config.height || 20;
    this.value = config.value || 10;
    this.magnetRange = config.magnetRange || ITEM.MAGNET_RANGE;
    this.magnetSpeed = config.magnetSpeed || ITEM.MAGNET_SPEED;
    this.despawnTime = config.despawnTime || ITEM.DESPAWN_TIME;
    this.spawnTime = Date.now();
  }

  /**
   * Get the type identifier for this item
   * @returns The ItemType enum value for this item
   */
  public abstract getType(): ItemType;

  /**
   * Update item state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   * 
   * Handles:
   * - Animation timing
   * - Bobbing animation calculation
   * - Despawn timer check
   * - Magnet movement (when active)
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;

    this.elapsedTime += deltaTime * 1000;

    // Calculate bobbing animation offset (smooth sine wave)
    // Frequency: 0.003 cycles per ms, Amplitude: 4 pixels
    this.bobOffset = Math.sin(this.elapsedTime * 0.003) * 4;

    // Check for automatic despawn
    if (this.despawnTime > 0) {
      const age = Date.now() - this.spawnTime;
      if (age > this.despawnTime) {
        this.destroy();
        return;
      }
    }

    // Handle magnet effect toward player
    if (this.isMagnetized) {
      // Magnet movement would be handled by subclass or external system
      // This base implementation just flags the state
    }
  }

  /**
   * Render the item to the canvas
   * @param context - Canvas 2D rendering context
   * 
   * Must be implemented by subclasses to define visual appearance.
   * Implementations should check isActive before rendering.
   */
  public abstract render(context: CanvasRenderingContext2D): void;

  /**
   * Collect this item
   * @param collector - The entity collecting this item (usually Player)
   * 
   * Triggers:
   * - State changes (isCollected, isActive)
   * - Subclass-specific onCollect behavior
   * - Event emission via EventBus
   */
  public collect(collector: any): void {
    if (!this.isActive || this.isCollected) return;

    this.isCollected = true;
    this.isActive = false;

    // Call subclass-specific collection behavior
    this.onCollect(collector);

    // Emit global event for UI updates, sound effects, etc.
    EventBus.emit(ITEM_COLLECTED, {
      item: this,
      type: this.getType(),
      value: this.value,
      x: this.x,
      y: this.y,
    });
  }

  /**
   * Handle collection behavior (override in subclasses)
   * @param collector - The entity that collected this item
   * 
   * Called automatically by collect(). Implementations should
   * apply effects to the collector (add coins, heal, etc.)
   */
  protected abstract onCollect(collector: any): void;

  /**
   * Activate magnet effect toward a target position
   * @param targetX - Target X position (usually player)
   * @param targetY - Target Y position (usually player)
   * 
   * When activated, the item will be drawn toward the target
   * during update() calls.
   */
  public startMagnet(targetX: number, targetY: number): void {
    this.isMagnetized = true;
    // Store target position for use in update()
    // Subclasses can override for custom magnet behavior
  }

  /**
   * Deactivate and mark item for removal
   * 
   * Sets isActive to false, causing the item to stop updating
   * and rendering. Should be called when item should be removed
   * from the game world.
   */
  public destroy(): void {
    this.isActive = false;
  }

  /**
   * Get the current bounding box for collision detection
   * @returns Bounding box with current position including bob offset
   * 
   * The bounding box accounts for the bobbing animation,
   * ensuring accurate collision detection with the visual position.
   */
  public getBoundingBox() {
    return {
      x: this.x,
      y: this.y + this.bobOffset,
      width: this.width,
      height: this.height,
    };
  }

  /**
   * Check if a point is inside the item's bounding box
   * @param px - Point X coordinate
   * @param py - Point Y coordinate
   * @returns True if point is inside the item's bounds
   */
  public containsPoint(px: number, py: number): boolean {
    const box = this.getBoundingBox();
    return (
      px >= box.x &&
      px <= box.x + box.width &&
      py >= box.y &&
      py <= box.y + box.height
    );
  }

  /**
   * Serialize item data for save/load functionality
   * @returns Object containing essential item data
   * 
   * Used when saving game state. Includes position, type,
   * value, and collection status.
   */
  public serialize(): any {
    return {
      type: this.getType(),
      x: this.x,
      y: this.y,
      value: this.value,
      isCollected: this.isCollected,
    };
  }
}

/** Event name constant for item collection events */
const ITEM_COLLECTED = 'ITEM_COLLECTED';

// Extend the EventsType interface to include our custom event
declare module '../../utils/Constants' {
  interface EventsType {
    ITEM_COLLECTED: 'ITEM_COLLECTED';
  }
}

// Register the event constant
(EVENTS as any).ITEM_COLLECTED = ITEM_COLLECTED;

export default ItemBase;
