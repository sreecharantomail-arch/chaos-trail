/**
 * graphicsConfig.ts - Graphics Configuration
 */

export interface GraphicsConfig {
  // Resolution
  renderScale: number;
  fullscreen: boolean;
  vsync: boolean;
  
  // Quality presets
  particleQuality: 'low' | 'medium' | 'high';
  shadowQuality: 'off' | 'low' | 'medium' | 'high';
  screenShakeEnabled: boolean;
  
  // Effects
  bloomEnabled: boolean;
  chromaticAberration: boolean;
  motionBlur: boolean;
  
  // Performance
  targetFrameRate: number;
  adaptiveQuality: boolean;
  minFrameRate: number;
}

export const DEFAULT_GRAPHICS_CONFIG: GraphicsConfig = {
  renderScale: 1,
  fullscreen: false,
  vsync: true,
  particleQuality: 'medium',
  shadowQuality: 'low',
  screenShakeEnabled: true,
  bloomEnabled: false,
  chromaticAberration: false,
  motionBlur: false,
  targetFrameRate: 60,
  adaptiveQuality: true,
  minFrameRate: 30,
};
