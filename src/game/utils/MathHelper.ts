/**
 * MathHelper.ts - Mathematical Utility Functions
 * 
 * Provides commonly used math operations for game development.
 * No external dependencies - pure functions only.
 */

export class MathHelper {
  /**
   * Clamp a value between min and max
   */
  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Linear interpolation between two values
   */
  static lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }

  /**
   * Map a value from one range to another
   */
  static mapRange(
    value: number,
    inMin: number,
    inMax: number,
    outMin: number,
    outMax: number
  ): number {
    return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
  }

  /**
   * Calculate distance between two points
   */
  static distance(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Calculate distance squared (faster, no sqrt)
   */
  static distanceSquared(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  /**
   * Normalize a vector
   */
  static normalize(x: number, y: number): { x: number; y: number } {
    const length = Math.sqrt(x * x + y * y);
    if (length === 0) return { x: 0, y: 0 };
    return { x: x / length, y: y / length };
  }

  /**
   * Get angle between two points in radians
   */
  static angleBetween(x1: number, y1: number, x2: number, y2: number): number {
    return Math.atan2(y2 - y1, x2 - x1);
  }

  /**
   * Convert degrees to radians
   */
  static degToRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Convert radians to degrees
   */
  static radToDeg(radians: number): number {
    return radians * (180 / Math.PI);
  }

  /**
   * Random float between min and max
   */
  static randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  /**
   * Random integer between min and max (inclusive)
   */
  static randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Round to specified decimal places
   */
  static roundTo(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    return Math.round(value * factor) / factor;
  }

  /**
   * Check if value is approximately equal to target
   */
  static approximately(a: number, b: number, epsilon: number = 0.0001): boolean {
    return Math.abs(a - b) < epsilon;
  }

  /**
   * Smooth step interpolation
   */
  static smoothStep(edge0: number, edge1: number, x: number): number {
    const t = MathHelper.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Ease in quad
   */
  static easeInQuad(t: number): number {
    return t * t;
  }

  /**
   * Ease out quad
   */
  static easeOutQuad(t: number): number {
    return t * (2 - t);
  }

  /**
   * Ease in out quad
   */
  static easeInOutQuad(t: number): number {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  /**
   * Ease in cubic
   */
  static easeInCubic(t: number): number {
    return t * t * t;
  }

  /**
   * Ease out cubic
   */
  static easeOutCubic(t: number): number {
    return (--t) * t * t + 1;
  }

  /**
   * Ease in out cubic
   */
  static easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
  }

  /**
   * Ease out elastic
   */
  static easeOutElastic(t: number): number {
    const p = 0.3;
    return Math.pow(2, -10 * t) * Math.sin((t - p / 4) * (2 * Math.PI) / p) + 1;
  }

  /**
   * Ease out bounce
   */
  static easeOutBounce(t: number): number {
    if (t < 1 / 2.75) {
      return 7.5625 * t * t;
    } else if (t < 2 / 2.75) {
      return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    } else if (t < 2.5 / 2.75) {
      return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    } else {
      return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
    }
  }

  /**
   * Ping pong between 0 and length
   */
  static pingPong(t: number, length: number): number {
    t = t % (length * 2);
    return t < 0 ? t + length * 2 : t;
  }

  /**
   * Repeat value within range
   */
  static repeat(t: number, length: number): number {
    return MathHelper.clamp(t - Math.floor(t / length) * length, 0, length);
  }

  /**
   * Delta angle (shortest path)
   */
  static deltaAngle(current: number, target: number): number {
    let delta = target - current;
    delta = ((delta + 180) % 360) - 180;
    return delta < -180 ? delta + 360 : delta;
  }

  /**
   * Check if point is inside rectangle
   */
  static pointInRect(
    px: number, py: number,
    rx: number, ry: number,
    rw: number, rh: number
  ): boolean {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }

  /**
   * Check if point is inside circle
   */
  static pointInCircle(
    px: number, py: number,
    cx: number, cy: number,
    radius: number
  ): boolean {
    return MathHelper.distanceSquared(px, py, cx, cy) <= radius * radius;
  }

  /**
   * Sign of number (-1, 0, or 1)
   */
  static sign(value: number): number {
    return value > 0 ? 1 : value < 0 ? -1 : 0;
  }

  /**
   * Next power of two
   */
  static nextPowerOfTwo(value: number): number {
    value--;
    value |= value >> 1;
    value |= value >> 2;
    value |= value >> 4;
    value |= value >> 8;
    value |= value >> 16;
    value++;
    return value;
  }
}
