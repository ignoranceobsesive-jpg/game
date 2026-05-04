'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { SUPPLY_DROP_INTERVAL, SUPPLY_DROP_HEIGHT, SUPPLY_DROP_SPEED, WEAPONS } from '@/game/constants';
import { getTerrainHeight } from '@/game/terrain';
import World from './World';
import PlayerModel from './PlayerModel';
import BotModel from './BotModel';
import Environment from './Environment';
import PlayerController from './PlayerController';
import BotAI from './BotAI';
import HUD from './HUD';
import Crosshair from './Crosshair';
import LobbyScreen from './LobbyScreen';
import GameOverScreen from './GameOverScreen';
import type { LootItem } from '@/game/types';

// ============================================
// SUPPLY DROP SYSTEM
// ============================================
function SupplyDropSystem() {
  const lastDropTime = useRef(0);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== 'playing') return;

    const now = Date.now();

    // Spawn new supply drop
    if (now - lastDropTime.current >= SUPPLY_DROP_INTERVAL) {
      lastDropTime.current = now;

      // Random position within zone
      const zone = state.zone;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * zone.currentRadius * 0.7;
      const targetX = zone.center.x + Math.cos(angle) * dist;
      const targetZ = zone.center.z + Math.sin(angle) * dist;

      const dropId = `supply-${now}`;

      // Generate legendary loot
      const lootItems: LootItem[] = [
        {
          id: `${dropId}-loot-0`,
          type: 'weapon',
          subType: Math.random() < 0.5 ? 'sniper' : 'lmg',
          position: { x: targetX, y: 0.3, z: targetZ },
          isPicked: false,
          rarity: 'legendary',
        },
        {
          id: `${dropId}-loot-1`,
          type: 'shield',
          subType: 'shield50',
          position: { x: targetX + 1, y: 0.3, z: targetZ },
          isPicked: false,
          rarity: 'rare',
        },
        {
          id: `${dropId}-loot-2`,
          type: 'health',
          subType: 'medkit',
          position: { x: targetX - 1, y: 0.3, z: targetZ },
          isPicked: false,
          rarity: 'rare',
        },
      ];

      state.addSupplyDrop({
        id: dropId,
        position: { x: targetX, y: SUPPLY_DROP_HEIGHT, z: targetZ },
        targetPosition: { x: targetX, y: getTerrainHeight(targetX, targetZ), z: targetZ },
        isLanded: false,
        loot: lootItems,
        isClaimed: false,
      });

      // Also add the loot to the main loot array
      state.addLoot(lootItems);
    }

    // Update existing supply drops
    for (const drop of state.supplyDrops) {
      if (drop.isLanded) continue;

      const newY = drop.position.y - SUPPLY_DROP_SPEED * delta;
      const targetY = drop.targetPosition.y;

      if (newY <= targetY) {
        state.updateSupplyDrop(drop.id, {
          position: { ...drop.position, y: targetY },
          isLanded: true,
        });
      } else {
        state.updateSupplyDrop(drop.id, {
          position: { ...drop.position, y: newY },
        });
      }
    }
  });

  return null;
}

// ============================================
// GRENADE SYSTEM
// ============================================
function GrenadeSystem() {
  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== 'playing') return;

    const dt = Math.min(delta, 0.05);

    for (const grenade of state.grenades) {
      if (grenade.hasExploded) continue;

      // Update fuse
      const newFuseTime = grenade.fuseTime - dt;

      if (newFuseTime <= 0) {
        state.explodeGrenade(grenade.id);
        continue;
      }

      // Update position with gravity
      const newVelY = grenade.velocity.y - 15 * dt; // Gravity
      const newX = grenade.position.x + grenade.velocity.x * dt;
      const newY = grenade.position.y + newVelY * dt;
      const newZ = grenade.position.z + grenade.velocity.z * dt;

      // Ground bounce
      const terrainY = getTerrainHeight(newX, newZ);
      let finalVelY = newVelY;
      let finalY = newY;
      if (newY <= terrainY + 0.1) {
        finalY = terrainY + 0.1;
        finalVelY = Math.abs(newVelY) * 0.3; // Bounce with damping
        // Reduce horizontal velocity on bounce
        state.updateGrenade(grenade.id, {
          position: { x: newX, y: finalY, z: newZ },
          velocity: {
            x: grenade.velocity.x * 0.7,
            y: finalVelY,
            z: grenade.velocity.z * 0.7,
          },
          fuseTime: newFuseTime,
        });
      } else {
        state.updateGrenade(grenade.id, {
          position: { x: newX, y: finalY, z: newZ },
          velocity: { x: grenade.velocity.x, y: finalVelY, z: grenade.velocity.z },
          fuseTime: newFuseTime,
        });
      }
    }
  });

  return null;
}

