/**
 * HealthPotion.ts - Health Pickup Item
 * 
 * Restores player health when collected.
 * Features a glowing red potion bottle with pulsing glow effect.
 * 
 * @example
 * ```typescript
 * // Create a standard health potion
 * const potion = new HealthPotion({ x: 200, y: 300 });
 * 
 * // Create a super health potion that heals more
 * const superPotion = new HealthPotion({ 
 *   x: 400, 
 *   y: 300, 
 *   healAmount: 50 
 * });
 * ```
 */

import { ItemBase, ItemConfig, ItemType } from './ItemBase';
import { ITEM } from '../../utils/Constants';

/** Default healing amount for standard potions */
const ITEM_HEAL_AMOUNT = 25;

/**
 * Extended configuration for HealthPotion items
 */
export interface HealthPotionConfig extends ItemConfig {
  /** Amount of health to restore (default: ITEM.HEAL_AMOUNT or 25) */
  healAmount?: number;
}

/**
 * Health Potion collectible item.
 * 
 * Health Potions restore HP when collected by the player.
 * They are essential for survival in difficult sections.
 * 
 * Visual features:
 * - Red bottle shape with cork
 * - Pulsing red glow effect
 * - White cross symbol indicating health
 * - Glass-like highlight
 */
export class HealthPotion extends ItemBase {
  /** Amount of health this potion restores */
  private healAmount: number;
  
  /** Current phase for glow animation */
  private glowPhase: number = 0;

  /**
   * Creates a new HealthPotion instance
   * @param config - Configuration options including optional healAmount
   */
  constructor(config: ItemConfig & { healAmount?: number }) {
    super({
      ...config,
      width: config.width || 20,
      height: config.height || 24,
      value: config.healAmount || ITEM.HEAL_AMOUNT,
    });
    this.healAmount = config.healAmount || ITEM.HEAL_AMOUNT;
  }

  /**
   * Get the item type identifier
   * @returns ItemType.HEALTH
   */
  public getType(): ItemType {
    return ItemType.HEALTH;
  }

  /**
   * Update health potion state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   * 
   * Updates glow animation phase.
   */
  public update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Update glow pulse phase (4 radians per second)
    this.glowPhase += deltaTime * 4;
  }

  /**
   * Handle health potion collection
   * @param collector - Entity that collected the potion (should have heal method)
   * 
   * Restores health to the collector.
   */
  protected onCollect(collector: any): void {
    if (collector.heal) {
      collector.heal(this.healAmount);
    }
  }

  /**
   * Render the health potion to the canvas
   * @param context - Canvas 2D rendering context
   * 
   * Renders a red potion bottle with:
   * - Pulsing red glow aura
   * - Bottle body with rounded bottom
   - Cork stopper
   * - Glass highlight
   * - White cross medical symbol
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;

    const y = this.y + this.bobOffset;
    
    // Calculate pulsing glow intensity (oscillates between 0.1 and 0.5)
    const glowIntensity = 0.3 + Math.sin(this.glowPhase) * 0.2;

    // Draw glow effect (radial gradient fading out)
    const glowGradient = context.createRadialGradient(
      this.x + this.width / 2,  // Center X
      y + this.height / 2,       // Center Y
      0,                          // Inner radius
      this.x + this.width / 2,   // Center X
      y + this.height / 2,       // Center Y
      this.width                  // Outer radius (glow size)
    );
    glowGradient.addColorStop(0, `rgba(255, 50, 50, ${glowIntensity})`);
    glowGradient.addColorStop(1, 'rgba(255, 50, 50, 0)');
    
    context.fillStyle = glowGradient;
    // Glow extends beyond bottle bounds
    context.fillRect(this.x - 10, y - 10, this.width + 20, this.height + 20);

    // Draw bottle body (custom polygon shape)
    context.fillStyle = '#ff4444'; // Red liquid color
    context.beginPath();
    context.moveTo(this.x + 4, y + this.height);           // Bottom left
    context.lineTo(this.x, y + this.height - 8);           // Bottom edge left
    context.lineTo(this.x + 2, y + 6);                     // Shoulder left
    context.lineTo(this.x + 6, y + 2);                     // Neck left
    context.lineTo(this.x + this.width - 6, y + 2);        // Neck right
    context.lineTo(this.x + this.width - 2, y + 6);        // Shoulder right
    context.lineTo(this.x + this.width, y + this.height - 8); // Bottom edge right
    context.closePath();
    context.fill();

    // Draw cork stopper
    context.fillStyle = '#8b4513'; // Brown cork color
    context.fillRect(this.x + this.width / 2 - 3, y - 2, 6, 5);

    // Draw glass highlight (gives 3D glass appearance)
    context.fillStyle = 'rgba(255, 255, 255, 0.4)';
    context.beginPath();
    context.moveTo(this.x + 3, y + this.height - 6);
    context.lineTo(this.x + 3, y + 8);
    context.lineTo(this.x + 7, y + 12);
    context.closePath();
    context.fill();

    // Draw white cross symbol (medical/health indicator)
    context.fillStyle = '#fff';
    // Vertical bar
    context.fillRect(this.x + this.width / 2 - 1, y + 10, 2, 8);
    // Horizontal bar
    context.fillRect(this.x + this.width / 2 - 4, y + 14, 8, 2);
  }
}

export default HealthPotion;
