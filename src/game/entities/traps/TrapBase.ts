/**
 * TrapBase.ts - Base Trap Class
 * 
 * Abstract base class for all trap types.
 * Provides common trap functionality:
 * - Trigger/reset cycle
 * - Damage dealing with cooldown
 * - Activation states
 * - Event emission
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { TRAP } from '../../utils/Constants';
import EventBus from '../../core/EventBus';
import { EVENTS } from '../../utils/Constants';

/**
 * Configuration interface for creating traps.
 */
export interface TrapConfig {
  /** X position in world coordinates */
  x: number;
  /** Y position in world coordinates */
  y: number;
  /** Width of trap in pixels (default: 32) */
  width?: number;
  /** Height of trap in pixels (default: 32) */
  height?: number;
  /** Damage dealt on trigger (default: TRAP.SPIKE_DAMAGE) */
  damage?: number;
  /** Time in ms before trap can trigger again (default: TRAP.TRIGGER_RESET_TIME) */
  triggerResetTime?: number;
  /** Cooldown between damage ticks in ms (default: TRAP.DAMAGE_COOLDOWN) */
  damageCooldown?: number;
  /** Whether trap starts active (default: true) */
  isActive?: boolean;
}

/**
 * Enumeration of possible trap states.
 * 
 * The state machine flows as follows:
 * IDLE -> ARMED -> TRIGGERING -> ACTIVE -> COOLDOWN -> RESETTING -> ARMED
 * Any state can transition to DISABLED
 */
export enum TrapState {
  /** Initial state before initialization */
  IDLE = 'IDLE',
  /** Ready to be triggered */
  ARMED = 'ARMED',
  /** In the process of triggering (warning animations, etc.) */
  TRIGGERING = 'TRIGGERING',
  /** Currently active and dealing damage */
  ACTIVE = 'ACTIVE',
  /** Cooling down after being active */
  COOLDOWN = 'COOLDOWN',
  /** Resetting back to armed state */
  RESETTING = 'RESETTING',
  /** Permanently disabled */
  DISABLED = 'DISABLED',
}

/**
 * Event data emitted when a trap is triggered.
 */
export interface TrapTriggerEventData {
  /** Reference to the trap that triggered */
  trap: TrapBase;
  /** X position of the trap */
  x: number;
  /** Y position of the trap */
  y: number;
  /** Type identifier string for the trap */
  type: string;
}

/**
 * Event data emitted when a trap deals damage.
 */
export interface TrapDamageEventData {
  /** Reference to the trap that dealt damage */
  trap: TrapBase;
  /** Entity that received damage */
  entity: any;
  /** Amount of damage dealt */
  damage: number;
}

/**
 * Abstract base class for all trap entities.
 * 
 * This class provides the foundation for all trap types including:
 * - Position and dimension management
 * - State machine for trigger/reset cycle
 * - Damage system with cooldowns
 * - Collision detection helpers
 * - Event emission for game systems
 * - Serialization for save/load
 * 
 * Subclasses must implement:
 * - onUpdate(): Frame-by-frame behavior logic
 * - render(): Visual rendering
 * - getType(): Return type identifier string
 * 
 * @example
 * ```typescript
 * class CustomTrap extends TrapBase {
 *   protected onUpdate(deltaTime: number): void {
 *     // Custom update logic
 *   }
 *   
 *   public render(context: CanvasRenderingContext2D): void {
 *     // Custom rendering
 *   }
 *   
 *   public getType(): string {
 *     return 'custom';
 *   }
 * }
 * ```
 */
export abstract class TrapBase {
  // ============================================================================
  // Position and Dimensions
  // ============================================================================
  
  /** X position in world coordinates */
  public x: number;
  
  /** Y position in world coordinates */
  public y: number;
  
  /** Width of trap hitbox in pixels */
  public width: number;
  
  /** Height of trap hitbox in pixels */
  public height: number;
  
