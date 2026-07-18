/**
 * uiConfig.ts - UI Configuration
 */

export interface UIConfig {
  // Colors
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  warningColor: string;
  dangerColor: string;
  successColor: string;
  
  // Typography
  fontFamily: string;
  fontSizeSmall: number;
  fontSizeMedium: number;
  fontSizeLarge: number;
  fontSizeTitle: number;
  
  // Animation
  animationDuration: number;
  easingFunction: string;
  
  // Layout
  padding: number;
  borderRadius: number;
  buttonHeight: number;
  
  // HUD
  hudOpacity: number;
  hudPosition: 'top' | 'bottom' | 'left' | 'right';
  showMinimap: boolean;
}

export const DEFAULT_UI_CONFIG: UIConfig = {
  primaryColor: '#6366f1',
  secondaryColor: '#8b5cf6',
  accentColor: '#f59e0b',
  warningColor: '#f97316',
  dangerColor: '#ef4444',
  successColor: '#22c55e',
  fontFamily: "'Press Start 2P', monospace",
  fontSizeSmall: 12,
  fontSizeMedium: 16,
  fontSizeLarge: 24,
  fontSizeTitle: 48,
  animationDuration: 200,
  easingFunction: 'ease-out',
  padding: 16,
  borderRadius: 8,
  buttonHeight: 48,
  hudOpacity: 0.9,
  hudPosition: 'top',
  showMinimap: false,
};
