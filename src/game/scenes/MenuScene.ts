/**
 * MenuScene.ts - Main Menu Scene (Responsive Edition)
 * 
 * Displays the main game menu with navigation options.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Animated title with glow effect
 * - Background particle effects
 * - Keyboard navigation support
 * - Touch/tap navigation for mobile
 * - Responsive layout that adapts to screen size
 * - Visual selection indicator
 * - Smooth animations
 * 
 * Menu Options:
 * - START GAME: Begin playing
 * - SETTINGS: Configure game options
 * - CREDITS: View credits
 * - QUIT: Exit game
 * 
 * Controls:
 * - Desktop: Arrow Up/Down or W/S to navigate, Space/Enter to select
 * - Mobile: Tap to select, swipe up/down to navigate
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import { BaseScene } from './BaseScene';
import { RenderContext, TimeData } from '../core/Engine';
import InputManager from '../managers/InputManager';
import { GameStateManager } from '../core/GameState';
import { GameState } from '../utils/Constants';
import EventBus from '../core/EventBus';
import { EVENTS } from '../utils/Constants';

/**
 * Interface representing a single menu option
 */
interface MenuItem {
  /** Display text for this option */
  label: string;
  /** Action to perform when selected */
  action: () => void;
  /** Calculated Y position for rendering (updated on resize) */
  y: number;
  /** Icon for mobile display */
  icon?: string;
}

/**
 * Main Menu Scene
 * 
 * The primary entry point for the game, displaying the title
 * and allowing players to navigate to different game modes
 * or options. Fully responsive across all device types.
 */
export class MenuScene extends BaseScene {
  /** Array of menu options */
  private menuItems: MenuItem[] = [];
  
  /** Index of currently selected menu item */
  private selectedIndex: number = 0;
  
  /** Title position (responsive) */
  private titleY: number = 120;
  
  /** Menu start position (responsive) */
  private menuStartY: number = 280;
  
  /** Vertical spacing between menu items (responsive) */
  private menuSpacing: number = 60;
  
  /** Reference to input manager for controls */
  private inputManager: InputManager | null = null;
  
  /** Accumulated time for animations */
  private animTime: number = 0;
  
  /** Background particle effects */
  private particles: Array<{
    x: number; 
    y: number; 
    vx: number; 
    vy: number; 
    life: number; 
    size: number;
    color: string;
  }> = [];

  // Responsive sizing
  private isMobile: boolean = false;
  private isTablet: boolean = false;
  private scale: number = 1;

  // Touch navigation
  private touchStartY: number = 0;
  private lastTapTime: number = 0;

  /**
   * Initialize the menu scene
   * Sets up input handling and generates background effects
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager;
    this.setupMenuItems();
    this.generateBackgroundParticles();
  }

  /**
   * Reset state when entering the menu
   */
  protected async onEnter(): Promise<void> {
    this.selectedIndex = 0;
    this.animTime = 0;
  }

  /**
   * Set up the menu items array with labels and actions
   */
  private setupMenuItems(): void {
    this.menuItems = [
      {
        label: 'START GAME',
        action: () => this.startGame(),
        y: 0,
        icon: '▶',
      },
      {
        label: 'SETTINGS',
        action: () => this.openSettings(),
        y: 0,
        icon: '⚙',
      },
      {
        label: 'CREDITS',
        action: () => this.openCredits(),
        y: 0,
        icon: '★',
      },
      {
        label: 'QUIT',
        action: () => this.quitGame(),
        y: 0,
        icon: '✕',
      },
    ];
  }

