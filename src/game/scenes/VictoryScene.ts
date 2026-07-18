/**
 * VictoryScene.ts - Victory Scene
 * 
 * Displays when the player successfully completes a level.
 * Shows celebration effects, score breakdown, and progression options.
 * 
 * Features:
 * - Celebration particle confetti effect
 * - Animated "LEVEL COMPLETE!" title with scale pulse
 * - Score breakdown panel (base score + time bonus)
 * - Total score display
 * - Next Level / Main Menu options
 * - Delayed stats reveal for dramatic effect
 * 
 * Controls:
 * - Arrow Up/Down: Select option (after delay)
 * - Space/Enter: Confirm selection (after delay)
 */

import { BaseScene } from './BaseScene';
import { RenderContext, TimeData } from '../core/Engine';
import InputManager from '../managers/InputManager';
import { GameStateManager } from '../core/GameState';
import { GameState } from '../utils/Constants';
import EventBus from '../core/EventBus';
import { EVENTS } from '../utils/Constants';

/**
 * Particle data structure for celebration confetti
 */
interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

/**
 * Victory Scene
 * 
 * Displayed upon successful level completion.
 * Celebrates player achievement and shows performance summary.
 */
export class VictoryScene extends BaseScene {
  /** Reference to input manager for controls */
  private inputManager!: InputManager;
  
  /** Currently selected menu option index */
  private selectedOption: number = 0;
  
  /** Accumulated time for animations */
  private animTime: number = 0;
  
  /** Base score earned during level */
  private score: number = 0;
  
  /** Coins collected during level */
  private coins: number = 0;
  
  /** Time bonus awarded */
  private timeBonus: number = 0;
  
  /** Calculated total score */
  private totalScore: number = 0;
  
  /** Whether stats panel is visible (delayed reveal) */
  private showStats: boolean = false;
  
  /** Celebration confetti particles */
  private particles: ConfettiParticle[] = [];

  /**
   * Initialize the victory scene
   * Sets up input handling
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager.getInstance();
  }

  /**
   * Enter the victory scene with completion data
   * @param data - Optional data containing score, coins, timeBonus
   */
  protected async onEnter(data?: any): Promise<void> {
    this.selectedOption = 0;
    this.animTime = 0;
    this.showStats = false;
    
    // Extract completion data
    this.score = data?.score || 0;
    this.coins = data?.coins || 0;
    this.timeBonus = data?.timeBonus || 0;
    this.totalScore = this.score + this.timeBonus;

    // Generate celebration confetti particles
    this.generateConfetti();

    // Delay showing stats for dramatic effect
    setTimeout(() => {
      this.showStats = true;
    }, 1500); // 1.5 second delay
  }

