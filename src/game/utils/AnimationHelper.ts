/**
 * AnimationHelper.ts - Animation Utilities
 * 
 * Helpers for sprite animations, tweening, and timing.
 */

export interface AnimationFrame {
  sourceX: number;
  sourceY: number;
  sourceWidth: number;
  sourceHeight: number;
  duration: number;
}

export interface AnimationDefinition {
  name: string;
  frames: AnimationFrame[];
  frameRate: number;
  loop: boolean;
  pingPong: boolean;
}

export interface SpriteSheetConfig {
  image: HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  animations: Record<string, AnimationDefinition>;
}

export class AnimationHelper {
  /**
   * Create animation frames from spritesheet grid
   */
  static createFramesFromGrid(
    startColumn: number,
    startRow: number,
    frameCount: number,
    frameWidth: number,
    frameHeight: number,
    columns: number
  ): AnimationFrame[] {
    const frames: AnimationFrame[] = [];

    for (let i = 0; i < frameCount; i++) {
      const column = (startColumn + i) % columns;
      const row = startRow + Math.floor((startColumn + i) / columns);

      frames.push({
        sourceX: column * frameWidth,
        sourceY: row * frameHeight,
        sourceWidth: frameWidth,
        sourceHeight: frameHeight,
        duration: 1,
      });
    }

    return frames;
  }

  /**
   * Create simple animation definition
   */
  static createAnimation(
    name: string,
    frames: AnimationFrame[],
    options: { frameRate?: number; loop?: boolean; pingPong?: boolean } = {}
  ): AnimationDefinition {
    return {
      name,
      frames,
      frameRate: options.frameRate ?? 12,
      loop: options.loop ?? true,
      pingPong: options.pingPong ?? false,
    };
  }

  /**
   * Get frame at specific time
   */
  static getFrameAtTime(
    animation: AnimationDefinition,
    elapsedTime: number
  ): { frame: AnimationFrame; index: number } {
    const frameDuration = 1000 / animation.frameRate;
    const totalDuration = animation.frames.length * frameDuration;

    let time = elapsedTime;

    // Handle looping
    if (animation.loop) {
      time = elapsedTime % totalDuration;
      
      // Handle ping-pong
      if (animation.pingPong) {
        const doubleDuration = totalDuration * 2;
        time = elapsedTime % doubleDuration;
        if (time > totalDuration) {
          time = doubleDuration - time;
        }
      }
    } else {
      time = Math.min(elapsedTime, totalDuration - frameDuration);
    }

    const index = Math.floor(time / frameDuration);
    const clampedIndex = Math.min(index, animation.frames.length - 1);

    return {
      frame: animation.frames[clampedIndex],
      index: clampedIndex,
    };
  }

  /**
   * Check if animation is complete
   */
  static isComplete(animation: AnimationDefinition, elapsedTime: number): boolean {
    if (animation.loop) return false;
    
    const totalDuration = (animation.frames.length * 1000) / animation.frameRate;
    return elapsedTime >= totalDuration;
  }

  /**
   * Get animation progress (0 to 1)
   */
  static getProgress(animation: AnimationDefinition, elapsedTime: number): number {
    const totalDuration = (animation.frames.length * 1000) / animation.frameRate;
    return Math.min(elapsedTime / totalDuration, 1);
  }
}

// Tween functions for smooth transitions
export class TweenManager {
  private static tweens: Array<{
    target: any;
    property: string;
    startValue: number;
    endValue: number;
    duration: number;
    elapsed: number;
    easing: (t: number) => number;
    onUpdate?: (value: number) => void;
    onComplete?: () => void;
  }> = [];

  static add(options: {
    target: any;
    property: string;
    endValue: number;
    duration: number;
    easing?: (t: number) => number;
    onUpdate?: (value: number) => void;
    onComplete?: () => void;
  }): void {
    TweenManager.tweens.push({
      target: options.target,
      property: options.property,
      startValue: options.target[options.property],
      endValue: options.endValue,
      duration: options.duration,
      elapsed: 0,
      easing: options.easing ?? ((t) => t),
      onUpdate: options.onUpdate,
      onComplete: options.onComplete,
    });
  }

  static update(deltaTime: number): void {
    for (let i = TweenManager.tweens.length - 1; i >= 0; i--) {
      const tween = TweenManager.tweens[i];
      tween.elapsed += deltaTime * 1000;

      const progress = Math.min(tween.elapsed / tween.duration, 1);
      const easedProgress = tween.easing(progress);
      const value = tween.startValue + (tween.endValue - tween.startValue) * easedProgress;

      tween.target[tween.property] = value;
      tween.onUpdate?.(value);

      if (progress >= 1) {
        tween.onComplete?.();
        TweenManager.tweens.splice(i, 1);
      }
    }
  }

  static clearAll(): void {
    TweenManager.tweens = [];
  }
}
