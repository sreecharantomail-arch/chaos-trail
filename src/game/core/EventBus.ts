/**
 * EventBus.ts - Global Event System
 * 
 * Implements the publish-subscribe pattern for decoupled communication.
 * All systems communicate through events rather than direct method calls.
 * 
 * Features:
 * - Type-safe event handling
 * - Priority-based listeners
 * - Once() for one-time events
 * - Wildcard support
 * - Debug logging
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { EVENTS } from '../utils/Constants';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type EventCallback = (data?: any) => void;

export interface EventListener {
  callback: EventCallback;
  context: any;
  once: boolean;
  priority: number;
}

export interface EventBusConfig {
  debugMode: boolean;
  maxListeners: number;
}

// ============================================================================
// EVENT BUS CLASS
// ============================================================================

/**
 * Global event bus for game-wide communication.
 * Singleton pattern - use EventBus.getInstance()
 */
export class EventBus {
  private static instance: EventBus | null = null;
  
  private listeners: Map<string, EventListener[]> = new Map();
  private eventQueue: Array<{ event: string; data?: any }> = [];
  private isProcessingQueue: boolean = false;
  private config: EventBusConfig;
  private eventHistory: Array<{ event: string; timestamp: number; data?: any }> = [];
  private maxHistorySize: number = 100;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR & SINGLETON
  // -------------------------------------------------------------------------

  private constructor(config: Partial<EventBusConfig> = {}) {
    this.config = {
      debugMode: config.debugMode ?? false,
      maxListeners: config.maxListeners ?? 100,
    };
    
    // Bind methods to maintain context
    this.emit = this.emit.bind(this);
    this.on = this.on.bind(this);
    this.off = this.off.bind(this);
    this.once = this.once.bind(this);
  }

