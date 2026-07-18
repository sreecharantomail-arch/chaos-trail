/**
 * GameState.ts - Game State Manager
 * 
 * Manages game state transitions and provides state-related utilities.
 * Implements the State pattern for clean state management.
 * 
 * Features:
 * - Type-safe state transitions
 * - State history for undo/redo
 * - Transition callbacks
 * - State validation
 * 
 * @author Chaos Trial Team
 * @version 1.0.0
 */

import { GameState as GameStateEnum } from '../utils/Constants';
import EventBus from './EventBus';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type StateTransitionCallback = (
  previousState: GameStateEnum,
  newState: GameStateEnum
) => void;

export interface GameStateConfig {
  initialState: GameStateEnum;
  enableHistory: boolean;
  maxHistorySize: number;
}

export interface GameStateData {
  currentLevel?: number;
  score?: number;
  lives?: number;
  coins?: number;
  timeElapsed?: number;
  [key: string]: any;
}

// ============================================================================
// VALID TRANSITIONS MAP
// ============================================================================

/**
 * Defines valid state transitions.
 * Format: [currentState] -> array of valid next states
 */
const VALID_TRANSITIONS: Record<GameStateEnum, GameStateEnum[]> = {
  [GameStateEnum.BOOT]: [GameStateEnum.LOADING],
  [GameStateEnum.LOADING]: [GameStateEnum.MENU],
  [GameStateEnum.MENU]: [GameStateEnum.PLAYING, GameStateEnum.CREDITS, GameStateEnum.SETTINGS],
  [GameStateEnum.PLAYING]: [GameStateEnum.PAUSED, GameStateEnum.GAME_OVER, GameStateEnum.VICTORY, GameStateEnum.TRANSITION],
  [GameStateEnum.PAUSED]: [GameStateEnum.PLAYING, GameStateEnum.MENU],
  [GameStateEnum.GAME_OVER]: [GameStateEnum.MENU, GameStateEnum.PLAYING],
  [GameStateEnum.VICTORY]: [GameStateEnum.MENU, GameStateEnum.NEXT_LEVEL, GameStateEnum.PLAYING],
  [GameStateEnum.CREDITS]: [GameStateEnum.MENU],
  [GameStateEnum.TRANSITION]: [GameStateEnum.PLAYING, GameStateEnum.VICTORY],
  // Extended states (aliases)
  [GameStateEnum.SETTINGS as any]: [GameStateEnum.MENU, GameStateEnum.PAUSED],
  [GameStateEnum.NEXT_LEVEL as any]: [GameStateEnum.PLAYING],
};

// ============================================================================
// GAME STATE CLASS
// ============================================================================

/**
 * Manages the current state of the game and handles transitions.
 */
export class GameStateManager {
  private static instance: GameStateManager | null = null;

  private currentState: GameStateEnum;
  private previousState: GameStateEnum | null = null;
  private stateHistory: GameStateEnum[] = [];
  private transitionCallbacks: Map<string, StateTransitionCallback[]> = new Map();
  private stateData: Map<GameStateEnum, GameStateData> = new Map();
  private config: GameStateConfig;
  private isTransitioning: boolean = false;

  // -------------------------------------------------------------------------
  // CONSTRUCTOR & SINGLETON
  // -------------------------------------------------------------------------

  private constructor(config: Partial<GameStateConfig> = {}) {
    this.config = {
      initialState: config.initialState ?? GameStateEnum.BOOT,
      enableHistory: config.enableHistory ?? true,
      maxHistorySize: config.maxHistorySize ?? 50,
    };

    this.currentState = this.config.initialState;
    
    if (this.config.enableHistory) {
      this.stateHistory.push(this.currentState);
    }
  }

  /**
   * Get singleton instance
   */
  public static getInstance(config?: Partial<GameStateConfig>): GameStateManager {
    if (!GameStateManager.instance) {
      GameStateManager.instance = new GameStateManager(config);
    }
    return GameStateManager.instance;
  }

  /**
   * Destroy instance (for testing)
   */
  public static destroyInstance(): void {
    GameStateManager.instance = null;
  }

  // -------------------------------------------------------------------------
  // STATE ACCESSORS
  // -------------------------------------------------------------------------

  /**
   * Get the current game state
   */
  public getCurrentState(): GameStateEnum {
    return this.currentState;
  }

  /**
   * Get the previous game state
   */
  public getPreviousState(): GameStateEnum | null {
    return this.previousState;
  }

  /**
   * Check if currently in a specific state
   */
  public isInState(state: GameStateEnum): boolean {
    return this.currentState === state;
  }

  /**
   * Check if currently in gameplay (not menu/paused/etc.)
   */
  public isPlaying(): boolean {
    return this.currentState === GameStateEnum.PLAYING;
  }

  /**
   * Check if game can accept input
   */
  public canAcceptInput(): boolean {
    return [
      GameStateEnum.PLAYING,
      GameStateEnum.PAUSED,
      GameStateEnum.MENU,
    ].includes(this.currentState);
  }

  // -------------------------------------------------------------------------
  // STATE TRANSITIONS
  // -------------------------------------------------------------------------

