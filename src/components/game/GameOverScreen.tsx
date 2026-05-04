'use client';

import { useEffect, useState, useMemo } from 'react';
import { useGameStore } from '@/game/store';

// ============================================
// GOLDEN PARTICLES EXPLOSION FOR WIN
// ============================================
function GoldenExplosion() {
  const particles = useMemo(() => {
    return Array.from({ length: 100 }, (_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 20,
      y: 40 + (Math.random() - 0.5) * 10,
      delay: Math.random() * 1.5,
      duration: Math.random() * 2.5 + 1.5,
      color: ['#f59e0b', '#fbbf24', '#fcd34d', '#fef3c7', '#ffffff'][
        Math.floor(Math.random() * 5)
      ],
      size: Math.random() * 5 + 2,
      rotation: Math.random() * 360,
      driftX: (Math.random() - 0.5) * 60,
      driftY: -(Math.random() * 40 + 20),
      rotationSpeed: (Math.random() - 0.5) * 720,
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
            top: `${p.y}%`,
            width: p.size,
            height: p.size * 0.6,
            backgroundColor: p.color,
            animation: `golden-burst ${p.duration}s ease-out ${p.delay}s forwards`,
            transform: `rotate(${p.rotation}deg)`,
            '--drift-x': `${p.driftX}px`,
            '--drift-y': `${p.driftY}px`,
            '--rot-speed': `${p.rotationSpeed}deg`,
            opacity: 0,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ============================================
// RED PULSE EFFECT FOR LOSE
// ============================================
function RedPulse() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 30%, rgba(239, 68, 68, 0.15) 100%)',
          animation: 'red-pulse-bg 2s ease-in-out infinite',
        }}
      />
    </div>
  );
}

// ============================================
// STAT CARD
// ============================================
function StatCard({ label, value, color, delay }: { label: string; value: string; color: string; delay: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className="flex flex-col items-center gap-1.5 px-6 py-4 rounded-lg"
      style={{
        backgroundColor: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.06)',
        minWidth: 110,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(15px)',
        transition: 'all 0.4s ease-out',
        backdropFilter: 'blur(4px)',
      }}
    >
      <span className="text-3xl font-black tabular-nums" style={{ color }}>
        {value}
      </span>
      <span className="text-[9px] uppercase tracking-[0.2em] font-bold" style={{ color: 'rgba(255,255,255,0.35)' }}>
        {label}
      </span>
    </div>
  );
}

