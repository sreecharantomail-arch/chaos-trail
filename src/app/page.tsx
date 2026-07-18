'use client'

/**
 * Home Page - Chaos Trial Game
 * 
 * Main entry point for the Chaos Trial platformer game.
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
        gap: '1rem'
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #6366f1',
          borderTopColor: '#818cf8',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <span style={{ fontSize: '14px' }}>LOADING CHAOS TRIAL...</span>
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
    }}>
      <GameComponent 
        debugMode={false}
        onGameReady={() => {
          console.log('🎮 Chaos Trial is ready!');
        }}
      />
      
      {/* Font import for game UI */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        html, body {
          width: 100%;
          height: 100%;
          overflow: hidden;
          background-color: #0a0a0f;
          font-family: 'system-ui, -apple-system, sans-serif';
        }
        
        /* Prevent text selection during gameplay */
        .chaos-trial-game-container {
          user-select: none;
          -webkit-user-select: none;
          touch-action: none;
        }
        
        /* Focus styles for accessibility */
        :focus-visible {
          outline: 2px solid #6366f1;
          outline-offset: 2px;
        }
      `}</style>
    </main>
  );
}
