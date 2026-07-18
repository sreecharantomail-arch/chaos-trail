/**
 * VictoryScene.ts - Victory Scene (Responsive Edition)
 * 
 * Displays when the player successfully completes a level.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Celebration particle confetti effect
 * - Animated "LEVEL COMPLETE!" title with scale pulse
 * - Score breakdown panel (base score + time bonus)
 * - Total score display
 * - Next Level / Main Menu options
 * - Delayed stats reveal for dramatic effect
 * - Touch support for mobile navigation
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

  // Responsive state
  private isMobile: boolean = false;
  private isTablet: boolean = false;

  /**
   * Initialize the victory scene
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager;
  }

  /**
   * Enter the victory scene with completion data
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
    }, 1500);
  }

  /**
   * Generate random confetti particles for celebration effect
   */
  private generateConfetti(): void {
    this.particles = [];
    const colors = ['#ffd700', '#22c55e', '#3b82f6', '#f59e0b', '#ec4899'];

    // Create particles bursting from center
    const particleCount = this.isMobile ? 50 : 100;
    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: 480 + (Math.random() - 0.5) * 400,
        y: 270 + (Math.random() - 0.5) * 200,
        vx: (Math.random() - 0.5) * 200,
        vy: -Math.random() * 300 - 100,
        life: 1 + Math.random(),
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  /**
   * Update victory scene state each frame
   */
  public update(deltaTime: number): void {
    this.animTime += deltaTime;

    // Update confetti particles
    for (const p of this.particles) {
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      p.vy += 400 * deltaTime;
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

    // Touch/gesture support for mobile
    if (this.inputManager?.isTouchDeviceCheck() && this.showStats) {
      const gesture = this.inputManager.getGestureState();
      
      if (gesture?.type === 'swipe' && (gesture.direction === 'up' || gesture.direction === 'down')) {
        this.selectedOption = 1 - this.selectedOption;
      }
      
      if (gesture?.type === 'tap') {
        if (this.selectedOption === 0) {
          this.nextLevel();
        } else {
          this.returnToMenu();
        }
      }
    }
  }

  /**
   * Render the victory screen with responsive layout
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.width;
    const h = context.height;

    // Update responsive flags
    this.isMobile = context.isMobile;
    this.isTablet = context.isTablet;

    // Draw gradient background (green theme for victory)
    const bgGradient = ctx.createLinearGradient(0, 0, 0, h);
    bgGradient.addColorStop(0, '#064e3b');
    bgGradient.addColorStop(1, '#022c22');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);

    // Draw confetti particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, this.isMobile ? 3 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Calculate title scale animation
    const scale = 1 + Math.min(this.animTime * 0.3, 0.2) * Math.sin(this.animTime * 3);

    // Responsive title position and size
    const titleY = this.isMobile ? h * 0.22 : 140;
    const titleSize = this.isMobile ? 24 : (this.isTablet ? 42 : 52);

    // Draw "LEVEL COMPLETE!" title
    ctx.save();
    ctx.translate(w / 2, titleY);
    ctx.scale(scale, scale);

    // Title glow effect
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#4ade80';
    ctx.font = `bold ${titleSize}px "Press Start 2P", monospace`;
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
      const hintSize = this.isMobile ? 10 : 14;
      ctx.fillStyle = '#64748b';
      ctx.font = `${hintSize}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(
        this.isMobile ? 'Tap to Select' : '↑↓ Select  |  Enter Confirm',
        w / 2,
        h - (this.isMobile ? 25 : 40)
      );
    }
  }

  /**
   * Render the score statistics panel
   */
  private renderStatsPanel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const panelY = this.isMobile ? h * 0.38 : 240;
    const panelWidth = this.isMobile ? w * 0.8 : 320;
    const panelHeight = this.isMobile ? h * 0.32 : 180;

    // Panel background with rounded corners
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.roundRect(
      ctx,
      w / 2 - panelWidth / 2,
      panelY,
      panelWidth,
      panelHeight,
      10
    );
    ctx.fill();

    // Score breakdown text
    const statSize = this.isMobile ? 12 : 18;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `${statSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';

    const lineSpacing = this.isMobile ? 26 : 35;
    ctx.fillText(`Score: ${this.score}`, w / 2, panelY + lineSpacing);
    ctx.fillText(`Time Bonus: +${this.timeBonus}`, w / 2, panelY + lineSpacing * 2);

    // Divider line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 2 - (this.isMobile ? panelWidth * 0.4 : 120), panelY + lineSpacing * 2.6);
    ctx.lineTo(w / 2 + (this.isMobile ? panelWidth * 0.4 : 120), panelY + lineSpacing * 2.6);
    ctx.stroke();

    // Total score (highlighted)
    const totalSize = this.isMobile ? 16 : 24;
    ctx.fillStyle = '#ffd700';
    ctx.font = `bold ${totalSize}px "Press Start 2P", monospace`;
    ctx.fillText(`TOTAL: ${this.totalScore}`, w / 2, panelY + lineSpacing * 3.3);

    // Menu options
    const options = ['NEXT LEVEL', 'MAIN MENU'];
    const optionY = panelY + panelHeight - (this.isMobile ? 35 : 40);
    const optionSpacing = this.isMobile ? panelWidth * 0.45 : 130;

    for (let i = 0; i < options.length; i++) {
      const isSelected = i === this.selectedOption;
      const optionX = w / 2 - optionSpacing / 2 + i * optionSpacing;
      const fontSize = this.isMobile ? 11 : (isSelected ? 18 : 16);

      if (isSelected) {
        // Selection indicator
        ctx.fillStyle = '#4ade80';
        ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
        
        if (this.isMobile) {
          // Highlight background on mobile
          ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
          this.roundRect(ctx, optionX - 45, optionY - 14, 90, 28, 6);
          ctx.fill();
          
          ctx.fillStyle = '#4ade80';
          ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
          ctx.fillText('▶ ', optionX - 38, optionY);
        } else {
          ctx.fillText('▶ ', optionX - 70, optionY);
        }
      } else {
        ctx.fillStyle = '#94a3b8';
      }

      // Option text
      ctx.font = `${fontSize}px "Press Start 2P", monospace`;
      ctx.fillText(options[i], this.isMobile ? optionX : optionX + (i === 0 ? -20 : 20), optionY);
    }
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
   * Proceed to the next level
   */
  private nextLevel(): void {
    EventBus.emit(EVENTS.NEXT_LEVEL_REQUEST);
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
    return 'VictoryScene';
  }
}

// Extend EventsType interface with victory-specific events
declare module '../utils/Constants' {
  interface EventsType {
    NEXT_LEVEL_REQUEST: 'NEXT_LEVEL_REQUEST';
    GAME_RESTART: 'GAME_RESTART';
  }
}
(EVENTS as any).NEXT_LEVEL_REQUEST = 'NEXT_LEVEL_REQUEST';
(EVENTS as any).GAME_RESTART = 'GAME_RESTART';

export default VictoryScene;
