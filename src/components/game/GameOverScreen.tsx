'use client';

import { useEffect, useState, useMemo } from 'react';
import { useGameStore } from '@/game/store';

// ============================================
// CONFETTI PARTICLES FOR WIN
// ============================================
function Confetti() {
  const particles = useMemo(() => {
    const colors = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
    return Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 3,
      duration: Math.random() * 2 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 6 + 3,
      rotation: Math.random() * 360,
      drift: (Math.random() - 0.5) * 40,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}%`,
            top: -20,
            width: p.size,
            height: p.size * 0.6,
            backgroundColor: p.color,
            animation: `confetti-fall ${p.duration}s ease-in ${p.delay}s infinite`,
            transform: `rotate(${p.rotation}deg)`,
            '--drift': `${p.drift}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ============================================
// STAT DISPLAY
// ============================================
function StatItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div
      className="flex flex-col items-center gap-1 px-6 py-3 rounded-lg"
      style={{
        backgroundColor: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.06)',
        minWidth: 100,
      }}
    >
      <span className="text-2xl font-black" style={{ color }}>
        {value}
      </span>
      <span className="text-xs uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.4)' }}>
        {label}
      </span>
    </div>
  );
}

// ============================================
// GAME OVER SCREEN
// ============================================
export default function GameOverScreen() {
  const gameState = useGameStore((s) => s.gameState);
  const player = useGameStore((s) => s.player);
  const aliveCount = useGameStore((s) => s.aliveCount);
  const placement = useGameStore((s) => s.placement);
  const gameStartTime = useGameStore((s) => s.gameStartTime);
  const initGame = useGameStore((s) => s.initGame);
  const setGameState = useGameStore((s) => s.setGameState);

  const [hoverPlay, setHoverPlay] = useState(false);
  const [hoverLobby, setHoverLobby] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);

  const isWinner = aliveCount <= 1 && !player.isAlive === false;
  // Actually, if gameState is gameover and the player is alive, they won
  // But looking at the store, when player dies, gameState is set to 'gameover'
  // So if they're still alive when game is over... let's check:
  // The store sets gameState to 'gameover' only when player dies
  // But we should also check if all bots are dead (win condition)
  // For now, let's determine win by: player is still alive or placement is #1
  const won = player.isAlive || placement === 1;

  useEffect(() => {
    if (gameState === 'gameover') {
      // Delay for dramatic effect
      const timeout = setTimeout(() => setAnimateIn(true), 300);
      return () => clearTimeout(timeout);
    } else {
      setAnimateIn(false);
    }
  }, [gameState]);

  if (gameState !== 'gameover') return null;

  // Calculate survival time
  const survivalMs = Date.now() - gameStartTime;
  const survivalMinutes = Math.floor(survivalMs / 60000);
  const survivalSeconds = Math.floor((survivalMs % 60000) / 1000);

  const accentColor = won ? '#f59e0b' : '#ef4444';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        opacity: animateIn ? 1 : 0,
        transition: 'opacity 0.5s ease-in',
      }}
    >
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) translateX(var(--drift, 0px)) rotate(720deg); opacity: 0; }
        }
        @keyframes victory-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(245, 158, 11, 0.4), 0 0 40px rgba(245, 158, 11, 0.2); }
          50% { text-shadow: 0 0 40px rgba(245, 158, 11, 0.6), 0 0 80px rgba(245, 158, 11, 0.3); }
        }
        @keyframes defeated-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(239, 68, 68, 0.3), 0 0 40px rgba(239, 68, 68, 0.1); }
          50% { text-shadow: 0 0 30px rgba(239, 68, 68, 0.5), 0 0 60px rgba(239, 68, 68, 0.2); }
        }
        @keyframes slide-up {
          0% { transform: translateY(30px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
        }
      `}</style>

      {/* Confetti for winners */}
      {won && <Confetti />}

      {/* Content */}
      <div
        className="relative z-10 flex flex-col items-center gap-6"
        style={{
          animation: animateIn ? 'slide-up 0.6s ease-out' : 'none',
        }}
      >
        {/* Result Title */}
        {won ? (
          <div className="flex flex-col items-center gap-2">
            <h1
              className="text-5xl sm:text-6xl md:text-7xl font-black tracking-wider"
              style={{
                color: '#f59e0b',
                animation: 'victory-glow 2s ease-in-out infinite',
              }}
            >
              WINNER WINNER!
            </h1>
            <div
              className="text-lg tracking-[0.3em] uppercase font-light"
              style={{ color: 'rgba(245, 158, 11, 0.5)' }}
            >
              VICTORY ROYALE
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <h1
              className="text-5xl sm:text-6xl md:text-7xl font-black tracking-wider"
              style={{
                color: '#ef4444',
                animation: 'defeated-glow 2s ease-in-out infinite',
              }}
            >
              ELIMINATED
            </h1>
            <div
              className="text-lg tracking-[0.3em] uppercase font-light"
              style={{ color: 'rgba(239, 68, 68, 0.4)' }}
            >
              BETTER LUCK NEXT TIME
            </div>
          </div>
        )}

        {/* Decorative line */}
        <div
          className="w-48 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`,
          }}
        />

        {/* Stats */}
        <div className="flex gap-4">
          <StatItem
            label="Kills"
            value={String(player.kills)}
            color={accentColor}
          />
          <StatItem
            label="Placement"
            value={`#${placement}`}
            color={won ? '#f59e0b' : placement <= 10 ? '#22c55e' : '#e2e8f0'}
          />
          <StatItem
            label="Survived"
            value={`${survivalMinutes}:${survivalSeconds.toString().padStart(2, '0')}`}
            color="#e2e8f0"
          />
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          {/* Play Again */}
          <button
            onClick={initGame}
            onMouseEnter={() => setHoverPlay(true)}
            onMouseLeave={() => setHoverPlay(false)}
            className="px-10 py-3 rounded-lg font-bold text-sm tracking-widest uppercase transition-all duration-300 cursor-pointer"
            style={{
              backgroundColor: hoverPlay ? accentColor : `${accentColor}20`,
              border: `2px solid ${hoverPlay ? accentColor : `${accentColor}60`}`,
              color: hoverPlay ? '#0a0a0a' : accentColor,
              boxShadow: hoverPlay
                ? `0 0 25px ${accentColor}40`
                : 'none',
              transform: hoverPlay ? 'scale(1.05)' : 'scale(1)',
            }}
          >
            PLAY AGAIN
          </button>

          {/* Back to Lobby */}
          <button
            onClick={() => setGameState('lobby')}
            onMouseEnter={() => setHoverLobby(true)}
            onMouseLeave={() => setHoverLobby(false)}
            className="px-10 py-3 rounded-lg font-bold text-sm tracking-widest uppercase transition-all duration-300 cursor-pointer"
            style={{
              backgroundColor: hoverLobby ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)',
              border: '2px solid rgba(255,255,255,0.15)',
              color: hoverLobby ? '#ffffff' : 'rgba(255,255,255,0.5)',
              transform: hoverLobby ? 'scale(1.05)' : 'scale(1)',
            }}
          >
            BACK TO LOBBY
          </button>
        </div>
      </div>
    </div>
  );
}