  // ============================================================================
  // Combat Configuration
  // ============================================================================
  
  /** Damage dealt when triggered */
  public damage: number;
  
  /** Time in ms before trap can re-trigger after activation */
  public triggerResetTime: number;
  
  /** Cooldown between successive damage ticks */
  public damageCooldown: number;
  
  // ============================================================================
  // State
  // ============================================================================
  
  /** Current state in the trap state machine */
  public state: TrapState = TrapState.IDLE;
  
  /** Whether this trap is currently enabled */
  public isActive: boolean = true;
  
  // ============================================================================
  // Internal State
  // ============================================================================
  
  /** Accumulated time for internal calculations */
  protected elapsedTime: number = 0;
  
  /** Timer for damage cooldown */
  protected damageTimer: number = 0;
  
  /** Set of entities currently being damaged (prevents multi-tick damage) */
  protected triggeredEntities: Set<any> = new Set();
  
  /**
   * Creates a new TrapBase instance.
   * 
   * @param config - Configuration object for the trap
   */
  constructor(config: TrapConfig) {
    this.x = config.x;
    this.y = config.y;
    this.width = config.width || 32;
    this.height = config.height || 32;
    this.damage = config.damage || TRAP.SPIKE_DAMAGE;
    this.triggerResetTime = config.triggerResetTime || TRAP.TRIGGER_RESET_TIME;
    this.damageCooldown = config.damageCooldown || TRAP.DAMAGE_COOLDOWN;
    this.isActive = config.isActive ?? true;
  }
  
  // ============================================================================
  // Lifecycle Methods
  // ============================================================================
  
  /**
   * Initialize the trap (called when level loads).
   * 
   * Sets the trap to armed state and calls onInitialize()
   * for subclass-specific setup.
   */
  public initialize(): void {
    if (!this.isActive) {
      this.state = TrapState.DISABLED;
      return;
    }
    
    this.state = TrapState.ARMED;
    this.onInitialize();
  }
  
  /**
   * Override for custom initialization logic.
   * Called by initialize() after setting state to ARMED.
   */
  protected onInitialize(): void {}
  
  /**
   * Update the trap (called each frame).
   * 
   * Updates timers and runs trap-specific logic.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    if (!this.isActive) return;
    
    // Update time tracking
    this.elapsedTime += deltaTime * 1000;
    
    // Update internal timers
    this.updateTimers(deltaTime);
    
    // Run subclass-specific update logic
    this.onUpdate(deltaTime);
  }
  
  /**
   * Abstract method for frame-by-frame update logic.
   * Must be implemented by subclasses.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected abstract onUpdate(deltaTime: number): void;
  
  // ============================================================================
  // Rendering
  // ============================================================================
  
  /**
   * Render the trap to the canvas.
   * Must be implemented by subclasses.
   * 
   * @param context - Canvas 2D rendering context
   */
  public abstract render(context: CanvasRenderingContext2D): void;
  
  // ============================================================================
  // Trigger System
  // ============================================================================
  
  /**
   * Trigger the trap.
   * 
   * Can only trigger if:
   - Trap is active
   - Not already in ACTIVE or COOLDOWN state
   * 
   * @param entity - Optional entity that caused the trigger
   */
  public trigger(entity?: any): void {
    // Validate trigger conditions
    if (!this.isActive) return;
    if (this.state === TrapState.ACTIVE) return;
    if (this.state === TrapState.COOLDOWN) return;
    
    // Transition to triggering state
    this.state = TrapState.TRIGGERING;
    
    // Call subclass-specific trigger handling
    this.onTrigger(entity);
    
    // Emit trigger event
    EventBus.emit(EVENTS.TRAP_TRIGGERED, {
      trap: this,
      x: this.x,
      y: this.y,
      type: this.getType(),
    });
  }
  
