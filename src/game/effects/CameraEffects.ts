/**
 * CameraEffects.ts - Camera Visual Effects
 * 
 * Handles zoom, flash, and other camera-based effects.
 */

export class CameraEffects {
  private zoom: number = 1;
  private targetZoom: number = 1;
  private zoomSpeed: number = 5;
  
  private flashOpacity: number = 0;
  private flashColor: string = '#ffffff';
  private fadeOpacity: number = 0;
  private fadeColor: string = '#000000';
  
  private vignetteIntensity: number = 0;

  /**
   * Zoom camera to target
   */
  public zoomTo(target: number, speed: number = 5): void {
    this.targetZoom = target;
    this.zoomSpeed = speed;
  }

  /**
   * Reset zoom to normal
   */
  public resetZoom(speed: number = 5): void {
    this.targetZoom = 1;
    this.zoomSpeed = speed;
  }

  /**
   * Update zoom interpolation
   */
  public updateZoom(deltaTime: number): void {
    const diff = this.targetZoom - this.zoom;
    this.zoom += diff * this.zoomSpeed * deltaTime;
  }

  /**
   * Get current zoom level
   */
  public getZoom(): number {
    return this.zoom;
  }

  /**
   * Flash screen white (for damage, etc.)
   */
  public flash(color: string = '#ffffff', duration: number = 0.1): void {
    this.flashColor = color;
    this.flashOpacity = 1;
    
    // Auto-fade
    setTimeout(() => {
      const fade = setInterval(() => {
        this.flashOpacity -= 0.05;
        if (this.flashOpacity <= 0) {
          this.flashOpacity = 0;
          clearInterval(fade);
        }
      }, duration * 1000 / 20);
    }, 0);
  }

  /**
   * Fade screen to black (or other color)
   */
  public fadeIn(color: string = '#000000', callback?: () => void): void {
    this.fadeColor = color;
    this.fadeOpacity = 1;
    
    const fade = setInterval(() => {
      this.fadeOpacity -= 0.02;
      if (this.fadeOpacity <= 0) {
        this.fadeOpacity = 0;
        clearInterval(fade);
        callback?.();
      }
    }, 16);
  }

  /**
   * Fade out from black
   */
  public fadeOut(color: string = '#000000', callback?: () => void): void {
    this.fadeColor = color;
    this.fadeOpacity = 0;
    
    const fade = setInterval(() => {
      this.fadeOpacity += 0.02;
      if (this.fadeOpacity >= 1) {
        this.fadeOpacity = 1;
        clearInterval(fade);
        callback?.();
      }
    }, 16);
  }

  /**
   * Set vignette intensity (0-1)
   */
  public setVignette(intensity: number): void {
    this.vignetteIntensity = Math.max(0, Math.min(1, intensity));
  }

  /**
   * Render all effects (call after main render)
   */
  public renderEffects(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Flash effect
    if (this.flashOpacity > 0) {
      ctx.globalAlpha = this.flashOpacity;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // Fade effect
    if (this.fadeOpacity > 0) {
      ctx.globalAlpha = this.fadeOpacity;
      ctx.fillStyle = this.fadeColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // Vignette
    if (this.vignetteIntensity > 0) {
      const gradient = ctx.createRadialGradient(
        width / 2, height / 2, height * 0.3,
        width / 2, height / 2, height * 0.8
      );
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(1, `rgba(0, 0, 0, ${this.vignetteIntensity})`);
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
  }
}

export default CameraEffects;