  /**
   * Generate random confetti particles for celebration effect
   */
  private generateConfetti(): void {
    this.particles = [];
    const colors = ['#ffd700', '#22c55e', '#3b82f6', '#f59e0b', '#ec4899'];

    // Create 100 particles bursting from center
    for (let i = 0; i < 100; i++) {
      this.particles.push({
        x: 480 + (Math.random() - 0.5) * 400, // Spread across center area
        y: 270 + (Math.random() - 0.5) * 200,
        vx: (Math.random() - 0.5) * 200,       // Horizontal velocity
        vy: -Math.random() * 300 - 100,         // Upward burst
        life: 1 + Math.random(),                // Random lifetime
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  /**
   * Update victory scene state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    this.animTime += deltaTime;

    // Update confetti particles
    for (const p of this.particles) {
      // Apply velocity
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      
      // Apply gravity
      p.vy += 400 * deltaTime;
      
      // Decrease lifetime
      p.life -= deltaTime * 0.5;
    }

    // Remove dead particles
    this.particles = this.particles.filter(p => p.life > 0);

    // Handle input only after stats are revealed
    if (this.inputManager && this.showStats) {
      // Toggle between options
      if (this.inputManager.isKeyPressed('ArrowUp') || this.inputManager.isKeyPressed('ArrowDown')) {
        this.selectedOption = 1 - this.selectedOption;
      }

      // Confirm selection
      if (this.inputManager.isKeyPressed('Space') || this.inputManager.isKeyPressed('Enter')) {
        if (this.selectedOption === 0) {
          this.nextLevel();
        } else {
          this.returnToMenu();
        }
      }
    }
  }

  /**
   * Render the victory screen
   * @param context - Render context with canvas information
   * @param _time - Timing data (unused, using animTime)
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.screenWidth;
    const h = context.screenHeight;

    // Draw gradient background (green theme for victory)
    const bgGradient = ctx.createLinearGradient(0, 0, 0, h);
    bgGradient.addColorStop(0, '#064e3b');   // Dark green
    bgGradient.addColorStop(1, '#022c22');   // Very dark green
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);

    // Draw confetti particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Calculate title scale animation (grows then pulses)
    const scale = 1 + Math.min(this.animTime * 0.3, 0.2) * Math.sin(this.animTime * 3);

    // Draw "LEVEL COMPLETE!" title
    ctx.save();
    ctx.translate(w / 2, 140);
    ctx.scale(scale, scale);

    // Title glow effect
    ctx.shadowColor = '#22c55e'; // Green glow
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#4ade80'; // Light green
    ctx.font = 'bold 52px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL COMPLETE!', 0, 0);

    // Solid white text
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText('LEVEL COMPLETE!', 0, 0);

    ctx.restore();

    // Draw stats panel (after delay)
    if (this.showStats) {
      this.renderStatsPanel(ctx, w, h);
    }

    // Draw control hints (after delay)
    if (this.showStats) {
      ctx.fillStyle = '#64748b'; // Slate
      ctx.font = '14px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('↑↓ Select  |  Enter Confirm', w / 2, h - 40);
    }
  }

  /**
   * Render the score statistics panel
   * @param ctx - Canvas 2D context
   * @param w - Screen width
   * @param h - Screen height
   */
  private renderStatsPanel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const panelY = 240;

    // Panel background with rounded corners
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.roundRect(w / 2 - 160, panelY - 20, 320, 180, 10);
    ctx.fill();

    // Score breakdown text
    ctx.fillStyle = '#e2e8f0'; // Light slate
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.textAlign = 'center';

    ctx.fillText(`Score: ${this.score}`, w / 2, panelY + 20);
    ctx.fillText(`Time Bonus: +${this.timeBonus}`, w / 2, panelY + 55);

    // Divider line
    ctx.strokeStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 120, panelY + 75);
    ctx.lineTo(w / 2 + 120, panelY + 75);
    ctx.stroke();

    // Total score (highlighted)
    ctx.fillStyle = '#ffd700'; // Gold
    ctx.font = 'bold 24px "Press Start 2P", monospace';
    ctx.fillText(`TOTAL: ${this.totalScore}`, w / 2, panelY + 115);

    // Menu options
    const options = ['NEXT LEVEL', 'MAIN MENU'];
    const optionY = panelY + 155;

    for (let i = 0; i < options.length; i++) {
      const isSelected = i === this.selectedOption;

      if (isSelected) {
        // Selection indicator
        ctx.fillStyle = '#4ade80'; // Green
        ctx.font = 'bold 18px "Press Start 2P", monospace';
        ctx.fillText('▶ ', w / 2 - 70 + i * 130, optionY);
      } else {
        // Unselected styling
        ctx.fillStyle = '#94a3b8'; // Slate
        ctx.font = '16px "Press Start 2P", monospace';
      }

      // Option text (positioned based on index)
      ctx.fillText(options[i], w / 2 + (i === 0 ? -20 : 20), optionY);
    }
  }

  /**
   * Proceed to the next level
   * Emits next level request event and changes state to PLAYING
   */
  private nextLevel(): void {
    EventBus.emit(EVENTS.NEXT_LEVEL_REQUEST);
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
   * @returns 'VictoryScene'
   */
  public getName(): string {
    return 'VictoryScene';
  }
}

// Extend EventsType interface with victory-specific events
declare module '../utils/Constants' {
  interface EventsType {
    NEXT_LEVEL_REQUEST: 'NEXT_LEVEL_REQUEST';
  }
}

// Register additional event constant
(EVENTS as any).NEXT_LEVEL_REQUEST = 'NEXT_LEVEL_REQUEST';

export default VictoryScene;