  /**
   * Override for custom trigger behavior.
   * Default implementation transitions to ACTIVE state.
   * 
   * @param _entity - Optional entity that caused the trigger
   */
  protected onTrigger(_entity?: any): void {
    this.state = TrapState.ACTIVE;
  }
  
  // ============================================================================
  // Damage System
  // ============================================================================
  
  /**
   * Deal damage to an entity.
   * 
   * Applies damage if:
   * - Damage cooldown has expired
   * - Entity hasn't been recently damaged by this trap
   * 
   * @param entity - Entity to damage (must have takeDamage method)
   */
  public dealDamage(entity: any): void {
    // Check cooldown
    if (this.damageTimer > 0) return;
    
    // Check if already damaging this entity
    if (this.triggeredEntities.has(entity)) return;
    
    // Apply damage if entity supports it
    if (entity && typeof entity.takeDamage === 'function') {
      entity.takeDamage(this.damage, this.x + this.width / 2);
    }
    
    // Track this entity and start cooldown
    this.triggeredEntities.add(entity);
    this.damageTimer = this.damageCooldown;
    
    // Emit damage event
    EventBus.emit(TRAP_DEALT_DAMAGE, {
      trap: this,
      entity,
      damage: this.damage,
    });
  }
  
  /**
   * Clear a specific entity from the triggered set.
   * Allows the entity to take damage again.
   * 
   * @param entity - Entity to clear from triggered set
   */
  public clearTriggeredEntity(entity: any): void {
    this.triggeredEntities.delete(entity);
  }
  
  /**
   * Clear all triggered entities.
   * Resets damage tracking completely.
   */
  public clearAllTriggeredEntities(): void {
    this.triggeredEntities.clear();
  }
  
  // ============================================================================
  // Reset System
  // ============================================================================
  
  /**
   * Reset the trap back to armed state.
   * 
   * Transitions through RESETTING state and schedules
   * return to ARMED state after triggerResetTime.
   */
  public reset(): void {
    this.state = TrapState.RESETTING;
    this.onReset();
    
    // Schedule return to armed state
    setTimeout(() => {
      if (this.isActive) {
        this.state = TrapState.ARMED;
        this.triggeredEntities.clear();
        this.damageTimer = 0;
      }
    }, this.triggerResetTime);
    
    // Emit reset event
    EventBus.emit(TRAP_RESET, {
      trap: this,
      x: this.x,
      y: this.y,
    });
  }
  
  /**
   * Override for custom reset behavior.
   * Called by reset() before scheduling re-arm.
   */
  protected onReset(): void {}
  
  // ============================================================================
  // Enable/Disable
  // ============================================================================
  
  /**
   * Permanently disable this trap.
   * Cannot be re-enabled (use enable() for temporary disable).
   */
  public disable(): void {
    this.isActive = false;
    this.state = TrapState.DISABLED;
  }
  
  /**
   * Enable this trap and initialize it.
   */
  public enable(): void {
    this.isActive = true;
    this.initialize();
  }
  
  /**
   * Destroy this trap (cleanup for removal).
   * Calls disable() then onDestroy().
   */
  public destroy(): void {
    this.disable();
    this.onDestroy();
  }
  
  /**
   * Override for custom cleanup logic.
   * Called by destroy().
   */
  protected onDestroy(): void {}
  
  // ============================================================================
  // Abstract Type Method
  // ============================================================================
  
  /**
   * Get the type identifier string for this trap.
   * Used for serialization and identification.
   * 
   * @returns String identifier for this trap type
   */
  public abstract getType(): string;
  
  // ============================================================================
  // Collision Helpers
  // ============================================================================
  
  /**
   * Get the bounding box for this trap.
   * 
   * @returns Rectangle with x, y, width, height
   */
  public getBoundingBox() {
    return { 
      x: this.x, 
      y: this.y, 
      width: this.width, 
      height: this.height 
    };
  }
  
