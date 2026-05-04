'use client';

import { useEffect, useState, useRef } from 'react';
import { useGameStore } from '@/game/store';

// ============================================
// DYNAMIC CROSSHAIR - PUBG/Free Fire style
// Lines SPREAD when moving/shooting, contract when still
// ============================================
export default function Crosshair() {
  const player = useGameStore((s) => s.player);
  const gameState = useGameStore((s) => s.gameState);

  // Track spread state with smooth animation
  const [spread, setSpread] = useState(6);
  const targetSpreadRef = useRef(6);
  const animFrameRef = useRef<number>(0);

  // Smooth animation of spread changes
  useEffect(() => {
    const animate = () => {
      setSpread((prev) => {
        const target = targetSpreadRef.current;
        const diff = target - prev;
        // Smooth interpolation - faster expansion, slower contraction
        const speed = diff > 0 ? 0.25 : 0.12;
        const next = prev + diff * speed;
        // Snap when close enough
        if (Math.abs(diff) < 0.5) return target;
        return next;
      });
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Don't show crosshair when not playing or dead
  const isVisible = gameState === 'playing' && player.isAlive;

  // Calculate target spread based on player state
  let targetSpread = 6; // Base gap from center

  if (player.isSprinting) {
    targetSpread = 22;
  } else if (player.isShooting) {
    targetSpread = 18;
  } else {
    // Check if moving (velocity magnitude)
    const velMag = Math.sqrt(
      player.velocity.x * player.velocity.x + player.velocity.z * player.velocity.z
    );
    if (velMag > 5) {
      targetSpread = 14;
    } else if (velMag > 1) {
      targetSpread = 9;
    }
  }

  // Add extra spread on recent shot (burst)
  const timeSinceShot = Date.now() - player.lastShotTime;
  if (timeSinceShot < 200) {
    targetSpread += 8;
  } else if (timeSinceShot < 400) {
    targetSpread += 4;
  }

  // Update target for animation loop
  targetSpreadRef.current = targetSpread;

  // When reloading, show different style
  const isReloading = player.isReloading;

  if (!isVisible) return null;

  const lineLength = 10;
  const lineWidth = 2;
  const color = isReloading ? '#ff8800' : '#ffffff';
  const outlineColor = 'rgba(0, 0, 0, 0.7)';
  const glowColor = isReloading ? 'rgba(255, 136, 0, 0.4)' : 'rgba(255, 255, 255, 0.3)';

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {/* Center dot (always visible) */}
      <div
        className="absolute rounded-full"
        style={{
          width: 3,
          height: 3,
          backgroundColor: color,
          boxShadow: `0 0 3px ${glowColor}, 0 0 1px ${outlineColor}`,
        }}
      />

      {/* Top line */}
      <div
        className="absolute"
        style={{
          width: lineWidth,
          height: lineLength,
          top: `calc(50% - ${spread + lineLength}px)`,
          left: `calc(50% - ${lineWidth / 2}px)`,
          backgroundColor: color,
          boxShadow: `0 0 3px ${glowColor}, 1px 0 0 ${outlineColor}, -1px 0 0 ${outlineColor}, 0 -1px 0 ${outlineColor}`,
          transition: 'none',
        }}
      />

      {/* Bottom line */}
      <div
        className="absolute"
        style={{
          width: lineWidth,
          height: lineLength,
          top: `calc(50% + ${spread}px)`,
          left: `calc(50% - ${lineWidth / 2}px)`,
          backgroundColor: color,
          boxShadow: `0 0 3px ${glowColor}, 1px 0 0 ${outlineColor}, -1px 0 0 ${outlineColor}, 0 1px 0 ${outlineColor}`,
          transition: 'none',
        }}
      />

      {/* Left line */}
      <div
        className="absolute"
        style={{
          width: lineLength,
          height: lineWidth,
          top: `calc(50% - ${lineWidth / 2}px)`,
          left: `calc(50% - ${spread + lineLength}px)`,
          backgroundColor: color,
          boxShadow: `0 0 3px ${glowColor}, -1px 0 0 ${outlineColor}, 0 -1px 0 ${outlineColor}, 0 1px 0 ${outlineColor}`,
          transition: 'none',
        }}
      />

      {/* Right line */}
      <div
        className="absolute"
        style={{
          width: lineLength,
          height: lineWidth,
          top: `calc(50% - ${lineWidth / 2}px)`,
          left: `calc(50% + ${spread}px)`,
          backgroundColor: color,
          boxShadow: `0 0 3px ${glowColor}, 1px 0 0 ${outlineColor}, 0 -1px 0 ${outlineColor}, 0 1px 0 ${outlineColor}`,
          transition: 'none',
        }}
      />
    </div>
  );
}
