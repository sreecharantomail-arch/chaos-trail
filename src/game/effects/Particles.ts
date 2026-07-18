/**
 * Particles.ts - Particle System
 * 
 * General-purpose particle system for visual effects.
 * Supports various particle types and emitters.
 */

import { PARTICLE } from '../utils/Constants';

export interface Particle {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  accelerationX: number;
  accelerationY: number;
  life: number;
  maxLife: number;
  size: number;
  startSize: number;
  endSize: number;
  color: string;
  endColor: string;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  type: 'circle' | 'square' | 'star' | 'custom';
  gravity: number;
  friction: number;
}

export interface ParticleEmitterConfig {
  x: number;
  y: number;
  emitRate: number;        // Particles per second
  emitCount: number;       // Burst count
  lifetime: number;        // Emitter lifetime (0 = infinite)
  particleLife: { min: number; max: number };
  particleSpeed: { min: number; max: number };
  particleSize: { min: number; max: number };
  particleColor: string;
  spread: number;          // Radians
  angle: number;           // Emission direction
  gravity: number;
  maxParticles: number;
  blendMode: GlobalCompositeOperation;
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private emitters: ParticleEmitter[] = [];
  private maxParticles: number;

  constructor(maxParticles: number = PARTICLE.MAX_PARTICLES) {
    this.maxParticles = maxParticles;
  }

  /**
   * Emit particles at position
   */
  public emit(config: Partial<ParticleEmitterConfig> & { x: number; y: number }): void {
    const count = config.emitCount || 1;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        // Remove oldest particle
        this.particles.shift();
      }

      const angle = config.angle ?? -Math.PI / 2;
      const spread = config.spread ?? Math.PI * 2;
      const speed = config.particleSpeed ?? { min: 50, max: 150 };
      const size = config.particleSize ?? { min: 2, max: 6 };
      const life = config.particleLife ?? { min: 0.5, max: 1.5 };

      const particleAngle = angle + (Math.random() - 0.5) * spread;
      const particleSpeed = this.randomRange(speed.min, speed.max);

      const particle: Particle = {
        x: config.x,
        y: config.y,
        velocityX: Math.cos(particleAngle) * particleSpeed,
        velocityY: Math.sin(particleAngle) * particleSpeed,
        accelerationX: 0,
        accelerationY: 0,
        life: this.randomRange(life.min, life.max),
        maxLife: this.randomRange(life.min, life.max),
        size: this.randomRange(size.min, size.max),
        startSize: this.randomRange(size.min, size.max),
        endSize: 0,
        color: config.particleColor || '#ffffff',
        endColor: config.particleColor || '#ffffff',
        alpha: 1,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 5,
        type: 'circle',
        gravity: config.gravity ?? PARTICLE.GRAVITY,
        friction: 0.98,
      };

      this.particles.push(particle);
    }
  }

  /**
   * Emit explosion effect
   */
  public explode(x: number, y: number, options: {
    count?: number;
    color?: string;
    speed?: number;
    size?: number;
  } = {}): void {
    this.emit({
      x,
      y,
      emitCount: options.count || 20,
      particleColor: options.color || '#ffaa00',
      particleSpeed: { min: options.speed * 0.5 || 50, max: options.speed || 200 },
      particleSize: { min: options.size * 0.5 || 2, max: options.size || 8 },
      spread: Math.PI * 2,
      gravity: 500,
    });
  }

  /**
   * Emit spark effect
   */
  public sparks(x: number, y: number, direction: number, options: {
    count?: number;
    color?: string;
    speed?: number;
  } = {}): void {
    this.emit({
      x,
      y,
      emitCount: options.count || 5,
      particleColor: options.color || '#ffff00',
      particleSpeed: { min: 50, max: options.speed || 150 },
      particleSize: { min: 1, max: 3 },
      spread: 0.5,
      angle: direction,
      gravity: 200,
    });
  }

  /**
   * Update all particles
   */
  public update(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      // Update life
      p.life -= deltaTime;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      // Apply physics
      p.velocityX += p.accelerationX * deltaTime;
      p.velocityY += p.accelerationY * deltaTime;
      p.velocityY += p.gravity * deltaTime;

      p.velocityX *= p.friction;
      p.velocityY *= p.friction;

      p.x += p.velocityX * deltaTime;
      p.y += p.velocityY * deltaTime;

      // Update properties
      p.rotation += p.rotationSpeed * deltaTime;

      const lifeRatio = p.life / p.maxLife;
      p.alpha = lifeRatio;
      p.size = p.startSize * lifeRatio + p.endSize * (1 - lifeRatio);
    }
  }

  /**
   * Render all particles
   */
  public render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      switch (p.type) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;

        case 'square':
          ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
          break;

        case 'star':
          this.drawStar(ctx, 0, 0, 5, p.size, p.size * 0.5);
          break;
      }

      ctx.restore();
    }
  }

  /**
   * Get particle count
   */
  public getParticleCount(): number {
    return this.particles.length;
  }

  /**
   * Clear all particles
   */
  public clear(): void {
    this.particles = [];
  }

  private drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerRadius: number,
    innerRadius: number
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);

    for (let i = 0; i < spikes; i++) {
      let x = cx + Math.cos(rot) * outerRadius;
      let y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }

    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  }

  private randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }
}

// Emitter class for continuous emission
class ParticleEmitter {
  public config: Required<ParticleEmitterConfig>;
  public elapsedTime: number = 0;
  public isActive: boolean = true;

  constructor(config: ParticleEmitterConfig) {
    this.config = {
      emitRate: config.emitRate || 10,
      emitCount: config.emitCount || 1,
      lifetime: config.lifetime || 0,
      particleLife: config.particleLife || { min: 0.5, max: 1.5 },
      particleSpeed: config.particleSpeed || { min: 50, max: 150 },
      particleSize: config.particleSize || { min: 2, max: 6 },
      particleColor: config.particleColor || '#ffffff',
      spread: config.spread ?? Math.PI * 2,
      angle: config.angle ?? -Math.PI / 2,
      gravity: config.gravity ?? 0,
      maxParticles: config.maxParticles || 100,
      blendMode: config.blendMode || 'source-over',
      ...config,
    };
  }

  public update(deltaTime: number, particleSystem: ParticleSystem): void {
    if (!this.isActive) return;

    this.elapsedTime += deltaTime;

    // Check lifetime
    if (this.config.lifetime > 0 && this.elapsedTime >= this.config.lifetime) {
      this.isActive = false;
      return;
    }

    // Emit particles based on rate
    const emitInterval = 1 / this.config.emitRate;
    let emitAccumulator = 0;

    emitAccumulator += deltaTime;

    while (emitAccumulator >= emitInterval) {
      particleSystem.emit(this.config);
      emitAccumulator -= emitInterval;
    }
  }
}

export default ParticleSystem;