  /**
   * Generate floating particles for background ambiance
   */
  private generateBackgroundParticles(): void {
    this.particles = [];
    
    // Create particles with random properties
    const particleCount = 60;
    const colors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd'];
    
    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: Math.random() * 960,
        y: Math.random() * 540,
        vx: (Math.random() - 0.5) * 30,
        vy: -Math.random() * 50 - 20,
        life: Math.random(),
        size: Math.random() * 3 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  /**
   * Update menu state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   */
  public update(deltaTime: number): void {
    this.animTime += deltaTime;

    // Update background particles
    for (const p of this.particles) {
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      p.life -= deltaTime * 0.5;
      
      // Respawn particle if dead or off-screen
      if (p.life <= 0 || p.y < -10) {
        p.x = Math.random() * 960;
        p.y = 550;
        p.vx = (Math.random() - 0.5) * 30;
        p.vy = -Math.random() * 50 - 20;
        p.life = 1;
      }
    }

    // Handle keyboard input for menu navigation
    if (this.inputManager) {
      // Navigate up
      if (this.inputManager.isKeyPressed('ArrowUp') || this.inputManager.isKeyPressed('KeyW')) {
        this.selectedIndex = (this.selectedIndex - 1 + this.menuItems.length) % this.menuItems.length;
      }
      
      // Navigate down
      if (this.inputManager.isKeyPressed('ArrowDown') || this.inputManager.isKeyPressed('KeyS')) {
        this.selectedIndex = (this.selectedIndex + 1) % this.menuItems.length;
      }
      
      // Select current option
      if (this.inputManager.isKeyPressed('Space') || this.inputManager.isKeyPressed('Enter')) {
        this.menuItems[this.selectedIndex].action();
      }
    }

    // Handle touch gestures for mobile navigation
    if (this.inputManager?.isTouchDeviceCheck()) {
      this.handleTouchNavigation();
    }
  }

  /**
   * Handle touch-based navigation for mobile devices
   */
  private handleTouchNavigation(): void {
    const gesture = this.inputManager?.getGestureState();
    
    if (!gesture) return;

    // Swipe up/down for navigation
    if (gesture.type === 'swipe') {
      if (gesture.direction === 'up') {
        this.selectedIndex = (this.selectedIndex + 1) % this.menuItems.length;
      } else if (gesture.direction === 'down') {
        this.selectedIndex = (this.selectedIndex - 1 + this.menuItems.length) % this.menuItems.length;
      }
    }

    // Tap to select current option
    if (gesture.type === 'tap') {
      this.menuItems[this.selectedIndex].action();
    }
  }

  /**
   * Render the menu scene with full responsive layout
   * @param context - Render context with canvas information
   * @param _time - Timing data (unused here, using animTime instead)
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.width;
    const h = context.height;

    // Update responsive flags
    this.isMobile = context.isMobile;
    this.isTablet = context.isTablet;
    this.scale = Math.min(w / 960, h / 540);

    // Calculate responsive positions
    this.calculateResponsiveLayout(w, h);

    // Draw gradient background
    this.drawBackground(ctx, w, h);

    // Draw background particles
    this.drawParticles(ctx);

    // Draw animated title
    this.drawTitle(ctx, w);

    // Draw subtitle
    this.drawSubtitle(ctx, w);

    // Draw menu items
    this.drawMenuItems(ctx, w);

    // Draw version info
    this.drawVersionInfo(ctx, w, h);

    // Draw control hints (adaptive based on device)
    this.drawControlHints(ctx, w, h);
  }

  /**
   * Calculate responsive layout positions
   */
  private calculateResponsiveLayout(w: number, h: number): void {
    if (this.isMobile) {
      this.titleY = h * 0.15;
      this.menuStartY = h * 0.35;
      this.menuSpacing = h * 0.11;
    } else if (this.isTablet) {
      this.titleY = h * 0.12;
      this.menuStartY = h * 0.32;
      this.menuSpacing = h * 0.09;
    } else {
      this.titleY = 120;
      this.menuStartY = 280;
      this.menuSpacing = 60;
    }

    // Update menu item Y positions
    for (let i = 0; i < this.menuItems.length; i++) {
      this.menuItems[i].y = this.menuStartY + i * this.menuSpacing;
    }
  }

  /**
   * Draw gradient background
   */
  private drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const bgGradient = ctx.createLinearGradient(0, 0, 0, h);
    bgGradient.addColorStop(0, '#0f0c29');
    bgGradient.addColorStop(0.5, '#302b63');
    bgGradient.addColorStop(1, '#24243e');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);
  }

  /**
   * Draw background particles
   */
  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = p.life * 0.6;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw animated title
   */
  private drawTitle(ctx: CanvasRenderingContext2D, w: number): void {
    const titleScale = 1 + Math.sin(this.animTime * 2) * 0.02;
    const fontSize = this.isMobile ? 32 : (this.isTablet ? 48 : 56);
    
    ctx.save();
    ctx.translate(w / 2, this.titleY);
    ctx.scale(titleScale, titleScale);

    // Title glow effect
    ctx.shadowColor = '#6366f1';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#818cf8';
    ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHAOS TRIAL', 0, 0);

    // Title text (white, no shadow)
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText('CHAOS TRIAL', 0, 0);

    ctx.restore();
  }

  /**
   * Draw subtitle
   */
  private drawSubtitle(ctx: CanvasRenderingContext2D, w: number): void {
    const fontSize = this.isMobile ? 10 : (this.isTablet ? 14 : 16);
    
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('A Platformer Adventure', w / 2, this.titleY + (this.isMobile ? 35 : 50));
  }

  /**
   * Draw menu items with selection indicator
   */
  private drawMenuItems(ctx: CanvasRenderingContext2D, w: number): void {
    for (let i = 0; i < this.menuItems.length; i++) {
      const item = this.menuItems[i];
      const isSelected = i === this.selectedIndex;
      
      const fontSize = this.isMobile ? 16 : (this.isTablet ? 20 : 22);
      const selectedFontSize = this.isMobile ? 18 : (this.isTablet ? 22 : 24);

      // Draw selection indicator for selected item
      if (isSelected) {
        // Animated arrow
        ctx.fillStyle = '#f59e0b';
        ctx.font = `bold ${this.isMobile ? 20 : 24}px "Press Start 2P", monospace`;
        const arrowOffset = this.isMobile ? 100 : 140;
        const arrowX = w / 2 - arrowOffset + Math.sin(this.animTime * 5) * 5;
        ctx.fillText('▶', arrowX, item.y);

        // Highlight background
        const bgWidth = this.isMobile ? w * 0.6 : 240;
        const bgHeight = this.isMobile ? 36 : 36;
        ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
        
        // Rounded rectangle for highlight
        this.roundRect(
          ctx, 
          w / 2 - bgWidth / 2, 
          item.y - bgHeight / 2, 
          bgWidth, 
          bgHeight, 
          8
        );
        ctx.fill();

        // Border for selected item
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
        ctx.lineWidth = 2;
        this.roundRect(
          ctx, 
          w / 2 - bgWidth / 2, 
          item.y - bgHeight / 2, 
          bgWidth, 
          bgHeight, 
          8
        );
        ctx.stroke();
      }

      // Draw menu item text
      ctx.fillStyle = isSelected ? '#fbbf24' : '#cbd5e1';
      ctx.font = isSelected 
        ? `bold ${selectedFontSize}px "Press Start 2P", monospace` 
        : `${fontSize}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, w / 2, item.y);
    }
  }

  /**
   * Draw version info
   */
  private drawVersionInfo(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const fontSize = this.isMobile ? 10 : 12;
    
    ctx.fillStyle = '#475569';
    ctx.font = `${fontSize}px monospace`;
    ctx.textAlign = 'right';
    ctx.fillText('v2.0.0', w - 15, h - 15);
  }

  /**
   * Draw control hints (adaptive based on input type)
   */
  private drawControlHints(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const fontSize = this.isMobile ? 9 : 14;
    
    ctx.fillStyle = '#64748b';
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';

    let hint: string;
    if (this.isMobile) {
      hint = '↑↓ Navigate  |  Tap Select';
    } else {
      hint = '↑↓ Navigate  |  Space/Enter Select';
    }
    
    ctx.fillText(hint, w / 2, h - (this.isMobile ? 30 : 40));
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
   * Start a new game
   */
  private startGame(): void {
    EventBus.emit(EVENTS.GAME_START);
    GameStateManager.changeState(GameState.PLAYING);
  }

  /**
   * Open settings menu
   */
  private openSettings(): void {
    console.log('[MenuScene] Opening settings...');
    EventBus.emit(EVENTS.SETTINGS_OPEN);
  }

  /**
   * Open credits screen
   */
  private openCredits(): void {
    console.log('[MenuScene] Opening credits...');
    GameStateManager.changeState(GameState.CREDITS as any);
  }

  /**
   * Quit the game
   */
  private quitGame(): void {
    console.log('[MenuScene] Quitting game...');
    EventBus.emit(EVENTS.GAME_QUIT);
  }

  /**
   * Get scene name for debugging
   */
  public getName(): string {
    return 'MenuScene';
  }
}

export default MenuScene;
