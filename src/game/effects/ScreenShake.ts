/**
 * ScreenShake.ts - Screen Shake Effect
 * 
 * Implements camera/screen shake for impacts and events.
 */

import { CAMERA } from '../utils/Constants';

export interface ShakeConfig {
  intensity: number;
  duration: number;
  decay: boolean;
  fadeOut: boolean;
}

export class ScreenShake {
  private offsetX: number = 0;
  private offsetY: number = 0;
  private currentIntensity: number = 0;
  private duration: number = 0;
  private elapsed: number = 0;
  private decay: number = CAMERA.SHAKE_DECAY;
  private isActive: boolean = false;
  private shakeStyle: 'random' | 'directional' | 'rotational' = 'random';
  private directionX: number = 0;
  private directionY: number = 0;

  /**
   * Trigger screen shake
   */
  public shake(config: Partial<ShakeConfig> = {}): void {
    this.currentIntensity = config.intensity ?? CAMERA.SHAKE_INTENSITY;
    this.duration = config.duration ?? 0.3;
    this.decay = config.decay ? CAMERA.SHAKE_DECAY : 1;
    this.elapsed = 0;
    this.isActive = true;
    this.shakeStyle = 'random';
  }

  /**
   * Trigger directional shake (for knockback effects)
   */
  public directionalShake(intensity: number, directionX: number, directionY: number, duration: number = 0.2): void {
    this.currentIntensity = intensity;
    this.duration = duration;
    this.directionX = directionX;
    this.directionY = directionY;
    this.elapsed = 0;
    this.isActive = true;
    this.shakeStyle = 'directional';
  }

  /**
   * Update shake (call each frame)
   */
  public update(deltaTime: number): void {
    if (!this.isActive) {
      this.offsetX = 0;
      this.offsetY = 0;
      return;
    }

    this.elapsed += deltaTime;

    if (this.elapsed >= this.duration) {
      this.isActive = false;
      this.offsetX = 0;
      this.offsetY = 0;
      return;
    }

    // Calculate current intensity with decay
    const progress = this.elapsed / this.duration;
    const intensity = this.currentIntensity * Math.pow(this.decay, progress * 60);

    switch (this.shakeStyle) {
      case 'random':
        this.offsetX = (Math.random() - 0.5) * 2 * intensity;
        this.offsetY = (Math.random() - 0.5) * 2 * intensity;
        break;

      case 'directional':
        const dirIntensity = intensity * (1 - progress);
        this.offsetX = this.directionX * dirIntensity + (Math.random() - 0.5) * intensity * 0.3;
        this.offsetY = this.directionY * dirIntensity + (Math.random() - 0.5) * intensity * 0.3;
        break;
    }
  }

  /**
   * Get current offset for rendering
   */
  public getOffset(): { x: number; y: number } {
    return {
      x: this.offsetX,
      y: this.offsetY,
    };
  }

  /**
   * Check if currently shaking
   */
  public getIsActive(): boolean {
    return this.isActive;
  }

  /**
   * Stop shake immediately
   */
  public stop(): void {
    this.isActive = false;
    this.offsetX = 0;
    this.offsetY = 0;
  }
}

export default ScreenShake;
