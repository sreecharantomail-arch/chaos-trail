'use client';

/**
 * ChaosTrialGame.tsx - Main Game Component
 * 
 * React component that hosts the Chaos Trial game.
 * Handles initialization, lifecycle, and canvas management.
 */

import React, { useEffect, useRef } from 'react';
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

  /**
   * Initialize the game
   */
  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      if (initializedRef.current || !containerRef.current) return;

      try {
        // Create game instance
        const game = new Game({
          canvasId: 'chaos-trial-canvas',
          debugMode,
          startScene: 'menu',
        });

        gameRef.current = game;

        // Initialize game systems
        await game.initialize();

        if (!isMounted) return;

        // Start the game with container element
        const canvas = game.start(containerRef.current);

        // Add canvas to container if not already there
        if (canvas && !containerRef.current!.contains(canvas)) {
          containerRef.current!.appendChild(canvas);
        }

        initializedRef.current = true;

        console.log('[ChaosTrialGame] Game initialized successfully!');

        // Call ready callback
        onGameReady?.();

      } catch (error) {
        console.error('[ChaosTrialGame] Failed to initialize:', error);
      }
    };

    initialize();

    return () => {
      isMounted = false;
      if (gameRef.current) {
        gameRef.current.destroy();
        gameRef.current = null;
        initializedRef.current = false;
      }
    };
  }, [debugMode, onGameReady]);

  /**
   * Handle window resize
   */
  useEffect(() => {
    const handleResize = () => {
      if (gameRef.current) {
        gameRef.current.getEngine().resize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
      }}
    >
      {/* CSS for game container */}
      <style>{`
        .chaos-trial-game-container canvas {
          max-width: 100%;
          max-height: 100%;
          image-rendering: pixelated;
          image-rendering: crisp-edges;
        }
      `}</style>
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
