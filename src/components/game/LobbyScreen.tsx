'use client';

import { useEffect, useState, useMemo } from 'react';
import { useGameStore } from '@/game/store';
import { BOT_COUNT } from '@/game/constants';

// ============================================
// ANIMATED PARTICLES BACKGROUND
// ============================================
function Particles() {
  const particles = useMemo(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      speed: Math.random() * 20 + 10,
      opacity: Math.random() * 0.3 + 0.1,
      delay: Math.random() * 10,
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
            backgroundColor: `rgba(245, 158, 11, ${p.opacity})`,
            animation: `particle-float ${p.speed}s linear ${p.delay}s infinite`,
            boxShadow: `0 0 ${p.size * 2}px rgba(245, 158, 11, ${p.opacity * 0.5})`,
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
    <div className="flex items-center gap-3">
      <div className="flex gap-1">
        {keys.split('+').map((key, i) => (
          <span
            key={i}
            className="px-2 py-0.5 rounded text-xs font-mono font-bold"
            style={{
              backgroundColor: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#d4d4d8',
              minWidth: 28,
              textAlign: 'center' as const,
            }}
          >
            {key}
          </span>
        ))}
      </div>
      <span className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>
        {label}
      </span>
    </div>
  );
}

// ============================================
// LOBBY SCREEN
// ============================================
export default function LobbyScreen() {
  const gameState = useGameStore((s) => s.gameState);
  const initGame = useGameStore((s) => s.initGame);
  const [hoverPlay, setHoverPlay] = useState(false);
  const [glowPulse, setGlowPulse] = useState(0);

  // Animate glow pulse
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{
        background: `linear-gradient(180deg, rgba(15, 17, 12, 0.7) 0%, rgba(5, 6, 4, 0.9) 100%), url('/lobby-bg.png')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <style>{`
        @keyframes particle-float {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateY(-100vh) translateX(20px); opacity: 0; }
        }
        @keyframes title-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(245, 158, 11, 0.3), 0 0 40px rgba(245, 158, 11, 0.1); }
          50% { text-shadow: 0 0 30px rgba(245, 158, 11, 0.5), 0 0 60px rgba(245, 158, 11, 0.2); }
        }
        @keyframes subtitle-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes border-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(245, 158, 11, 0.2), inset 0 0 20px rgba(245, 158, 11, 0.05); }
          50% { box-shadow: 0 0 30px rgba(245, 158, 11, 0.4), inset 0 0 30px rgba(245, 158, 11, 0.1); }
        }
        @keyframes scan-line {
          0% { top: -10%; }
          100% { top: 110%; }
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
            background: 'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.15), transparent)',
            animation: 'scan-line 8s linear infinite',
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* Title */}
        <div className="flex flex-col items-center gap-2">
          <h1
            className="text-6xl sm:text-7xl md:text-8xl font-black tracking-widest"
            style={{
              color: '#f59e0b',
              animation: 'title-glow 3s ease-in-out infinite',
              letterSpacing: '0.15em',
            }}
          >
            BATTLE ZONE
          </h1>
          <div
            className="text-lg sm:text-xl tracking-[0.5em] font-light uppercase"
            style={{
              color: 'rgba(245, 158, 11, 0.6)',
              animation: 'subtitle-pulse 4s ease-in-out infinite',
            }}
          >
            SURVIVAL ROYALE
          </div>

          {/* Decorative line */}
          <div
            className="w-64 h-px mt-2"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.5), transparent)',
            }}
          />
        </div>

        {/* Player count */}
        <div
          className="flex items-center gap-2 px-4 py-2 rounded"
          style={{
            backgroundColor: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: '#22c55e',
              boxShadow: '0 0 6px rgba(34, 197, 94, 0.5)',
              animation: 'subtitle-pulse 2s ease-in-out infinite',
            }}
          />
          <span className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
            {BOT_COUNT} Bots Waiting
          </span>
        </div>

        {/* Play Button */}
        <button
          onClick={initGame}
          onMouseEnter={() => setHoverPlay(true)}
          onMouseLeave={() => setHoverPlay(false)}
          className="relative px-16 py-4 rounded-lg font-black text-2xl tracking-widest uppercase transition-all duration-300 cursor-pointer"
          style={{
            backgroundColor: hoverPlay ? '#f59e0b' : 'rgba(245, 158, 11, 0.15)',
            border: `2px solid ${hoverPlay ? '#f59e0b' : 'rgba(245, 158, 11, 0.4)'}`,
            color: hoverPlay ? '#0a0a0a' : '#f59e0b',
            boxShadow: hoverPlay
              ? '0 0 30px rgba(245, 158, 11, 0.4), 0 0 60px rgba(245, 158, 11, 0.2)'
              : `0 0 ${20 * glowIntensity}px rgba(245, 158, 11, ${glowIntensity * 0.3})`,
            transform: hoverPlay ? 'scale(1.05)' : 'scale(1)',
            animation: !hoverPlay ? 'border-glow 3s ease-in-out infinite' : 'none',
          }}
        >
          PLAY
        </button>

        {/* Controls Guide */}
        <div
          className="mt-4 p-5 rounded-lg"
          style={{
            backgroundColor: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3
            className="text-xs font-bold tracking-widest mb-3 uppercase"
            style={{ color: 'rgba(245, 158, 11, 0.5)' }}
          >
            Controls
          </h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-2">
            <ControlKey label="Move" keys="W+A+S+D" />
            <ControlKey label="Look" keys="Mouse" />
            <ControlKey label="Shoot" keys="LMB" />
            <ControlKey label="Reload" keys="R" />
            <ControlKey label="Pickup" keys="E" />
            <ControlKey label="Switch Weapon" keys="1+2" />
            <ControlKey label="Sprint" keys="Shift" />
            <ControlKey label="Jump" keys="Space" />
          </div>
        </div>
      </div>

      {/* Bottom decorative text */}
      <div
        className="absolute bottom-6 text-xs tracking-widest"
        style={{ color: 'rgba(255,255,255,0.15)' }}
      >
        CLICK ANYWHERE TO LOCK CURSOR • CLICK PLAY TO START
      </div>
    </div>
  );
}
