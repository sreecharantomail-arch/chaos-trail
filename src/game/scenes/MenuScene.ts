/**
 * MenuScene.ts - Main Menu Scene
 * 
 * Displays the main game menu with navigation options.
 * This is typically the first scene players see when starting the game.
 * 
 * Features:
 * - Animated title with glow effect
 * - Background particle effects
 * - Keyboard navigation support
 * - Multiple menu options
 * - Visual selection indicator
 * 
 * Menu Options:
 * - START GAME: Begin playing
 * - SETTINGS: Configure game options
 * - CREDITS: View credits
 * - QUIT: Exit game
 * 
 * Controls:
 * - Arrow Up/Down or W/S: Navigate menu
 * - Space or Enter: Select option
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
  /** Calculated Y position for rendering */
  y: number;
}

/**
 * Main Menu Scene
 * 
 * The primary entry point for the game, displaying the title
 * and allowing players to navigate to different game modes
 * or options.
 */
export class MenuScene extends BaseScene {
  /** Array of menu options */
  private menuItems: MenuItem[] = [];
  
  /** Index of currently selected menu item */
  private selectedIndex: number = 0;
  
  /** Y position for title rendering */
  private titleY: number = 120;
  
  /** Y position where menu list starts */
  private menuStartY: number = 250;
  
  /** Vertical spacing between menu items */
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
  }> = [];

  /**
   * Initialize the menu scene
   * Sets up input handling and generates background effects
   */
  protected async onInitialize(): Promise<void> {
    this.inputManager = InputManager.getInstance();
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
      },
      {
        label: 'SETTINGS',
        action: () => this.openSettings(),
        y: 0,
      },
      {
        label: 'CREDITS',
        action: () => this.openCredits(),
        y: 0,
      },
      {
        label: 'QUIT',
        action: () => this.quitGame(),
        y: 0,
      },
    ];

    // Calculate Y positions based on start and spacing
    for (let i = 0; i < this.menuItems.length; i++) {
      this.menuItems[i].y = this.menuStartY + i * this.menuSpacing;
    }
  }

  /**
   * Generate floating particles for background ambiance
   */
  private generateBackgroundParticles(): void {
    this.particles = [];
    
    // Create 50 particles with random properties
    for (let i = 0; i < 50; i++) {
      this.particles.push({
        x: Math.random() * 960,       // Random X across screen width
        y: Math.random() * 540,        // Random Y across screen height
        vx: (Math.random() - 0.5) * 30, // Horizontal drift
        vy: -Math.random() * 50 - 20,   // Upward movement
        life: Math.random(),           // Random initial life
        size: Math.random() * 3 + 1,   // Random size 1-4px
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
      // Move particle
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      
      // Decrease life
      p.life -= deltaTime * 0.5;
      
      // Respawn particle if dead or off-screen
      if (p.life <= 0 || p.y < -10) {
        p.x = Math.random() * 960;
        p.y = 550; // Spawn at bottom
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
  }

  /**
   * Render the menu scene
   * @param context - Render context with canvas information
   * @param _time - Timing data (unused here, using animTime instead)
   */
  public render(context: RenderContext, _time: TimeData): void {
    const ctx = context.context;
    const w = context.screenWidth;
    const h = context.screenHeight;

    // Draw gradient background
    const bgGradient = ctx.createLinearGradient(0, 0, 0, h);
    bgGradient.addColorStop(0, '#0f0c29');   // Dark purple-blue
    bgGradient.addColorStop(0.5, '#302b63'); // Medium purple
    bgGradient.addColorStop(1, '#24243e');   // Dark blue
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);

    // Draw background particles
    for (const p of this.particles) {
      ctx.globalAlpha = p.life * 0.6;
      ctx.fillStyle = '#6366f1'; // Indigo color
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw animated title
    const titleScale = 1 + Math.sin(this.animTime * 2) * 0.02; // Subtle pulse
    
    ctx.save();
    ctx.translate(w / 2, this.titleY);
    ctx.scale(titleScale, titleScale);

    // Title glow effect
    ctx.shadowColor = '#6366f1';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#818cf8'; // Light indigo
    ctx.font = 'bold 64px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHAOS TRIAL', 0, 0);

    // Title text (white, no shadow)
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText('CHAOS TRIAL', 0, 0);

    ctx.restore();

    // Draw subtitle
    ctx.fillStyle = '#94a3b8'; // Slate gray
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('A Platformer Adventure', w / 2, this.titleY + 50);

    // Draw menu items
    for (let i = 0; i < this.menuItems.length; i++) {
      const item = this.menuItems[i];
      const isSelected = i === this.selectedIndex;

      // Draw selection indicator for selected item
      if (isSelected) {
        // Animated arrow
        ctx.fillStyle = '#f59e0b'; // Amber
        ctx.font = 'bold 24px "Press Start 2P", monospace';
        const arrowX = w / 2 - 140 + Math.sin(this.animTime * 5) * 5;
        ctx.fillText('▶', arrowX, item.y);

        // Highlight background
        ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
        ctx.fillRect(w / 2 - 120, item.y - 18, 240, 36);
      }

      // Draw menu item text
      ctx.fillStyle = isSelected ? '#fbbf24' : '#cbd5e1'; // Amber if selected, otherwise light gray
      ctx.font = isSelected ? 'bold 22px "Press Start 2P", monospace' : '20px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(item.label, w / 2, item.y);
    }

    // Draw version info (bottom right)
    ctx.fillStyle = '#475569'; // Dark slate
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('v1.0.0', w - 20, h - 20);

    // Draw control hints (bottom center)
    ctx.fillStyle = '#64748b'; // Slate
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ Navigate  |  Space/Enter Select', w / 2, h - 40);
  }

  /**
   * Start a new game
   * Emits event and changes game state to PLAYING
   */
  private startGame(): void {
    EventBus.emit(EVENTS.GAME_START);
    GameStateManager.changeState(GameState.PLAYING);
  }

  /**
   * Open settings menu
   * TODO: Implement settings scene transition
   */
  private openSettings(): void {
    console.log('[MenuScene] Opening settings...');
    // Would transition to settings scene
  }

  /**
   * Open credits screen
   * Changes state to CREDITS
   */
  private openCredits(): void {
    console.log('[MenuScene] Opening credits...');
    GameStateManager.changeState(GameState.CREDITS as any);
  }

  /**
   * Quit the game
   * TODO: Implement quit confirmation dialog
   */
  private quitGame(): void {
    console.log('[MenuScene] Quitting game...');
    // Would show confirmation dialog
  }

  /**
   * Get scene name for debugging
   * @returns 'MenuScene'
   */
  public getName(): string {
    return 'MenuScene';
  }
}

export default MenuScene;
