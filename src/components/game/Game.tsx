// ============================================
// BATTLE ROYALE - MAIN GAME COMPONENT
// ============================================

'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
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

function GameScene() {
  return (
    <>
      <Environment />
      <World />
      <PlayerModel />
      <BotModel />
      <PlayerController />
      <BotAI />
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
      {/* 3D Canvas */}
      <Canvas
        shadows
        camera={{ fov: 70, near: 0.1, far: 500 }}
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

      {gameState === 'gameover' && (
        <>
          <GameOverScreen />
        </>
      )}

      {gameState === 'spectating' && (
        <>
          <HUD />
        </>
      )}

      {/* Click to start overlay */}
      {gameState === 'playing' && (
        <ClickToStartOverlay />
      )}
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
        if (canvas) {
          canvas.requestPointerLock();
        }
        const overlay = document.getElementById('click-to-start-overlay');
        if (overlay) {
          overlay.style.display = 'none';
        }
      }}
    >
      <div className="bg-black/70 text-white px-8 py-4 rounded-lg text-xl font-bold animate-pulse">
        Click to Play
      </div>
    </div>
  );
}
