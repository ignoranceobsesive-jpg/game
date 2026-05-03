'use client';

import { useGameStore } from '@/game/store';

export default function Crosshair() {
  const player = useGameStore((s) => s.player);
  const gameState = useGameStore((s) => s.gameState);

  // Don't show crosshair when not playing or dead
  if (gameState !== 'playing' || !player.isAlive) return null;

  const isReloading = player.isReloading;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {/* Center dot */}
      <div
        className="absolute rounded-full"
        style={{
          width: 3,
          height: 3,
          backgroundColor: isReloading ? '#ff8800' : 'rgba(255, 255, 255, 0.9)',
          boxShadow: isReloading
            ? '0 0 4px #ff8800'
            : '0 0 2px rgba(0, 0, 0, 0.8)',
        }}
      />

      {/* Top line */}
      <div
        className="absolute"
        style={{
          width: 2,
          height: 10,
          top: 'calc(50% - 18px)',
          left: 'calc(50% - 1px)',
          backgroundColor: isReloading ? '#ff8800' : 'rgba(255, 255, 255, 0.85)',
          boxShadow: isReloading
            ? '0 0 4px #ff8800'
            : '0 0 1px rgba(0, 0, 0, 0.8)',
          transition: 'all 0.1s ease',
        }}
      />

      {/* Bottom line */}
      <div
        className="absolute"
        style={{
          width: 2,
          height: 10,
          top: 'calc(50% + 8px)',
          left: 'calc(50% - 1px)',
          backgroundColor: isReloading ? '#ff8800' : 'rgba(255, 255, 255, 0.85)',
          boxShadow: isReloading
            ? '0 0 4px #ff8800'
            : '0 0 1px rgba(0, 0, 0, 0.8)',
          transition: 'all 0.1s ease',
        }}
      />

      {/* Left line */}
      <div
        className="absolute"
        style={{
          width: 10,
          height: 2,
          top: 'calc(50% - 1px)',
          left: 'calc(50% - 18px)',
          backgroundColor: isReloading ? '#ff8800' : 'rgba(255, 255, 255, 0.85)',
          boxShadow: isReloading
            ? '0 0 4px #ff8800'
            : '0 0 1px rgba(0, 0, 0, 0.8)',
          transition: 'all 0.1s ease',
        }}
      />

      {/* Right line */}
      <div
        className="absolute"
        style={{
          width: 10,
          height: 2,
          top: 'calc(50% - 1px)',
          left: 'calc(50% + 8px)',
          backgroundColor: isReloading ? '#ff8800' : 'rgba(255, 255, 255, 0.85)',
          boxShadow: isReloading
            ? '0 0 4px #ff8800'
            : '0 0 1px rgba(0, 0, 0, 0.8)',
          transition: 'all 0.1s ease',
        }}
      />
    </div>
  );
}
