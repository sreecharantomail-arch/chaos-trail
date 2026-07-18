/**
 * GameOverScene.ts - Game Over Scene (Responsive Edition)
 * 
 * Displays when the player dies or fails the level.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Dramatic "GAME OVER" text with shake effect
 * - Red vignette overlay for atmosphere
 * - Final score and coin display
 * - Retry / Main Menu options
 * - Animated selection indicator
 * - Touch support for mobile navigation
 * 
 * Controls:
 * - Desktop: Arrow Up/Down to select, Space/Enter to confirm
 * - Mobile: Tap to select option, swipe up/down to navigate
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

  // Responsive state
  private isMobile: boolean = false;
  private isTablet: boolean = false;
  private scale: number = 1;

  /**
   * Initialize the game over scene
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager;
  }

  /**
   * Enter the game over scene with run data
   */
  protected async onEnter(data?: any): Promise<void> {
    this.selectedOption = 0;
    this.animTime = 0;
    this.finalScore = data?.score || 0;
    this.finalCoins = data?.coins || 0;
  }

  /**
   * Update game over scene state each frame
   */
  public update(deltaTime: number): void {
    this.animTime += deltaTime;

    // Handle keyboard input
    if (this.inputManager) {
      // Toggle between options
      if (this.inputManager.isKeyPressed('ArrowUp') || this.inputManager.isKeyPressed('ArrowDown')) {
        this.selectedOption = 1 - this.selectedOption;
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

    // Handle touch/gesture input for mobile
    if (this.inputManager?.isTouchDeviceCheck()) {
      const gesture = this.inputManager.getGestureState();
      
      if (gesture?.type === 'swipe' && (gesture.direction === 'up' || gesture.direction === 'down')) {
        this.selectedOption = 1 - this.selectedOption;
      }
      
      if (gesture?.type === 'tap') {
        if (this.selectedOption === 0) {
          this.retry();
        } else {
          this.returnToMenu();
        }
      }
    }
  }

  /**
   * Render the game over screen with responsive layout
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.width;
    const h = context.height;

    // Update responsive flags
    this.isMobile = context.isMobile;
    this.isTablet = context.isTablet;
    this.scale = Math.min(w / 960, h / 540);

    // Dark background overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, w, h);

    // Red vignette effect for dramatic atmosphere
    const vignette = ctx.createRadialGradient(
      w / 2, h / 2, h * 0.3,
      w / 2, h / 2, h * 0.8
    );
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, 'rgba(127, 29, 29, 0.4)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Calculate shake intensity (decays over time)
    const shakeIntensity = Math.max(0, 5 - this.animTime);
    const shakeX = (Math.random() - 0.5) * shakeIntensity;
    const shakeY = (Math.random() - 0.5) * shakeIntensity;

    // Responsive positions
    const titleY = this.isMobile ? h * 0.25 : 150;
    const statsY = this.isMobile ? h * 0.42 : 250;
    const optionsStartY = this.isMobile ? h * 0.62 : 360;
    const optionSpacing = this.isMobile ? h * 0.09 : 55;

    // Draw "GAME OVER" title with shake effect
    ctx.save();
    ctx.translate(w / 2 + shakeX, titleY + shakeY);

    const titleSize = this.isMobile ? 28 : (this.isTablet ? 44 : 56);

    // Glow effect
    ctx.shadowColor = '#dc2626';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ef4444';
    ctx.font = `bold ${titleSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', 0, 0);

    // Solid white text on top
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText('GAME OVER', 0, 0);

    ctx.restore();

    // Draw final statistics
    const statSize = this.isMobile ? 12 : 18;
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${statSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`Final Score: ${this.finalScore}`, w / 2, statsY);
    ctx.fillText(`Coins: ${this.finalCoins}`, w / 2, statsY + (this.isMobile ? 28 : 35));

    // Draw menu options
    const options = ['RETRY', 'MAIN MENU'];

    for (let i = 0; i < options.length; i++) {
      const isSelected = i === this.selectedOption;
      const y = optionsStartY + i * optionSpacing;
      const fontSize = this.isMobile ? 16 : (isSelected ? 22 : 20);

      if (isSelected) {
        // Selection highlight background
        const bgWidth = this.isMobile ? w * 0.5 : 200;
        const bgHeight = this.isMobile ? 36 : 44;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        
        // Rounded rectangle
        this.roundRect(ctx, w / 2 - bgWidth / 2, y - bgHeight / 2, bgWidth, bgHeight, 8);
        ctx.fill();

        // Selection arrow indicator
        ctx.fillStyle = '#f87171';
        ctx.font = `bold ${this.isMobile ? 18 : 22}px "Press Start 2P", monospace`;
        const arrowOffset = this.isMobile ? bgWidth / 2 + 15 : 80;
        ctx.fillText('▶', w / 2 - arrowOffset, y);
      } else {
        ctx.fillStyle = '#9ca3af';
      }

      // Option text
      ctx.font = `${fontSize}px "Press Start 2P", monospace`;
      ctx.fillText(options[i], w / 2, y);
    }

    // Control hints at bottom (adaptive)
    const hintSize = this.isMobile ? 10 : 14;
    ctx.fillStyle = '#64748b';
    ctx.font = `${hintSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(
      this.isMobile ? 'Tap to Select' : '↑↓ Select  |  Enter Confirm',
      w / 2,
      h - (this.isMobile ? 30 : 50)
    );
  }

  /**
   * Helper to draw rounded rectangle
   */
  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Restart the current level
   */
  private retry(): void {
    EventBus.emit(EVENTS.GAME_RESTART);
    GameStateManager.changeState(GameState.PLAYING);
  }

  /**
   * Return to the main menu
   */
  private returnToMenu(): void {
    GameStateManager.changeState(GameState.MENU);
  }

  /**
   * Get scene name for debugging
   */
  public getName(): string {
    return 'GameOverScene';
  }
}

export default GameOverScene;
