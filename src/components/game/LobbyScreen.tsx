'use client';

import { useEffect, useState, useMemo } from 'react';
import { useGameStore } from '@/game/store';
import { BOT_COUNT } from '@/game/constants';

// ============================================
// ANIMATED PARTICLES BACKGROUND
// ============================================
function Particles() {
  const particles = useMemo(() => {
    return Array.from({ length: 80 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 0.5,
      speed: Math.random() * 15 + 8,
      opacity: Math.random() * 0.4 + 0.05,
      delay: Math.random() * 12,
      drift: (Math.random() - 0.5) * 30,
      type: Math.random() > 0.7 ? 'gold' : 'white',
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.type === 'gold'
              ? `rgba(245, 158, 11, ${p.opacity})`
              : `rgba(255, 255, 255, ${p.opacity * 0.6})`,
            animation: `particle-float ${p.speed}s linear ${p.delay}s infinite`,
            boxShadow: p.type === 'gold'
              ? `0 0 ${p.size * 3}px rgba(245, 158, 11, ${p.opacity * 0.5})`
              : `0 0 ${p.size * 2}px rgba(255, 255, 255, ${p.opacity * 0.3})`,
          }}
        />
      ))}
    </div>
  );
}

// ============================================
// CONTROL KEY DISPLAY
// ============================================
function ControlKey({ label, keys }: { label: string; keys: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex gap-0.5">
        {keys.split('+').map((key, i) => (
          <span
            key={i}
            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
            style={{
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#a1a1aa',
              minWidth: 22,
              textAlign: 'center' as const,
            }}
          >
            {key}
          </span>
        ))}
      </div>
      <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
        {label}
      </span>
    </div>
  );
}

// ============================================
// PLAYER STATS SECTION
// ============================================
function PlayerStats() {
  const stats = useMemo(() => [
    { label: 'BEST', value: '#1', color: '#f59e0b' },
    { label: 'KILLS', value: '0', color: '#ef4444' },
    { label: 'GAMES', value: '0', color: '#94a3b8' },
  ], []);

  return (
    <div className="flex gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-md"
          style={{
            backgroundColor: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
            minWidth: 64,
          }}
        >
          <span className="text-lg font-black" style={{ color: stat.color }}>
            {stat.value}
          </span>
          <span className="text-[8px] font-bold tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {stat.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ============================================
// MODE SELECTOR
// ============================================
function ModeSelector() {
  const modes = ['SOLO', 'DUO', 'SQUAD'];
  return (
    <div className="flex gap-1">
      {modes.map((mode, i) => (
        <div
          key={mode}
          className="px-4 py-1.5 rounded-sm text-[11px] font-bold tracking-wider"
          style={{
            backgroundColor: i === 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.03)',
            border: i === 0 ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(255,255,255,0.06)',
            color: i === 0 ? '#f59e0b' : 'rgba(255,255,255,0.25)',
            textShadow: i === 0 ? '0 0 8px rgba(245,158,11,0.3)' : 'none',
          }}
        >
          {mode}
        </div>
      ))}
    </div>
  );
}

// ============================================
// WEAPON DISPLAY AREA (Character silhouette with weapons)
// ============================================
function WeaponDisplay() {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: 200, height: 160 }}
    >
      {/* Character silhouette */}
      <svg width="120" height="150" viewBox="0 0 120 150" fill="none">
        {/* Head */}
        <circle cx="60" cy="25" r="12" fill="rgba(255,255,255,0.06)" stroke="rgba(245,158,11,0.2)" strokeWidth="1" />
        {/* Helmet */}
        <path d="M48 22 Q60 8 72 22" fill="rgba(255,255,255,0.04)" stroke="rgba(245,158,11,0.15)" strokeWidth="1" />
        {/* Body */}
        <rect x="45" y="37" width="30" height="40" rx="3" fill="rgba(255,255,255,0.06)" stroke="rgba(245,158,11,0.2)" strokeWidth="1" />
        {/* Vest */}
        <rect x="48" y="40" width="24" height="30" rx="2" fill="rgba(245,158,11,0.06)" stroke="rgba(245,158,11,0.15)" strokeWidth="0.5" />
        {/* Arms */}
        <rect x="30" y="40" width="15" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(245,158,11,0.15)" strokeWidth="0.5" />
        <rect x="75" y="40" width="15" height="6" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(245,158,11,0.15)" strokeWidth="0.5" />
        {/* Legs */}
        <rect x="48" y="77" width="10" height="35" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(245,158,11,0.15)" strokeWidth="0.5" />
        <rect x="62" y="77" width="10" height="35" rx="2" fill="rgba(255,255,255,0.05)" stroke="rgba(245,158,11,0.15)" strokeWidth="0.5" />
        {/* Weapon in hand */}
        <rect x="82" y="38" width="28" height="4" rx="1" fill="rgba(245,158,11,0.1)" stroke="rgba(245,158,11,0.3)" strokeWidth="0.5" />
        <rect x="82" y="42" width="6" height="8" rx="1" fill="rgba(245,158,11,0.08)" stroke="rgba(245,158,11,0.2)" strokeWidth="0.5" />
      </svg>
    </div>
  );
}