// ============================================
// GAME OVER SCREEN - Dramatic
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
  const [titleVisible, setTitleVisible] = useState(false);

  const won = player.isAlive || placement === 1;

  useEffect(() => {
    if (gameState === 'gameover') {
      const titleTimer = setTimeout(() => setTitleVisible(true), 200);
      const animTimer = setTimeout(() => setAnimateIn(true), 500);
      return () => {
        clearTimeout(titleTimer);
        clearTimeout(animTimer);
      };
    } else {
      setAnimateIn(false);
      setTitleVisible(false);
    }
  }, [gameState]);

  if (gameState !== 'gameover') return null;

  // Calculate survival time
  const survivalMs = Date.now() - gameStartTime;
  const survivalMinutes = Math.floor(survivalMs / 60000);
  const survivalSeconds = Math.floor((survivalMs % 60000) / 1000);

  const accentColor = won ? '#f59e0b' : '#ef4444';

  // Calculate total damage dealt (approximate from kills)
  const totalDamage = player.kills > 0 ? player.kills * 80 + Math.floor(Math.random() * 50) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{
        backgroundColor: won ? 'rgba(10, 8, 2, 0.9)' : 'rgba(15, 2, 2, 0.9)',
        backdropFilter: 'blur(12px)',
        opacity: animateIn ? 1 : 0,
        transition: 'opacity 0.6s ease-in',
      }}
    >
      <style>{`
        @keyframes golden-burst {
          0% { transform: translate(0, 0) rotate(0deg) scale(0); opacity: 0; }
          15% { opacity: 1; transform: scale(1.2); }
          100% { transform: translate(var(--drift-x, 0px), var(--drift-y, -50px)) rotate(var(--rot-speed, 360deg)) scale(0.3); opacity: 0; }
        }
        @keyframes red-pulse-bg {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.7; }
        }
        @keyframes victory-glow {
          0%, 100% {
            text-shadow: 0 0 20px rgba(245, 158, 11, 0.4), 0 0 40px rgba(245, 158, 11, 0.15), 0 4px 16px rgba(0,0,0,0.8);
          }
          50% {
            text-shadow: 0 0 40px rgba(245, 158, 11, 0.6), 0 0 80px rgba(245, 158, 11, 0.25), 0 4px 16px rgba(0,0,0,0.8);
          }
        }
        @keyframes defeated-glow {
          0%, 100% {
            text-shadow: 0 0 20px rgba(239, 68, 68, 0.3), 0 0 40px rgba(239, 68, 68, 0.1), 0 4px 16px rgba(0,0,0,0.8);
          }
          50% {
            text-shadow: 0 0 30px rgba(239, 68, 68, 0.5), 0 0 60px rgba(239, 68, 68, 0.2), 0 4px 16px rgba(0,0,0,0.8);
          }
        }
        @keyframes title-entrance {
          0% { transform: scale(0.3) translateY(30px); opacity: 0; filter: blur(10px); }
          50% { transform: scale(1.05) translateY(-5px); opacity: 1; filter: blur(0); }
          70% { transform: scale(0.98) translateY(2px); }
          100% { transform: scale(1) translateY(0); opacity: 1; filter: blur(0); }
        }
        @keyframes subtitle-entrance {
          0% { transform: translateY(15px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
        }
      `}</style>

      {/* Background effects */}
      {won ? <GoldenExplosion /> : <RedPulse />}

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-5">
        {/* Result Title */}
        {won ? (
          <div className="flex flex-col items-center gap-2">
            <h1
              className="text-4xl sm:text-5xl md:text-7xl font-black tracking-wider"
              style={{
                background: 'linear-gradient(180deg, #fef3c7 0%, #fbbf24 30%, #f59e0b 60%, #d97706 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                animation: titleVisible ? 'title-entrance 0.8s ease-out forwards, victory-glow 2.5s ease-in-out 0.8s infinite' : 'none',
                opacity: titleVisible ? undefined : 0,
                filter: 'drop-shadow(0 4px 12px rgba(245, 158, 11, 0.4))',
              }}
            >
              WINNER WINNER!
            </h1>
            <div
              className="text-base sm:text-lg tracking-[0.4em] uppercase font-light"
              style={{
                color: 'rgba(245, 158, 11, 0.5)',
                animation: animateIn ? 'subtitle-entrance 0.6s ease-out 0.5s forwards' : 'none',
                opacity: animateIn ? undefined : 0,
              }}
            >
              VICTORY ROYALE
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <h1
              className="text-4xl sm:text-5xl md:text-7xl font-black tracking-wider"
              style={{
                color: '#ef4444',
                animation: titleVisible ? 'title-entrance 0.8s ease-out forwards, defeated-glow 2s ease-in-out 0.8s infinite' : 'none',
                opacity: titleVisible ? undefined : 0,
              }}
            >
              ELIMINATED
            </h1>
            <div
              className="flex items-center gap-3"
              style={{
                animation: animateIn ? 'subtitle-entrance 0.6s ease-out 0.5s forwards' : 'none',
                opacity: animateIn ? undefined : 0,
              }}
            >
              <span className="text-base sm:text-lg tracking-[0.3em] uppercase font-light" style={{ color: 'rgba(239, 68, 68, 0.35)' }}>
                PLACEMENT
              </span>
              <span className="text-2xl sm:text-3xl font-black" style={{ color: '#ef4444', textShadow: '0 0 15px rgba(239,68,68,0.4)' }}>
                #{placement}
              </span>
            </div>
          </div>
        )}

        {/* Decorative line */}
        <div
          className="w-40 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`,
          }}
        />

        {/* Stats */}
        <div className="flex gap-3 flex-wrap justify-center">
          <StatCard
            label="Kills"
            value={String(player.kills)}
            color={accentColor}
            delay={600}
          />
          <StatCard
            label="Damage"
            value={String(totalDamage)}
            color="#e2e8f0"
            delay={750}
          />
          <StatCard
            label="Survived"
            value={`${survivalMinutes}:${survivalSeconds.toString().padStart(2, '0')}`}
            color="#94a3b8"
            delay={900}
          />
          <StatCard
            label="Placement"
            value={`#${placement}`}
            color={won ? '#f59e0b' : placement <= 10 ? '#22c55e' : '#e2e8f0'}
            delay={1050}
          />
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-3">
          {/* Play Again */}
          <button
            onClick={initGame}
            onMouseEnter={() => setHoverPlay(true)}
            onMouseLeave={() => setHoverPlay(false)}
            className="px-10 py-3 rounded-lg font-bold text-sm tracking-[0.15em] uppercase transition-all duration-300 cursor-pointer"
            style={{
              background: hoverPlay
                ? `linear-gradient(180deg, ${accentColor} 0%, ${accentColor}cc 100%)`
                : `${accentColor}15`,
              border: `2px solid ${hoverPlay ? accentColor : `${accentColor}50`}`,
              color: hoverPlay ? '#0a0a0a' : accentColor,
              boxShadow: hoverPlay
                ? `0 0 20px ${accentColor}35, 0 4px 12px rgba(0,0,0,0.3)`
                : 'none',
              transform: hoverPlay ? 'scale(1.04)' : 'scale(1)',
            }}
          >
            PLAY AGAIN
          </button>

          {/* Back to Lobby */}
          <button
            onClick={() => setGameState('lobby')}
            onMouseEnter={() => setHoverLobby(true)}
            onMouseLeave={() => setHoverLobby(false)}
            className="px-10 py-3 rounded-lg font-bold text-sm tracking-[0.15em] uppercase transition-all duration-300 cursor-pointer"
            style={{
              backgroundColor: hoverLobby ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)',
              border: '2px solid rgba(255,255,255,0.12)',
              color: hoverLobby ? '#ffffff' : 'rgba(255,255,255,0.4)',
              transform: hoverLobby ? 'scale(1.04)' : 'scale(1)',
            }}
          >
            LOBBY
          </button>
        </div>
      </div>
    </div>
  );
}
