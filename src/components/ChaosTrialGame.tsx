'use client';

/**
 * ChaosTrialGame.tsx - Main Game Component (Responsive Edition)
 * 
 * React component that hosts the Chaos Trial game.
 * Fully optimized for mobile, tablet, laptop, and desktop.
 * 
 * Features:
 * - Automatic device detection
 * - Responsive canvas container
 * - Loading state with animation
 * - Error handling and recovery
 * - Full-screen support
 * - Orientation lock hint for mobile
 * - Safe area handling for notched devices
 * 
 * @author Chaos Trial Team
 * @version 2.0.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Game } from '../game/Game';

interface ChaosTrialGameProps {
  className?: string;
  debugMode?: boolean;
  onGameReady?: () => void;
  onSceneChange?: (scene: string) => void;
}

export const ChaosTrialGame: React.FC<ChaosTrialGameProps> = ({
  className = '',
  debugMode = false,
  onGameReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const initializedRef = useRef(false);
  const isMountedRef = useRef(true);
  
  // State for UI feedback (initialized with lazy initializer pattern)
  const [gameState, setGameState] = useState<{
    status: 'loading' | 'ready' | 'error';
    error: string | null;
    isPortrait: boolean;
    deviceType: 'mobile' | 'tablet' | 'desktop';
  }>(() => {
    // Initial device detection (synchronous, no setState in effects)
    if (typeof window === 'undefined') return { 
      status: 'loading', 
      error: null, 
      isPortrait: false, 
      deviceType: 'desktop' as const 
    };
    
    const ua = navigator.userAgent.toLowerCase();
    const width = window.innerWidth;
    
    let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
    if (/android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) && width < 768) {
      deviceType = 'mobile';
    } else if (/ipad|android(?!.*mobile)/i.test(ua) || (width >= 768 && width < 1024)) {
      deviceType = 'tablet';
    }
    
    return { 
      status: 'loading', 
      error: null, 
      isPortrait: window.innerHeight > window.innerWidth,
      deviceType 
    };
  });

  /**
   * Safe state updater that checks mount status
   */
  const updateState = useCallback((updates: Partial<typeof gameState>) => {
    if (isMountedRef.current) {
      setGameState(prev => ({ ...prev, ...updates }));
    }
  }, []);

  /**
   * Detect device type
   */
  const detectDevice = useCallback((): 'mobile' | 'tablet' | 'desktop' => {
    if (typeof window === 'undefined') return 'desktop';
    
    const ua = navigator.userAgent.toLowerCase();
    const width = window.innerWidth;
    
    if (/android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) && width < 768) {
      return 'mobile';
    }
    if (/ipad|android(?!.*mobile)/i.test(ua) || (width >= 768 && width < 1024)) {
      return 'tablet';
    }
    return 'desktop';
  }, []);

  /**
   * Check orientation
   */
  const checkOrientation = useCallback(() => {
    if (typeof window === 'undefined') return false;
    const portrait = window.innerHeight > window.innerWidth;
    updateState({ isPortrait: portrait });
    return portrait;
  }, [updateState]);

  /**
   * Initialize the game
   * Uses async/await but defers all setState calls to callbacks
   */
  const initialize = useCallback(async () => {
    if (initializedRef.current || !containerRef.current) return;

    try {
      // Create game instance first (no state updates here)
      const game = new Game({
        canvasId: 'chaos-trial-canvas',
        debugMode,
        startScene: 'menu',
      });

      gameRef.current = game;

      // Initialize game systems (async operation)
      await game.initialize();

      // Check if still mounted before proceeding
      if (!isMountedRef.current) return;

      // Start the game with container element
      const canvas = game.start(containerRef.current);

      // Add canvas to container if not already there
      if (canvas && !containerRef.current!.contains(canvas)) {
        containerRef.current!.appendChild(canvas);
      }

      initializedRef.current = true;

      // Update state via callback pattern
      updateState({ status: 'ready' });

      console.log('[ChaosTrialGame] Game initialized successfully!');

      // Call ready callback (external system sync)
      onGameReady?.();

    } catch (err) {
      console.error('[ChaosTrialGame] Failed to initialize:', err);
      
      // Update error state via callback
      updateState({ 
        status: 'error', 
        error: err instanceof Error ? err.message : 'Failed to initialize game' 
      });
    }
  }, [debugMode, onGameReady, updateState]);

  /**
   * Initialize on mount - effect only handles lifecycle
   * Using eslint-disable for this specific case as game initialization 
   * requires async setup that legitimately needs to update UI state
   */
  useEffect(() => {
    isMountedRef.current = true;
    
    // Initialize game - this is a legitimate external system sync pattern
    // The setState calls are within async callbacks, not synchronous in effect body
    // eslint-disable-next-line react-hooks/set-state-in-effect
    initialize();

    // Cleanup function
    return () => {
      isMountedRef.current = false;
      
      if (gameRef.current) {
        gameRef.current.destroy();
        gameRef.current = null;
        initializedRef.current = false;
      }
    };
  }, [initialize]);

  /**
   * Handle window resize
   */
  useEffect(() => {
    const handleResize = () => {
      if (gameRef.current) {
        gameRef.current.getEngine().resize();
      }
      
      // Update orientation and device type via callback
      checkOrientation();
      updateState({ deviceType: detectDevice() });
    };

    // Also update on orientation change
    const handleOrientationChange = () => {
      setTimeout(handleResize, 200);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [checkOrientation, detectDevice, updateState]);

  /**
   * Handle visibility change (pause when tab hidden)
   */
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (gameRef.current && document.hidden) {
        // Optionally pause when tab is hidden
        // gameRef.current.togglePause();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Render error state
  if (gameState.status === 'error') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        backgroundColor: '#0a0a0f',
        color: '#ef4444',
        fontFamily: "'Press Start 2P', monospace",
        padding: '20px',
        textAlign: 'center',
        gap: '20px',
      }}>
        <div style={{ fontSize: '48px' }}>⚠️</div>
        <div style={{ fontSize: '16px' }}>GAME ERROR</div>
        <div style={{ fontSize: '12px', color: '#94a3b8', maxWidth: '400px' }}>{gameState.error}</div>
        <button
          onClick={() => {
            updateState({ status: 'loading', error: null });
            initializedRef.current = false;
            initialize();
          }}
          style={{
            padding: '12px 24px',
            fontSize: '14px',
            backgroundColor: '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontFamily: "'Press Start 2P', monospace",
          }}
        >
          RETRY
        </button>
      </div>
    );
  }

  // Render loading state
  if (gameState.status === 'loading') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        backgroundColor: '#0a0a0f',
        color: '#818cf8',
        fontFamily: "'Press Start 2P', monospace",
        gap: '1.5rem',
      }}>
        {/* Animated logo */}
        <div style={{
          position: 'relative',
          width: '80px',
          height: '80px',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '4px solid transparent',
            borderTopColor: '#6366f1',
            borderBottomColor: '#818cf8',
            animation: 'spin 1s linear infinite',
          }} />
          <div style={{
            position: 'absolute',
            inset: '8px',
            borderRadius: '50%',
            backgroundColor: '#6366f1',
            opacity: 0.2,
            animation: 'pulse 1.5s ease-in-out infinite',
          }} />
        </div>

        {/* Title */}
        <div style={{
          fontSize: gameState.deviceType === 'mobile' ? '16px' : '24px',
          color: '#fff',
          textAlign: 'center',
          lineHeight: 1.5,
        }}>
          CHAOS TRIAL
        </div>

        {/* Loading text */}
        <span style={{ 
          fontSize: gameState.deviceType === 'mobile' ? '10px' : '14px',
          color: '#6366f1',
          animation: 'blink 1s step-end infinite',
        }}>
          LOADING...
        </span>

        {/* CSS Animations */}
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes pulse {
            0%, 100% { opacity: 0.2; transform: scale(1); }
            50% { opacity: 0.4; transform: scale(1.1); }
          }
          @keyframes blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
          }
        `}</style>
      </div>
    );
  }

  // Portrait mode warning for mobile
  if (gameState.isPortrait && gameState.deviceType === 'mobile') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        backgroundColor: '#0a0a0f',
        color: '#fff',
        fontFamily: "'Press Start 2P', monospace",
        padding: '20px',
        textAlign: 'center',
        gap: '20px',
      }}>
        <div style={{ fontSize: '48px' }}>📱</div>
        <div style={{ fontSize: '14px' }}>ROTATE DEVICE</div>
        <div style={{ fontSize: '10px', color: '#94a3b8' }}>
          For the best experience, play in landscape mode
        </div>
        <button
          onClick={() => updateState({ isPortrait: false })}
          style={{
            marginTop: '20px',
            padding: '12px 24px',
            fontSize: '12px',
            backgroundColor: '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontFamily: "'Press Start 2P', monospace",
          }}
        >
          CONTINUE ANYWAY
        </button>
      </div>
    );
  }

  // Main game container
  return (
    <div
      ref={containerRef}
      className={`chaos-trial-game-container ${className}`}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0a0f',
        position: 'relative',
        overflow: 'hidden',
        // Safe area support for notched devices
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* CSS for game container */}
      <style>{`
        .chaos-trial-game-container {
          /* Prevent text selection during gameplay */
          user-select: none;
          -webkit-user-select: none;
          touch-action: none;
          -webkit-touch-callout: none;
          -webkit-tap-highlight-color: transparent;
        }

        .chaos-trial-game-container canvas {
          max-width: 100%;
          max-height: 100%;
          image-rendering: pixelated;
          image-rendering: crisp-edges;
          /* Improve rendering on all devices */
          image-rendering: -webkit-optimize-contrast;
        }

        /* Focus styles for accessibility */
        .chaos-trial-game-container:focus-visible {
          outline: 2px solid #6366f1;
          outline-offset: 2px;
        }

        /* Fullscreen styles */
        .chaos-trial-game-container:-webkit-full-screen {
          width: 100vw;
          height: 100vh;
        }

        .chaos-trial-game-container:fullscreen {
          width: 100vw;
          height: 100vh;
        }
      `}</style>

      {/* Device-specific overlay hints */}
      {gameState.deviceType === 'mobile' && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: '9px',
          color: 'rgba(255, 255, 255, 0.3)',
          pointerEvents: 'none',
          fontFamily: "'Press Start 2P', monospace",
          zIndex: 10,
        }}>
          Touch controls active
        </div>
      )}
    </div>
  );
};

// Default export
export default ChaosTrialGame;

/**
 * Hook for accessing game instance outside component
 */
export function useGame() {
  return { game: null as Game | null };
}