function GameScene() {
  return (
    <>
      <Environment />
      <World />
      <PlayerModel />
      <BotModel />
      <PlayerController />
      <BotAI />
      <SupplyDropSystem />
      <GrenadeSystem />
    </>
  );
}

function LoadingScreen() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#333" wireframe />
    </mesh>
  );
}

export default function Game() {
  const gameState = useGameStore((s) => s.gameState);

  if (gameState === 'lobby') {
    return <LobbyScreen />;
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      <Canvas
        shadows
        camera={{ fov: 70, near: 0.1, far: 800 }}
        style={{ width: '100%', height: '100%' }}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.2;
        }}
      >
        <Suspense fallback={<LoadingScreen />}>
          <GameScene />
        </Suspense>
      </Canvas>

      {/* UI Overlays */}
      {gameState === 'playing' && (
        <>
          <HUD />
          <Crosshair />
        </>
      )}

      {gameState === 'dropping' && (
        <ParachuteHUD />
      )}

      {gameState === 'gameover' && (
        <GameOverScreen />
      )}

      {gameState === 'spectating' && (
        <HUD />
      )}

      {/* Click to start overlay */}
      {(gameState === 'playing' || gameState === 'dropping') && (
        <ClickToStartOverlay />
      )}
    </div>
  );
}

function ParachuteHUD() {
  const player = useGameStore((s) => s.player);
  const terrainY = getTerrainHeight(player.position.x, player.position.z);
  const altitude = Math.max(0, player.position.y - terrainY);

  return (
    <div className="fixed inset-0 pointer-events-none z-40">
      {/* Altitude indicator */}
      <div
        className="absolute top-1/2 right-8 -translate-y-1/2 flex flex-col items-center gap-1"
        style={{
          backgroundColor: 'rgba(0,0,0,0.5)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: 6,
          padding: '8px 12px',
          backdropFilter: 'blur(4px)',
        }}
      >
        <span className="text-[9px] font-bold tracking-wider" style={{ color: 'rgba(255,255,255,0.4)' }}>ALT</span>
        <span className="text-xl font-black tabular-nums" style={{ color: altitude < 50 ? '#ef4444' : '#fff' }}>
          {Math.floor(altitude)}
        </span>
        <span className="text-[8px]" style={{ color: 'rgba(255,255,255,0.3)' }}>m</span>
      </div>

      {/* Deploy parachute prompt */}
      {!player.parachuteDeployed && altitude < 80 && (
        <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <div
            className="px-6 py-3 rounded-lg text-base font-bold tracking-wider"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.2)',
              border: '2px solid rgba(245, 158, 11, 0.6)',
              color: '#f59e0b',
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
          >
            PRESS SPACE TO DEPLOY
          </div>
        </div>
      )}

      {player.parachuteDeployed && (
        <div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 px-4 py-2 rounded-md text-sm font-bold"
          style={{
            backgroundColor: 'rgba(34, 197, 94, 0.15)',
            border: '1px solid rgba(34, 197, 94, 0.4)',
            color: '#22c55e',
          }}
        >
          🪂 PARACHUTE DEPLOYED - WASD to steer
        </div>
      )}

      {/* Dropping title */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
        <span
          className="text-2xl font-black tracking-[0.15em]"
          style={{
            background: 'linear-gradient(180deg, #ffd700 0%, #f59e0b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          AIRBORNE
        </span>
        <span className="text-xs tracking-wider" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Choose your landing zone
        </span>
      </div>
    </div>
  );
}

function ClickToStartOverlay() {
  const playerIsAlive = useGameStore((s) => s.player.isAlive);

  if (!playerIsAlive) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center cursor-pointer"
      id="click-to-start-overlay"
      style={{ pointerEvents: 'auto' }}
      onClick={() => {
        const canvas = document.querySelector('canvas');
        if (canvas) canvas.requestPointerLock();
        const overlay = document.getElementById('click-to-start-overlay');
        if (overlay) overlay.style.display = 'none';
      }}
    >
      <div className="bg-black/70 text-white px-8 py-4 rounded-lg text-xl font-bold animate-pulse">
        Click to Play
      </div>
    </div>
  );
}
