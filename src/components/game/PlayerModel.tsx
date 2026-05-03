'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';

export default function PlayerModel() {
  const player = useGameStore((s) => s.player);
  const groupRef = useRef<THREE.Group>(null);

  // Smoothly interpolate position
  useFrame(() => {
    if (!groupRef.current || !player.isAlive) return;
    const targetX = player.position.x;
    const targetZ = player.position.z;
    const targetY = player.position.y;

    groupRef.current.position.lerp(
      new THREE.Vector3(targetX, targetY, targetZ),
      0.3
    );

    // Rotate to face movement direction / camera direction
    groupRef.current.rotation.y = player.rotation;
  });

  if (!player.isAlive) return null;

  return (
    <group ref={groupRef} position={[player.position.x, player.position.y, player.position.z]}>
      {/* Body - capsule/cylinder */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.4, 1.4, 8]} />
        <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Head - sphere */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshStandardMaterial color="#d4a574" roughness={0.6} metalness={0.1} />
      </mesh>

      {/* Helmet */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <sphereGeometry args={[0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3d5c35" roughness={0.5} metalness={0.3} />
      </mesh>

      {/* Weapon - held in front */}
      <group position={[0.3, 1.1, -0.4]} rotation={[0, 0, 0]}>
        {/* Weapon body */}
        <mesh castShadow>
          <boxGeometry args={[0.08, 0.08, 0.6]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Barrel */}
        <mesh position={[0, 0, -0.35]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 0.15, 6]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>

      {/* Left arm */}
      <mesh position={[-0.45, 1.1, -0.1]} castShadow>
        <cylinderGeometry args={[0.08, 0.07, 0.6, 6]} />
        <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Right arm */}
      <mesh position={[0.45, 1.1, -0.1]} castShadow>
        <cylinderGeometry args={[0.08, 0.07, 0.6, 6]} />
        <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.2} />
      </mesh>

      {/* Health bar background */}
      <mesh position={[0, 2.5, 0]}>
        <planeGeometry args={[1.0, 0.1]} />
        <meshBasicMaterial color="#333333" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Health bar fill */}
      <mesh position={[(player.health / 100) * 0.5 - 0.5, 2.5, 0.01]}>
        <planeGeometry args={[(player.health / 100) * 1.0, 0.1]} />
        <meshBasicMaterial
          color={player.health > 60 ? '#44ff44' : player.health > 30 ? '#ffaa00' : '#ff4444'}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Shield bar (if any) */}
      {player.shield > 0 && (
        <>
          <mesh position={[0, 2.65, 0]}>
            <planeGeometry args={[1.0, 0.07]} />
            <meshBasicMaterial color="#333333" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[(player.shield / 100) * 0.5 - 0.5, 2.65, 0.01]}>
            <planeGeometry args={[(player.shield / 100) * 1.0, 0.07]} />
            <meshBasicMaterial color="#4488ff" side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
    </group>
  );
}
