/**
 * CameraSystem.ts - Camera System
 * 
 * Manages camera following, smoothing, and bounds.
 */

import { CAMERA } from '../utils/Constants';
import { MathHelper } from '../utils/MathHelper';

export interface CameraBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface CameraTarget {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export class CameraSystem {
  private x: number = 0;
  private y: number = 0;
  private target: CameraTarget | null = null;
  private bounds: CameraBounds | null = null;
  
  private smoothing: number = CAMERA.SMOOTHING;
  private lookAheadDistance: number = CAMERA.LOOK_AHEAD_DISTANCE;
  private deadzoneX: number = CAMERA.DEADZONE_X;
  private deadzoneY: number = CAMERA.DEADZONE_Y;
  
  private viewportWidth: number = 960;
  private viewportHeight: number = 540;

  /**
   * Set camera target to follow
   */
  public setTarget(target: CameraTarget): void {
    this.target = target;
  }

  /**
   * Set camera movement bounds
   */
  public setBounds(minX: number, minY: number, maxX: number, maxY: number): void {
    this.bounds = { minX, minY, maxX, maxY };
  }

  /**
   * Set viewport dimensions
   */
  public setViewport(width: number, height: number): void {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  /**
   * Update camera position (call each frame)
   */
  public update(deltaTime: number): void {
    if (!this.target) return;

    const targetCenterX = this.target.x + (this.target.width || 0) / 2;
    const targetCenterY = this.target.y + (this.target.height || 0) / 2;

    // Desired camera center (target position)
    let desiredX = targetCenterX - this.viewportWidth / 2;
    let desiredY = targetCenterY - this.viewportHeight / 2;

    // Apply look-ahead based on velocity (would need access to velocity)
    // For now, just smooth follow

    // Smooth interpolation
    this.x = MathHelper.lerp(this.x, desiredX, this.smoothing);
    this.y = MathHelper.lerp(this.y, desiredY, this.smoothing);

    // Clamp to bounds
    if (this.bounds) {
      this.x = MathHelper.clamp(this.x, this.bounds.minX, this.bounds.maxX - this.viewportWidth);
      this.y = MathHelper.clamp(this.y, this.bounds.minY, this.bounds.maxY - this.viewportHeight);
    }
  }

  /**
   * Get camera position
   */
  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  /**
   * Get camera bounds in world space
   */
  public getWorldBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.viewportWidth,
      height: this.viewportHeight,
    };
  }

  /**
   * Check if point is visible on screen
   */
  public isVisible(worldX: number, worldY: number, margin: number = 0): boolean {
    return (
      worldX >= this.x - margin &&
      worldX <= this.x + this.viewportWidth + margin &&
      worldY >= this.y - margin &&
      worldY <= this.y + this.viewportHeight + margin
    );
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  public screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: screenX + this.x,
      y: screenY + this.y,
    };
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  public worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
    return {
      x: worldX - this.x,
      y: worldY - this.y,
    };
  }

  /**
   * Reset camera to origin
   */
  public reset(): void {
    this.x = 0;
    this.y = 0;
  }

  /**
   * Snap camera to position immediately
   */
  public snapTo(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }
}

export default CameraSystem;
