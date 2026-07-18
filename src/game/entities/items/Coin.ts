/**
 * Coin.ts - Coin Item
 * 
 * Basic currency collectible that adds to the player's coin count.
 * Features a spinning/rotating animation to simulate 3D appearance.
 * 
 * @example
 * ```typescript
 * // Create a coin at position (100, 200)
 * const coin = new Coin({ x: 100, y: 200 });
 * 
 * // Create a high-value coin
 * const goldCoin = new Coin({ x: 150, y: 200, value: 50 });
 * ```
 */

import { ItemBase, ItemConfig, ItemType } from './ItemBase';
import { ITEM } from '../../utils/Constants';

/** Default value for standard coins */
const ITEM_COIN_VALUE = 10;

/**
 * Coin collectible item.
 * 
 * Coins are the primary currency in Chaos Trial, used for:
 * - Score calculation
 * - Potential shop purchases
 * - Achievement tracking
 * 
 * Visual features:
 * - Golden gradient coloring
 * - Spinning/rotation animation simulating 3D
 * - Shine highlight effect
 * - Dollar sign symbol
 */
export class Coin extends ItemBase {
  /** Current rotation angle for spin animation (radians) */
  private rotation: number = 0;

  /**
   * Creates a new Coin instance
   * @param config - Configuration options for the coin
   */
  constructor(config: ItemConfig) {
    super({
      ...config,
      width: config.width || 16,
      height: config.height || 16,
      value: config.value || ITEM_COIN_VALUE,
    });
  }

  /**
   * Get the item type identifier
   * @returns ItemType.COIN
   */
  public getType(): ItemType {
    return ItemType.COIN;
  }

  /**
   * Update coin state each frame
   * @param deltaTime - Time elapsed since last frame in seconds
   * 
   * Updates rotation animation for spinning effect.
   */
  public update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Rotate coin (5 radians per second)
    this.rotation += deltaTime * 5;
    
    // Keep rotation in reasonable range to prevent precision issues
    if (this.rotation > Math.PI * 2) {
      this.rotation -= Math.PI * 2;
    }
  }

  /**
   * Handle coin collection
   * @param collector - Entity that collected the coin (should have collectCoin method)
   * 
   * Adds coin value to collector's coin count.
   */
  protected onCollect(collector: any): void {
    if (collector.collectCoin) {
      collector.collectCoin(this.value);
    }
  }

  /**
   * Render the coin to the canvas
   * @param context - Canvas 2D rendering context
   * 
   * Renders a spinning golden coin with:
   * - Radial gradient for 3D appearance
   * - Scale transform based on rotation for spinning effect
   * - Shine highlight
   * - Dollar sign symbol (visible when facing forward enough)
   */
  public render(context: CanvasRenderingContext2D): void {
    if (!this.isActive) return;

    const centerY = this.y + this.bobOffset + this.height / 2;
    
    // Calculate horizontal scale based on rotation for 3D spinning effect
    // cos(rotation) gives us -1 to 1, abs makes it 0 to 1
    const scaleX = Math.abs(Math.cos(this.rotation));

    context.save();
    
    // Move to coin center for rotation/scaling
    context.translate(this.x + this.width / 2, centerY);
    
    // Apply horizontal scale for spinning effect
    context.scale(scaleX, 1);

    // Draw coin body with radial gradient
    const gradient = context.createRadialGradient(
      0, 0, 0,           // Inner circle center
      0, 0, this.width / 2  // Outer circle
    );
    gradient.addColorStop(0, '#ffd700');   // Bright gold center
    gradient.addColorStop(0.7, '#ffb300'); // Golden middle
    gradient.addColorStop(1, '#ff8c00');   // Darker orange edge

    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, this.width / 2, 0, Math.PI * 2);
    context.fill();

    // Add shine highlight (only visible when coin is facing forward)
    if (scaleX > 0.3) {
      context.fillStyle = 'rgba(255, 255, 255, 0.6)';
      context.beginPath();
      context.arc(-2, -2, 3, 0, Math.PI * 2); // Top-left shine spot
      context.fill();
    }

    // Draw dollar sign symbol (only when coin face is visible)
    if (scaleX > 0.5) {
      context.fillStyle = '#b8860b'; // Dark gold for contrast
      context.font = 'bold 10px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('$', 0, 1);
    }

    context.restore();
  }
}

export default Coin;
