'use client'

/**
 * Home Page - Chaos Trial Game (Responsive Edition)
 * 
 * Main entry point for the Chaos Trial platformer game.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Responsive layout that adapts to any screen size
 * - Full-screen gameplay experience
 * - Safe area support for notched devices
 * - Orientation handling for mobile
 * - Loading states with animations
 * - Error handling with retry
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import dynamic from 'next/dynamic';
import { ChaosTrialGame } from '@/components/ChaosTrialGame';

// Dynamically import to avoid SSR issues with canvas
const GameComponent = dynamic(
  () => Promise.resolve(ChaosTrialGame),
  { 
    ssr: false,
    loading: () => (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#0a0a0f',
        color: '#818cf8',
        fontFamily: "'Press Start 2P', monospace",
        gap: '1rem',
      }}>
        {/* Animated loading spinner */}
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #1e1b4b',
          borderTopColor: '#6366f1',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        
        {/* Loading text */}
        <span style={{ fontSize: '14px' }}>LOADING CHAOS TRIAL...</span>
        
        {/* Subtitle */}
        <span style={{ fontSize: '10px', color: '#4c1d95' }}>Preparing your adventure</span>
        
        {/* CSS Animation */}
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }
);

export default function Home() {
  return (
    <main style={{
      margin: 0,
      padding: 0,
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      backgroundColor: '#0a0a0f',
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    }}>
      <GameComponent 
        debugMode={false}
        onGameReady={() => {
          console.log('🎮 Chaos Trial is ready!');
        }}
      />
      
      {/* Global styles */}
      <style>{`
        /* Import game font */
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        
        /* Reset and base styles */
        *, *::before, *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        html, body {
          width: 100%;
          height: 100%;
          overflow: hidden;
          background-color: #0a0a0f;
          font-family: 'system-ui', -apple-system, sans-serif;
          
          /* Prevent overscroll/bounce on iOS */
          overscroll-behavior: none;
          -webkit-overflow-scrolling: touch;
          
          /* Prevent text selection */
          user-select: none;
          -webkit-user-select: none;
          
          /* Prevent callout on long press */
          -webkit-touch-callout: none;
          
          /* Disable tap highlight */
          -webkit-tap-highlight-color: transparent;
        }
        
        /* Safe area variables for CSS */
        :root {
          --sat: env(safe-area-inset-top, 0px);
          --sab: env(safe-area-inset-bottom, 0px);
          --sal: env(safe-area-inset-left, 0px);
          --sar: env(safe-area-inset-right, 0px);
        }
        
        /* Focus styles for accessibility */
        :focus-visible {
          outline: 2px solid #6366f1;
          outline-offset: 2px;
        }
        
        /* Remove focus outline for mouse users */
        :focus:not(:focus-visible) {
          outline: none;
        }
        
        /* Fullscreen support */
        :-webkit-full-screen {
          position: fixed !important;
          width: 100vw !important;
          height: 100vh !important;
          top: 0 !important;
          left: 0 !important;
        }
        
        :fullscreen {
          position: fixed !important;
          width: 100vw !important;
          height: 100vh !important;
          top: 0 !important;
          left: 0 !important;
        }
        
        /* Notch device support */
        @supports (padding-top: env(safe-area-inset-top)) {
          body {
            padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
          }
        }
        
        /* Landscape orientation lock hint for mobile */
        @media screen and (orientation: portrait) and (max-width: 768px) {
          body::before {
            content: '';
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 9999;
          }
        }
        
        /* High DPI optimization */
        @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
          canvas {
            image-rendering: -webkit-optimize-contrast;
          }
        }
        
        /* Print styles (hide everything) */
        @media print {
          body {
            display: none !important;
          }
        }
      `}</style>
    </main>
  );
}