// ============================================
// LOBBY SCREEN - Free Fire / PUBG style
// ============================================
export default function LobbyScreen() {
  const gameState = useGameStore((s) => s.gameState);
  const initGame = useGameStore((s) => s.initGame);
  const [hoverPlay, setHoverPlay] = useState(false);
  const [glowPulse, setGlowPulse] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setGlowPulse((prev) => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  if (gameState !== 'lobby') return null;

  const glowIntensity = 0.4 + Math.sin((glowPulse * Math.PI) / 180) * 0.3;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{
        background: `linear-gradient(180deg, rgba(10, 12, 8, 0.6) 0%, rgba(5, 6, 4, 0.85) 50%, rgba(2, 3, 2, 0.95) 100%), url('/lobby-bg.png')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <style>{`
        @keyframes particle-float {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          8% { opacity: 1; }
          92% { opacity: 1; }
          100% { transform: translateY(-100vh) translateX(var(--drift, 20px)); opacity: 0; }
        }
        @keyframes title-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(245, 158, 11, 0.4), 0 0 40px rgba(245, 158, 11, 0.15), 0 4px 12px rgba(0,0,0,0.8); }
          50% { text-shadow: 0 0 30px rgba(245, 158, 11, 0.6), 0 0 60px rgba(245, 158, 11, 0.25), 0 4px 12px rgba(0,0,0,0.8); }
        }
        @keyframes subtitle-pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 0.9; }
        }
        @keyframes border-glow {
          0%, 100% { box-shadow: 0 0 15px rgba(245, 158, 11, 0.15), inset 0 0 15px rgba(245, 158, 11, 0.03); }
          50% { box-shadow: 0 0 25px rgba(245, 158, 11, 0.3), inset 0 0 25px rgba(245, 158, 11, 0.06); }
        }
        @keyframes scan-line {
          0% { top: -10%; }
          100% { top: 110%; }
        }
        @keyframes button-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
      `}</style>

      {/* Particles */}
      <Particles />

      {/* Scan line effect */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ overflow: 'hidden' }}
      >
        <div
          className="absolute left-0 right-0 h-px"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.1), transparent)',
            animation: 'scan-line 8s linear infinite',
          }}
        />
      </div>

      {/* Top bar with settings */}
      <div className="flex items-center justify-between px-6 pt-4 relative z-10">
        <div className="flex items-center gap-3">
          {/* Settings icon */}
          <div
            className="p-2 rounded-md cursor-pointer hover:opacity-80 transition-opacity"
            style={{
              backgroundColor: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </div>
        </div>
        <PlayerStats />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 px-4">
        {/* Title Section */}
        <div className="flex flex-col items-center gap-2 mb-6">
          {/* BATTLE ZONE title - metallic/gold gradient */}
          <h1
            className="text-5xl sm:text-6xl md:text-8xl font-black tracking-[0.12em]"
            style={{
              background: 'linear-gradient(180deg, #ffd700 0%, #f59e0b 40%, #d97706 70%, #92400e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              animation: 'title-glow 3s ease-in-out infinite',
              filter: 'drop-shadow(0 4px 12px rgba(245, 158, 11, 0.3))',
            }}
          >
            BATTLE ZONE
          </h1>
          <div
            className="text-sm sm:text-base tracking-[0.6em] font-light uppercase"
            style={{
              color: 'rgba(245, 158, 11, 0.5)',
              animation: 'subtitle-pulse 4s ease-in-out infinite',
            }}
          >
            SURVIVAL ROYALE
          </div>

          {/* Decorative line */}
          <div
            className="w-56 h-px mt-1"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.4), transparent)',
            }}
          />
        </div>

        {/* Middle section: Mode + Character + Play */}
        <div className="flex flex-col sm:flex-row items-center gap-8 mb-6">
          {/* Left: Mode selector */}
          <div className="flex flex-col items-center gap-3">
            <ModeSelector />
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded"
              style={{
                backgroundColor: 'rgba(34, 197, 94, 0.06)',
                border: '1px solid rgba(34, 197, 94, 0.15)',
              }}
            >
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: '#22c55e',
                  boxShadow: '0 0 6px rgba(34, 197, 94, 0.5)',
                  animation: 'subtitle-pulse 2s ease-in-out infinite',
                }}
              />
              <span className="text-[10px] font-bold tracking-wider" style={{ color: 'rgba(34, 197, 94, 0.7)' }}>
                {BOT_COUNT + 1} PLAYERS WAITING
              </span>
            </div>
          </div>

          {/* Center: Character / Weapon display */}
          <WeaponDisplay />

          {/* Right: Play button area */}
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={initGame}
              onMouseEnter={() => setHoverPlay(true)}
              onMouseLeave={() => setHoverPlay(false)}
              className="relative px-14 py-4 rounded-lg font-black text-2xl tracking-[0.2em] uppercase transition-all duration-300 cursor-pointer"
              style={{
                background: hoverPlay
                  ? 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%)'
                  : 'linear-gradient(180deg, rgba(245, 158, 11, 0.12) 0%, rgba(245, 158, 11, 0.06) 100%)',
                border: `2px solid ${hoverPlay ? '#f59e0b' : 'rgba(245, 158, 11, 0.35)'}`,
                color: hoverPlay ? '#0a0a0a' : '#f59e0b',
                boxShadow: hoverPlay
                  ? '0 0 30px rgba(245, 158, 11, 0.4), 0 0 60px rgba(245, 158, 11, 0.15), inset 0 1px 0 rgba(255,255,255,0.2)'
                  : `0 0 ${20 * glowIntensity}px rgba(245, 158, 11, ${glowIntensity * 0.25})`,
                transform: hoverPlay ? 'scale(1.06)' : 'scale(1)',
                animation: !hoverPlay ? 'border-glow 3s ease-in-out infinite' : 'none',
                textShadow: hoverPlay ? '0 1px 0 rgba(255,255,255,0.3)' : 'none',
              }}
            >
              PLAY
              {/* Bottom shine on hover */}
              {hoverPlay && (
                <div
                  className="absolute bottom-0 left-2 right-2 h-px"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                  }}
                />
              )}
            </button>
            <span className="text-[9px] tracking-wider" style={{ color: 'rgba(255,255,255,0.2)' }}>
              CLICK TO START MATCH
            </span>
          </div>
        </div>
      </div>

      {/* Bottom bar - Controls guide */}
      <div className="relative z-10 px-6 pb-5">
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-lg"
          style={{
            backgroundColor: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.04)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {/* Controls */}
          <div>
            <h3
              className="text-[9px] font-bold tracking-[0.2em] mb-2 uppercase"
              style={{ color: 'rgba(245, 158, 11, 0.35)' }}
            >
              Controls
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-1.5">
              <ControlKey label="Move" keys="W+A+S+D" />
              <ControlKey label="Look" keys="Mouse" />
              <ControlKey label="Shoot" keys="LMB" />
              <ControlKey label="Reload" keys="R" />
              <ControlKey label="Pickup" keys="E" />
              <ControlKey label="Switch" keys="1+2" />
              <ControlKey label="Sprint" keys="Shift" />
              <ControlKey label="Jump" keys="Space" />
            </div>
          </div>

          {/* Hint text */}
          <div
            className="text-[9px] tracking-wider text-center"
            style={{ color: 'rgba(255,255,255,0.12)' }}
          >
            CLICK ANYWHERE TO LOCK CURSOR • CLICK PLAY TO START
          </div>
        </div>
      </div>
    </div>
  );
}