  /**
   * Change to a new state
   * @throws Error if transition is invalid
   */
  public async changeState(newState: GameStateEnum): Promise<void> {
    if (this.isTransitioning) {
      console.warn('[GameState] Already transitioning, ignoring request');
      return;
    }

    // Validate transition
    if (!this.isValidTransition(newState)) {
      const error = `[GameState] Invalid transition from "${this.currentState}" to "${newState}"`;
      console.error(error);
      throw new Error(error);
    }

    const oldState = this.currentState;
    this.isTransitioning = true;

    // Update state tracking
    this.previousState = oldState;
    this.currentState = newState;

    // Record in history
    if (this.config.enableHistory) {
      this.stateHistory.push(newState);
      if (this.stateHistory.length > this.config.maxHistorySize) {
        this.stateHistory.shift();
      }
    }

    // Emit event
    EventBus.emit('STATE_CHANGED', { from: oldState, to: newState });

    // Call transition callbacks
    this.invokeTransitionCallbacks(oldState, newState);

    console.log(`[GameState] ${oldState} -> ${newState}`);

    this.isTransitioning = false;
  }

  /**
   * Check if a transition is valid
   */
  public isValidTransition(targetState: GameStateEnum): boolean {
    const validTargets = VALID_TRANSITIONS[this.currentState];
    
    // Allow same state (no-op)
    if (targetState === this.currentState) return true;
    
    // Check valid transitions
    if (validTargets && validTargets.includes(targetState)) {
      return true;
    }

    // Allow reverse transition (undo)
    if (targetState === this.previousState) {
      return true;
    }

    return false;
  }

  /**
   * Go back to previous state
   */
  public async goBack(): Promise<void> {
    if (this.previousState) {
      await this.changeState(this.previousState);
    }
  }

  // -------------------------------------------------------------------------
  // CALLBACKS
  // -------------------------------------------------------------------------

  /**
   * Register callback for specific transition
   */
  public onTransition(
    from: GameStateEnum | '*',
    to: GameStateEnum | '*',
    callback: StateTransitionCallback
  ): () => void {
    const key = `${from}->${to}`;
    
    if (!this.transitionCallbacks.has(key)) {
      this.transitionCallbacks.set(key, []);
    }
    
    this.transitionCallbacks.get(key)!.push(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.transitionCallbacks.get(key);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    };
  }

  /**
   * Register callback for entering a specific state
   */
  public onEnter(state: GameStateEnum, callback: () => void): () => void {
    return this.onTransition('*', state, () => callback());
  }

  /**
   * Register callback for leaving a specific state
   */
  public onLeave(state: GameStateEnum, callback: () => void): () => void {
    return this.onTransition(state, '*', () => callback());
  }

  /**
   * Invoke matching transition callbacks
   */
  private invokeTransitionCallbacks(from: GameStateEnum, to: GameStateEnum): void {
    // Exact match
    this.invokeCallbacks(`${from}->${to}`, from, to);
    
    // Wildcard from
    this.invokeCallbacks(`*->${to}`, from, to);
    
    // Wildcard to
    this.invokeCallbacks(`${from}->*`, from, to);
    
    // Full wildcard
    this.invokeCallbacks(`*->*`, from, to);
  }

  private invokeCallbacks(
    key: string,
    from: GameStateEnum,
    to: GameStateEnum
  ): void {
    const callbacks = this.transitionCallbacks.get(key);
    if (callbacks) {
      for (const callback of callbacks) {
        try {
          callback(from, to);
        } catch (error) {
          console.error(`[GameState] Error in transition callback (${key}):`, error);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // STATE DATA
  // -------------------------------------------------------------------------

  /**
   * Store data associated with current state
   */
  public setData(data: Partial<GameStateData>): void {
    const existingData = this.stateData.get(this.currentState) || {};
    this.stateData.set(this.currentState, { ...existingData, ...data });
  }

  /**
   * Get data for current state
   */
  public getData(): GameStateData {
    return this.stateData.get(this.currentState) || {};
  }

  /**
   * Get data for specific state
   */
  public getDataForState(state: GameStateEnum): GameStateData {
    return this.stateData.get(state) || {};
  }

  /**
   * Clear data for current state
   */
  public clearData(): void {
    this.stateData.delete(this.currentState);
  }

  // -------------------------------------------------------------------------
  // HISTORY
  // -------------------------------------------------------------------------

  /**
   * Get state history
   */
  public getHistory(): GameStateEnum[] {
    return [...this.stateHistory];
  }

  /**
   * Clear history
   */
  public clearHistory(): void {
    this.stateHistory = [this.currentState];
  }

  // -------------------------------------------------------------------------
  // RESET
  // -------------------------------------------------------------------------

  /**
   * Reset to initial state
   */
  public reset(): void {
    this.currentState = this.config.initialState;
    this.previousState = null;
    this.stateHistory = [this.currentState];
    this.stateData.clear();
    this.isTransitioning = false;
    
    console.log('[GameState] Reset to initial state');
  }
}

// ============================================================================
// EXTEND GAME STATE ENUM WITH ADDITIONAL STATES
// ============================================================================

declare module '../utils/Constants' {
  interface GameStateEnum {
    SETTINGS: 'SETTINGS';
    NEXT_LEVEL: 'NEXT_LEVEL';
  }
}

// Extend the enum
(GameStateEnum as any).SETTINGS = 'SETTINGS';
(GameStateEnum as any).NEXT_LEVEL = 'NEXT_LEVEL';

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export default GameStateManager.getInstance();