  /**
   * Get the trigger area for this trap.
   * May differ from visual bounds (e.g., larger detection area).
   * Override in subclasses for custom trigger areas.
   * 
   * @returns Rectangle defining the trigger area
   */
  public getTriggerArea() {
    return this.getBoundingBox();
  }
  
  /**
   * Check if a point is inside the trigger area.
   * 
   * @param px - Point X coordinate
   * @param py - Point Y coordinate
   * @returns True if point is inside trigger area
   */
  public containsPoint(px: number, py: number): boolean {
    const area = this.getTriggerArea();
    return (
      px >= area.x &&
      px <= area.x + area.width &&
      py >= area.y &&
      py <= area.y + area.height
    );
  }
  
  /**
   * Check if a rectangle overlaps with the trigger area.
   * 
   * @param rect - Rectangle to check (x, y, width, height)
   * @returns True if rectangles overlap
   */
  public overlapsRect(rect: { x: number; y: number; width: number; height: number }): boolean {
    const area = this.getTriggerArea();
    return (
      rect.x < area.x + area.width &&
      rect.x + rect.width > area.x &&
      rect.y < area.y + area.height &&
      rect.y + rect.height > area.y
    );
  }
  
  // ============================================================================
  // Timer Management
  // ============================================================================
  
  /**
   * Update internal timers.
   * 
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  protected updateTimers(deltaTime: number): void {
    if (this.damageTimer > 0) {
      this.damageTimer -= deltaTime * 1000;
      if (this.damageTimer < 0) {
        this.damageTimer = 0;
      }
    }
  }
  
  // ============================================================================
  // Serialization
  // ============================================================================
  
  /**
   * Serialize trap state for save/load functionality.
   * 
   * @returns Object containing serializable trap data
   */
  public serialize(): any {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      type: this.getType(),
      state: this.state,
      isActive: this.isActive,
      damage: this.damage,
    };
  }
  
  // ============================================================================
  // Query Methods
  // ============================================================================
  
  /**
   * Check if trap can currently deal damage.
   * 
   * @returns True if trap is active and not on cooldown
   */
  public canDealDamage(): boolean {
    return this.isActive && 
           this.state === TrapState.ACTIVE && 
           this.damageTimer <= 0;
  }
  
  /**
   * Check if trap can be triggered.
   * 
   * @returns True if trap is active and in triggerable state
   */
  public canBeTriggered(): boolean {
    return this.isActive && 
           (this.state === TrapState.ARMED || this.state === TrapState.IDLE);
  }
  
  /**
   * Get time remaining until next action (for UI display).
   * 
   * @returns Milliseconds remaining, or 0 if no timer active
   */
  public getTimeRemaining(): number {
    if (this.damageTimer > 0) return this.damageTimer;
    return 0;
  }
}

// ============================================================================
// Event Constants
// ============================================================================

/** Event name for trap triggering */
const TRAP_TRIGGERED = 'TRAP_TRIGGERED';

/** Event name for trap dealing damage */
const TRAP_DEALT_DAMAGE = 'TRAP_DEALT_DAMAGE';

/** Event name for trap resetting */
const TRAP_RESET = 'TRAP_RESET';

// Extend EVENTS interface for TypeScript support
declare module '../../utils/Constants' {
  interface EventsType {
    /** Emitted when any trap is triggered */
    TRAP_TRIGGERED: 'TRAP_TRIGGERED';
    /** Emitted when a trap deals damage to an entity */
    TRAP_DEALT_DAMAGE: 'TRAP_DEALT_DAMAGE';
    /** Emitted when a trap resets to armed state */
    TRAP_RESET: 'TRAP_RESET';
  }
}

// Register additional events
(EVENTS as any).TRAP_TRIGGERED = TRAP_TRIGGERED;
(EVENTS as any).TRAP_DEALT_DAMAGE = TRAP_DEALT_DAMAGE;
(EVENTS as any).TRAP_RESET = TRAP_RESET;

export default TrapBase;