  /**
   * Get the singleton instance of EventBus
   */
  public static getInstance(config?: Partial<EventBusConfig>): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus(config);
    }
    return EventBus.instance;
  }

  /**
   * Destroy the singleton instance (for testing/cleanup)
   */
  public static destroyInstance(): void {
    if (EventBus.instance) {
      EventBus.instance.clearAll();
      EventBus.instance = null;
    }
  }

  // -------------------------------------------------------------------------
  // SUBSCRIPTION METHODS
  // -------------------------------------------------------------------------

  /**
   * Subscribe to an event
   * @param event - Event name from EVENTS constant or custom string
   * @param callback - Function to call when event fires
   * @param context - 'this' context for the callback
   * @param options - Additional options (priority, once)
   * @returns Unsubscribe function
   */
  public on(
    event: string,
    callback: EventCallback,
    context: any = null,
    options: { priority?: number; once?: boolean } = {}
  ): () => void {
    const { priority = 0, once = false } = options;

    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    const listener: EventListener = {
      callback,
      context,
      once,
      priority,
    };

    const listeners = this.listeners.get(event)!;
    listeners.push(listener);

    // Sort by priority (higher priority first)
    listeners.sort((a, b) => b.priority - a.priority);

    // Warn if too many listeners
    if (listeners.length > this.config.maxListeners) {
      console.warn(
        `[EventBus] Possible memory leak detected. ${listeners.length} listeners added for "${event}"`
      );
    }

    if (this.config.debugMode) {
      console.log(`[EventBus] Subscribed to "${event}" (total: ${listeners.length})`);
    }

    // Return unsubscribe function
    return () => this.off(event, callback, context);
  }

  /**
   * Subscribe to an event only once
   */
  public once(
    event: string,
    callback: EventCallback,
    context: any = null,
    priority: number = 0
  ): () => void {
    return this.on(event, callback, context, { once: true, priority });
  }

  /**
   * Unsubscribe from an event
   */
  public off(event: string, callback?: EventCallback, context?: any): void {
    if (!this.listeners.has(event)) return;

    if (!callback) {
      // Remove all listeners for this event
      this.listeners.delete(event);
      if (this.config.debugMode) {
        console.log(`[EventBus] Removed all listeners for "${event}"`);
      }
      return;
    }

    const listeners = this.listeners.get(event)!;
    const filteredListeners = listeners.filter(
      (listener) =>
        !(listener.callback === callback && (!context || listener.context === context))
    );

    if (filteredListeners.length === 0) {
      this.listeners.delete(event);
    } else {
      this.listeners.set(event, filteredListeners);
    }

    if (this.config.debugMode) {
      console.log(
        `[EventBus] Unsubscribed from "${event}" (remaining: ${filteredListeners.length})`
      );
    }
  }

  // -------------------------------------------------------------------------
  // EMISSION METHODS
  // -------------------------------------------------------------------------

  /**
   * Emit/sublish an event immediately
   */
  public emit(event: string, data?: any): void {
    // Record in history
    this.recordEvent(event, data);

    if (this.config.debugMode) {
      console.log(`[EventBus] Emitting "${event}"`, data);
    }

    if (!this.listeners.has(event)) return;

    const listeners = [...this.listeners.get(event)!]; // Copy array to allow modification during iteration
    const listenersToRemove: EventListener[] = [];

    for (const listener of listeners) {
      try {
        // Call with bound context
        listener.callback.call(listener.context || null, data);

        // Mark once listeners for removal
        if (listener.once) {
          listenersToRemove.push(listener);
        }
      } catch (error) {
        console.error(
          `[EventBus] Error in listener for "${event}":`,
          error
        );
      }
    }

    // Remove once listeners
    if (listenersToRemove.length > 0) {
      const currentListeners = this.listeners.get(event)!;
      const remaining = currentListeners.filter(
        (l) => !listenersToRemove.includes(l)
      );
      
      if (remaining.length === 0) {
        this.listeners.delete(event);
      } else {
        this.listeners.set(event, remaining);
      }
    }

    // Handle wildcard listeners (*)
    if (event !== '*' && this.listeners.has('*')) {
      this.emit('*', { event, data });
    }
  }

  /**
   * Queue an event to be processed later (useful during updates)
   */
  public queue(event: string, data?: any): void {
    this.eventQueue.push({ event, data });
  }

  /**
   * Process all queued events
   */
  public processQueue(): void {
    if (this.isProcessingQueue || this.eventQueue.length === 0) return;

    this.isProcessingQueue = true;

    while (this.eventQueue.length > 0) {
      const queuedEvent = this.eventQueue.shift();
      if (queuedEvent) {
        this.emit(queuedEvent.event, queuedEvent.data);
      }
    }

    this.isProcessingQueue = false;
  }

  // -------------------------------------------------------------------------
  // UTILITY METHODS
  // -------------------------------------------------------------------------

  /**
   * Check if an event has any listeners
   */
  public hasListeners(event: string): boolean {
    return this.listeners.has(event) && this.listeners.get(event)!.length > 0;
  }

  /**
   * Get the number of listeners for an event
   */
  public getListenerCount(event: string): number {
    return this.listeners.has(event) ? this.listeners.get(event)!.length : 0;
  }

  /**
   * Get all registered event names
   */
  public getEventNames(): string[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * Remove all listeners for all events
   */
  public clearAll(): void {
    this.listeners.clear();
    this.eventQueue = [];
    this.eventHistory = [];
    
    if (this.config.debugMode) {
      console.log('[EventBus] Cleared all listeners and history');
    }
  }

  /**
   * Remove all listeners for a specific context (e.g., when a scene changes)
   */
  public clearContext(context: any): void {
    for (const [event, listeners] of this.listeners.entries()) {
      const filtered = listeners.filter((l) => l.context !== context);
      if (filtered.length === 0) {
        this.listeners.delete(event);
      } else {
        this.listeners.set(event, filtered);
      }
    }
  }

  // -------------------------------------------------------------------------
  // DEBUG & HISTORY
  // -------------------------------------------------------------------------

  /**
   * Record event in history for debugging
   */
  private recordEvent(event: string, data?: any): void {
    this.eventHistory.push({
      event,
      timestamp: Date.now(),
      data: this.config.debugMode ? data : undefined,
    });

    // Trim history if too large
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  /**
   * Get recent event history
   */
  public getRecentEvents(count: number = 20): Array<{ event: string; timestamp: number }> {
    return this.eventHistory.slice(-count);
  }

  /**
   * Enable or disable debug mode
   */
  public setDebugMode(enabled: boolean): void {
    this.config.debugMode = enabled;
  }

  /**
   * Create a scoped event bus (for namespacing)
   */
  public createScope(prefix: string): ScopedEventBus {
    return new ScopedEventBus(this, prefix);
  }
}

// ============================================================================
// SCOPED EVENT BUS
// ============================================================================

/**
 * Namespaced event bus for organizing events by system
 */
export class ScopedEventBus {
  private parent: EventBus;
  private prefix: string;

  constructor(parent: EventBus, prefix: string) {
    this.parent = parent;
    this.prefix = prefix;
  }

  public on(event: string, callback: EventCallback, context?: any, options?: { priority?: number; once?: boolean }): () => void {
    return this.parent.on(`${this.prefix}:${event}`, callback, context, options);
  }

  public once(event: string, callback: EventCallback, context?: any, priority?: number): () => void {
    return this.parent.once(`${this.prefix}:${event}`, callback, context, priority);
  }

  public emit(event: string, data?: any): void {
    this.parent.emit(`${this.prefix}:${event}`, data);
  }

  public off(event: string, callback?: EventCallback, context?: any): void {
    this.parent.off(`${this.prefix}:${event}`, callback, context);
  }
}

// ============================================================================
// EXPORT SINGLETON INSTANCE
// ============================================================================

export default EventBus.getInstance();
