/**
 * Random.ts - Seeded Random Number Generator
 * 
 * Provides deterministic random numbers useful for:
 * - Procedural generation
 * - Replay systems
 * - Network synchronization
 */

export class Random {
  private seed: number;

  constructor(seed?: number) {
    this.seed = seed ?? Date.now() & 0xffffffff;
  }

  /**
   * Set the seed value
   */
  setSeed(seed: number): void {
    this.seed = seed;
  }

  /**
   * Get current seed
   */
  getSeed(): number {
    return this.seed;
  }

  /**
   * Generate next random number (internal)
   */
  private next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) & 0xffffffff;
    return (this.seed >>> 0) / 0xffffffff;
  }

  /**
   * Random float between 0 and 1
   */
  public float(): number {
    return this.next();
  }

  /**
   * Random float between min and max
   */
  public floatRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Random integer between min and max (inclusive)
   */
  public int(min: number, max: number): number {
    return Math.floor(this.floatRange(min, max + 1));
  }

  /**
   * Random boolean with optional probability
   */
  public bool(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Random sign (-1 or 1)
   */
  public sign(): number {
    return this.bool() ? 1 : -1;
  }

  /**
   * Pick random element from array
   */
  public pick<T>(array: T[]): T | null {
    if (array.length === 0) return null;
    return array[Math.floor(this.next() * array.length)];
  }

  /**
   * Shuffle array (returns new array)
   */
  public shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * Random item from weighted options
   */
  public weighted<T>(items: Array<{ item: T; weight: number }>): T | null {
    const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
    let random = this.next() * totalWeight;

    for (const { item, weight } of items) {
      random -= weight;
      if (random <= 0) return item;
    }

    return items[items.length - 1]?.item ?? null;
  }

  /**
   * Random point within circle
   */
  public pointInCircle(cx: number, cy: number, radius: number): { x: number; y: number } {
    const angle = this.next() * Math.PI * 2;
    const r = Math.sqrt(this.next()) * radius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  }

  /**
   * Random point within rectangle
   */
  public pointInRect(x: number, y: number, width: number, height: number): { x: number; y: number } {
    return {
      x: x + this.next() * width,
      y: y + this.next() * height,
    };
  }

  /**
   * Gaussian (normal) distribution
   */
  public gaussian(mean: number = 0, stdDev: number = 1): number {
    // Box-Muller transform
    const u1 = this.next();
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z * stdDev + mean;
  }

  /**
   * Create new instance with derived seed
   */
  public fork(): Random {
    return new Random(this.int(0, 0xffffffff));
  }
}

// Global instance with random seed
export const globalRandom = new Random();
