'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';

// Bot body colors - military/earthy tones
const BOT_COLORS = [
  '#6b5b3a', '#556b2f', '#8b4513', '#696969',
  '#556b2f', '#8b6914', '#5d4e37', '#4a5d23',
  '#7a5c3e', '#5f6b2f', '#6b4226', '#4f4f4f',
  '#6e5c3a', '#4b5320', '#7b3f00', '#595959',
  '#6d5a3a', '#4f6b2f', '#8b5e3c', '#656565',
  '#6a5a3b', '#536b2f', '#7a4a2a', '#525252',
  '#695a39', '#516b2f', '#8b5033', '#5a5a5a',
  '#6b5b38', '#4e6b2f',
];

function BotMesh({ bot, colorIndex }: { bot: { id: string; position: { x: number; y: number; z: number }; rotation: number; health: number; shield: number; isAlive: boolean; name: string }; colorIndex: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const color = BOT_COLORS[colorIndex % BOT_COLORS.length];

  useFrame(() => {
    if (!groupRef.current || !bot.isAlive) return;
    const targetX = bot.position.x;
    const targetZ = bot.position.z;
    const targetY = bot.position.y;

    groupRef.current.position.lerp(
      new THREE.Vector3(targetX, targetY, targetZ),
      0.3
    );

    groupRef.current.rotation.y = bot.rotation;
  });

  if (!bot.isAlive) return null;

  return (
    <group ref={groupRef} position={[bot.position.x, bot.position.y, bot.position.z]}>
      {/* Body - capsule/cylinder */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.4, 1.4, 8]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Head - sphere */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshStandardMaterial color="#c4956a" roughness={0.6} metalness={0.1} />
      </mesh>

      {/* Helmet */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <sphereGeometry args={[0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.3} />
      </mesh>

      {/* Weapon - held in front */}
      <group position={[0.3, 1.1, -0.4]}>
        <mesh castShadow>
          <boxGeometry args={[0.08, 0.08, 0.5]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, -0.3]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 0.12, 6]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>

      {/* Left arm */}
      <mesh position={[-0.45, 1.1, -0.1]} castShadow>
        <cylinderGeometry args={[0.08, 0.07, 0.6, 6]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Right arm */}
      <mesh position={[0.45, 1.1, -0.1]} castShadow>
        <cylinderGeometry args={[0.08, 0.07, 0.6, 6]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Health bar background */}
      <mesh position={[0, 2.5, 0]}>
        <planeGeometry args={[1.0, 0.1]} />
        <meshBasicMaterial color="#333333" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Health bar fill */}
      <mesh position={[(bot.health / 100) * 0.5 - 0.5, 2.5, 0.01]}>
        <planeGeometry args={[(bot.health / 100) * 1.0, 0.1]} />
        <meshBasicMaterial
          color={bot.health > 60 ? '#44ff44' : bot.health > 30 ? '#ffaa00' : '#ff4444'}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Shield bar (if any) */}
      {bot.shield > 0 && (
        <>
          <mesh position={[0, 2.65, 0]}>
            <planeGeometry args={[1.0, 0.07]} />
            <meshBasicMaterial color="#333333" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[(bot.shield / 100) * 0.5 - 0.5, 2.65, 0.01]}>
            <planeGeometry args={[(bot.shield / 100) * 1.0, 0.07]} />
            <meshBasicMaterial color="#4488ff" side={THREE.DoubleSide} />
          </mesh>
        </>
      )}

      {/* Name label background */}
      <mesh position={[0, 2.35, 0]}>
        <planeGeometry args={[1.4, 0.18]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function BotModel() {
  const bots = useGameStore((s) => s.bots);
  const player = useGameStore((s) => s.player);
  const cameraYaw = useGameStore((s) => s.cameraYaw);

  const aliveBots = useMemo(() => bots.filter((b) => b.isAlive), [bots]);

  return (
    <group>
      {aliveBots.map((bot, index) => (
        <BotMesh key={bot.id} bot={bot} colorIndex={index} />
      ))}
    </group>
  );
}
