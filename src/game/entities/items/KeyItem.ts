/**
 * KeyItem.ts - Key Item
 * 
 * Collectible key used to unlock doors, gates, or secret areas.
 * Features sparkle effects and customizable colors for different key types.
 * 
 * @example
 * ```typescript
 * // Create a default golden key
 * const key = new KeyItem({ x: 300, y: 250 });
 * 
 * // Create a colored key for specific doors
 * const blueKey = new KeyItem({ 
 *   x: 500, 
 *   y: 250, 
 *   color: '#3b82f6' 
 * });
 * ```
 */

import { ItemBase, ItemConfig, ItemType } from './ItemBase';

/**
 * Extended configuration for KeyItem
 */
export interface KeyItemConfig extends ItemConfig {
  /** Color of the key (default: '#ffd700' gold) */
  color?: string;
}

/**
 * Key collectible item.
 * 
 * Keys are used to unlock specific doors, gates, or secret areas
 * throughout the game. Different colored keys may open different doors.
 * 
 * Visual features:
 * - Traditional key shape with bow, shaft, and teeth
 * - Customizable color for different key types
 * - Sparkle particle effects
 * - Colored glow aura
 * - Metallic highlight
 */
export class KeyItem extends ItemBase {
  /** Color of this key (allows for different key types) */
  private keyColor: string;
  
  /** Timer controlling sparkle effect timing */
  private sparkleTimer: number = 0;

  /**
   * Creates a new KeyItem instance
   * @param config - Configuration options including optional color
   */
  constructor(config: ItemConfig & { color?: string }) {
    super({
      ...config,
      width: config.width || 18,
      height: config.height || 28,
    });
    this.keyColor = config.color || '#ffd700'; // Default to gold
  }

  /**
   * Get the item type identifier
   * @returns ItemType.KEY
   */
  public getType(): ItemType {
    return ItemType.KEY;
  }

  /**
   * Update key state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   * 
   * Updates sparkle timer for periodic sparkle effects.
   */
  public update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Update sparkle timer (10 units per second)
    this.sparkleTimer += deltaTime * 10;
  }

  /**
   * Handle key collection
   * @param collector - Entity that collected the key (should have collectKey method)
   * 
   * Adds key to collector's inventory.
   */
  protected onCollect(collector: any): void {
    if (collector.collectKey) {
      collector.collectKey();
    }
  }

  /**
   * Render the key to the canvas
   * @param context - Canvas 2D rendering context
   * 
   * Renders a decorative key with:
   * - Random sparkle particles
   * - Colored glow matching key color
   * - Key bow (circular head with hole)
   * - Key shaft with teeth
   * - Metallic highlight
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;

    const y = this.y + this.bobOffset;

    // Draw random sparkle particles periodically
    if (Math.floor(this.sparkleTimer) % 4 === 0) {
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(
        this.x + this.width * 0.3 + Math.random() * this.width * 0.4,
        y + Math.random() * this.height,
        2, 0, Math.PI * 2
      );
      context.fill();
    }

    // Draw colored glow aura around key
    const glowGradient = context.createRadialGradient(
      this.x + this.width / 2,  // Center X
      y + this.height / 2,       // Center Y
      0,                          // Inner radius
      this.x + this.width / 2,   // Center X
      y + this.height / 2,       // Center Y
      this.width                  // Outer radius
    );
    // Use key color with alpha for glow (44 hex = ~27% opacity)
    glowGradient.addColorStop(0, `${this.keyColor}44`);
    glowGradient.addColorStop(1, `${this.keyColor}00`);
    
    context.fillStyle = glowGradient;
    // Glow extends beyond key bounds
    context.fillRect(this.x - 8, y - 8, this.width + 16, this.height + 16);

    // Set up key styling
    context.fillStyle = this.keyColor;
    context.strokeStyle = '#b8860b'; // Dark gold outline
    context.lineWidth = 1;

    // Draw key bow (the circular head of the key)
    context.beginPath();
    context.arc(this.x + 6, y + 8, 6, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    // Draw hole in key bow
    context.fillStyle = '#333'; // Dark hole
    context.beginPath();
    context.arc(this.x + 6, y + 8, 2.5, 0, Math.PI * 2);
    context.fill();

    // Draw key shaft (vertical bar)
    context.fillStyle = this.keyColor;
    context.fillRect(this.x + 9, y + 6, 3, 14);

    // Draw key teeth (notches at end of shaft)
    context.fillRect(this.x + 9, y + 16, 6, 3); // First tooth
    context.fillRect(this.x + 9, y + 20, 4, 3); // Second tooth

    // Draw metallic highlight on bow for 3D effect
    context.fillStyle = 'rgba(255, 255, 255, 0.5)';
    context.beginPath();
    context.arc(this.x + 4, y + 6, 2, 0, Math.PI * 2);
    context.fill();
  }
}

export default KeyItem;
