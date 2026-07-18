/**
 * GameOverScene.ts - Game Over Scene
 * 
 * Displays when the player dies or fails the level.
 * Shows final statistics and options to retry or return to menu.
 * 
 * Features:
 * - Dramatic "GAME OVER" text with shake effect
 * - Red vignette overlay for atmosphere
 * - Final score and coin display
 * - Retry / Main Menu options
 * - Animated selection indicator
 * 
 * Controls:
 * - Arrow Up/Down: Select option
 * - Space/Enter: Confirm selection
 */

import { BaseScene } from './BaseScene';
import { RenderContext, TimeData } from '../core/Engine';
import InputManager from '../managers/InputManager';
import { GameStateManager } from '../core/GameState';
import { GameState } from '../utils/Constants';
import EventBus from '../core/EventBus';
import { EVENTS } from '../utils/Constants';

/**
 * Game Over Scene
 * 
 * Displayed when the player loses all health or otherwise fails.
 * Provides options to retry the level or return to main menu.
 */
export class GameOverScene extends BaseScene {
  /** Reference to input manager for controls */
  private inputManager!: InputManager;
  
  /** Currently selected menu option index (0 or 1) */
  private selectedOption: number = 0;
  
  /** Accumulated time for animations */
  private animTime: number = 0;
  
  /** Final score to display */
  private finalScore: number = 0;
  
  /** Final coin count to display */
  private finalCoins: number = 0;

  /**
   * Initialize the game over scene
   * Sets up input handling
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager.getInstance();
  }

  /**
   * Enter the game over scene with run data
   * @param data - Optional data containing score and coins
   */
  protected async onEnter(data?: any): Promise<void> {
    this.selectedOption = 0;
    this.animTime = 0;
    this.finalScore = data?.score || 0;
    this.finalCoins = data?.coins || 0;
  }

  /**
   * Update game over scene state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    this.animTime += deltaTime;

    // Handle keyboard input
    if (this.inputManager) {
      // Toggle between options
      if (this.inputManager.isKeyPressed('ArrowUp') || this.inputManager.isKeyPressed('ArrowDown')) {
        this.selectedOption = 1 - this.selectedOption; // Toggle between 0 and 1
      }

      // Confirm selection
      if (this.inputManager.isKeyPressed('Space') || this.inputManager.isKeyPressed('Enter')) {
        if (this.selectedOption === 0) {
          this.retry();
        } else {
          this.returnToMenu();
        }
      }
    }
  }

  /**
   * Render the game over screen
   * @param context - Render context with canvas information
   * @param _time - Timing data (unused, using animTime)
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.screenWidth;
    const h = context.screenHeight;

    // Dark background overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, w, h);

    // Red vignette effect for dramatic atmosphere
    const vignette = ctx.createRadialGradient(
      w / 2, h / 2, h * 0.3,  // Inner circle (center)
      w / 2, h / 2, h * 0.8   // Outer circle (edges)
    );
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, 'rgba(127, 29, 29, 0.4)'); // Dark red at edges
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Calculate shake intensity (decays over time)
    const shakeIntensity = Math.max(0, 5 - this.animTime);
    const shakeX = (Math.random() - 0.5) * shakeIntensity;
    const shakeY = (Math.random() - 0.5) * shakeIntensity;

    // Draw "GAME OVER" title with shake effect
    ctx.save();
    ctx.translate(w / 2 + shakeX, 150 + shakeY);

    // Glow effect
    ctx.shadowColor = '#dc2626'; // Red glow
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ef4444'; // Bright red
    ctx.font = 'bold 56px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', 0, 0);

    // Solid white text on top
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText('GAME OVER', 0, 0);

    ctx.restore();

    // Draw final statistics
    ctx.fillStyle = '#94a3b8'; // Slate gray
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Final Score: ${this.finalScore}`, w / 2, 250);
    ctx.fillText(`Coins: ${this.finalCoins}`, w / 2, 285);

    // Draw menu options
    const options = ['RETRY', 'MAIN MENU'];
    const startY = 360;

    for (let i = 0; i < options.length; i++) {
      const isSelected = i === this.selectedOption;
      const y = startY + i * 55;

      if (isSelected) {
        // Selection highlight background
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fillRect(w / 2 - 100, y - 22, 200, 44);

        // Selection arrow indicator
        ctx.fillStyle = '#f87171'; // Light red
        ctx.font = 'bold 22px "Press Start 2P", monospace';
        ctx.fillText('▶', w / 2 - 80, y);
      } else {
        // Unselected option styling
        ctx.fillStyle = '#9ca3af'; // Gray
        ctx.font = '20px "Press Start 2P", monospace';
      }

      // Option text
      ctx.fillText(options[i], w / 2, y);
    }

    // Control hints at bottom
    ctx.fillStyle = '#64748b'; // Slate
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ Select  |  Enter Confirm', w / 2, h - 50);
  }

  /**
   * Restart the current level
   * Emits restart event and changes state to PLAYING
   */
  private retry(): void {
    EventBus.emit(EVENTS.GAME_RESTART);
    GameStateManager.changeState(GameState.PLAYING);
  }

  /**
   * Return to the main menu
   * Changes state to MENU
   */
  private returnToMenu(): void {
    GameStateManager.changeState(GameState.MENU);
  }

  /**
   * Get scene name for debugging
   * @returns 'GameOverScene'
   */
  public getName(): string {
    return 'GameOverScene';
  }
}

export default GameOverScene;
