'use client';

import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { WEAPONS, RARITY_COLORS } from '@/game/constants';
import { terrainNoise } from '@/game/terrain';

// Military outfit color palettes - each palette has: shirt, vest, pants
const OUTFIT_PALETTES = [
  { shirt: '#4a6741', vest: '#3d4a2a', pants: '#3a4a2a' },   // Olive green
  { shirt: '#8b7d55', vest: '#6b5c3a', pants: '#6b5c3a' },   // Tan/desert
  { shirt: '#5a5a5a', vest: '#404040', pants: '#484848' },    // Gray urban
  { shirt: '#6b4226', vest: '#5a3520', pants: '#5a3520' },    // Brown woodland
  { shirt: '#2d5a1e', vest: '#1e4a12', pants: '#1e4a12' },    // Dark green
  { shirt: '#7a6b4a', vest: '#5a4c32', pants: '#5a4c32' },    // Khaki
  { shirt: '#4a4a4a', vest: '#333333', pants: '#383838' },    // Charcoal
  { shirt: '#6e5c3a', vest: '#5a4a2e', pants: '#5a4a2e' },    // Coyote brown
];

/** Weapon model sub-component for bots */
function BotWeaponModel({ weaponType }: { weaponType: string }) {
  const weaponDef = WEAPONS[weaponType];
  const rarityColor = weaponDef ? RARITY_COLORS[weaponDef.rarity] : '#9ca3af';

  switch (weaponType) {
    case 'pistol':
      return (
        <group>
          <mesh position={[0, -0.06, 0.04]} castShadow>
            <boxGeometry args={[0.04, 0.1, 0.05]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.02, -0.06]} castShadow>
            <boxGeometry args={[0.04, 0.04, 0.14]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.25} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.02, -0.15]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.05, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.02, -0.08]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshStandardMaterial color={rarityColor} emissive={rarityColor} emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        </group>
      );

    case 'ar':
      return (
        <group>
          <mesh position={[0, 0, -0.12]} castShadow>
            <boxGeometry args={[0.05, 0.05, 0.4]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.01, 0.15]} castShadow>
            <boxGeometry args={[0.04, 0.06, 0.14]} />
            <meshStandardMaterial color="#3d3020" roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.07, -0.04]} castShadow>
            <boxGeometry args={[0.03, 0.08, 0.035]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.01, -0.36]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.18, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.04, -0.12]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color={rarityColor} emissive={rarityColor} emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        </group>
      );

    case 'shotgun':
      return (
        <group>
          <mesh position={[0, 0, -0.1]} castShadow>
            <boxGeometry args={[0.055, 0.055, 0.3]} />
            <meshStandardMaterial color="#2a2020" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.01, -0.3]} castShadow>
            <cylinderGeometry args={[0.02, 0.022, 0.2, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.025, -0.18]} castShadow>
            <boxGeometry args={[0.05, 0.035, 0.08]} />
            <meshStandardMaterial color="#3d2b1a" roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.01, 0.12]} castShadow>
            <boxGeometry args={[0.045, 0.06, 0.12]} />
            <meshStandardMaterial color="#3d2b1a" roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.04, -0.08]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color={rarityColor} emissive={rarityColor} emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        </group>
      );

    case 'sniper':
      return (
        <group>
          <mesh position={[0, 0, -0.16]} castShadow>
            <boxGeometry args={[0.04, 0.045, 0.48]} />
            <meshStandardMaterial color="#1a1a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.01, -0.46]} castShadow>
            <cylinderGeometry args={[0.01, 0.012, 0.3, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.15} metalness={0.95} />
          </mesh>
          <mesh position={[0, 0.045, -0.08]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.1, 8]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.17]} castShadow>
            <boxGeometry args={[0.035, 0.05, 0.15]} />
            <meshStandardMaterial color="#2a2018" roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.04, -0.04]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color={rarityColor} emissive={rarityColor} emissiveIntensity={0.8} transparent opacity={0.6} />
          </mesh>
        </group>
      );

    case 'smg':
      return (
        <group>
          <mesh position={[0, 0, -0.06]} castShadow>
            <boxGeometry args={[0.045, 0.05, 0.2]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.01, -0.18]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.08, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.06, -0.01]} castShadow>
            <boxGeometry args={[0.028, 0.07, 0.03]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.01, 0.12]} castShadow>
            <boxGeometry args={[0.032, 0.035, 0.08]} />
            <meshStandardMaterial color="#333333" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.04, -0.04]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color={rarityColor} emissive={rarityColor} emissiveIntensity={0.6} transparent opacity={0.5} />
          </mesh>
        </group>
      );

    default:
      return (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.04, 0.25]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, -0.16]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.08, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      );
  }
}

function BotMesh({ bot, colorIndex }: { bot: { id: string; position: { x: number; y: number; z: number }; rotation: number; health: number; shield: number; isAlive: boolean; name: string; weapon: string; velocity: { x: number; y: number; z: number } }; colorIndex: number }) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const barsRef = useRef<THREE.Group>(null);
  const walkCycle = useRef(0);

  // Select outfit palette deterministically based on bot position
  const outfit = useMemo(() => {
    const paletteIdx = Math.abs(Math.floor(terrainNoise(bot.position.x * 0.1, bot.position.z * 0.1) * OUTFIT_PALETTES.length)) % OUTFIT_PALETTES.length;
    return OUTFIT_PALETTES[paletteIdx];
  }, [bot.position.x, bot.position.z]);

  // Get weapon info
  const weaponDef = WEAPONS[bot.weapon];
  const rarityColor = weaponDef ? RARITY_COLORS[weaponDef.rarity] : '#9ca3af';

  useFrame((_, delta) => {
    if (!groupRef.current || !bot.isAlive) return;

    // Position interpolation
    const targetX = bot.position.x;
    const targetZ = bot.position.z;
    const targetY = bot.position.y;
    groupRef.current.position.lerp(
      new THREE.Vector3(targetX, targetY, targetZ),
      0.3
    );

    groupRef.current.rotation.y = bot.rotation;

    // Walking animation
    const speed = Math.sqrt(bot.velocity.x ** 2 + bot.velocity.z ** 2);
    if (speed > 1) {
      walkCycle.current += delta * speed * 0.8;
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(walkCycle.current) * 0.5;
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -Math.sin(walkCycle.current) * 0.5;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -Math.sin(walkCycle.current) * 0.3;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = Math.sin(walkCycle.current) * 0.15;
      }
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 0.9;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 0.9;
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 0.9;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 0.9;
      walkCycle.current *= 0.95;
    }

    // Billboard bars and name toward camera
    if (barsRef.current) {
      barsRef.current.quaternion.copy(camera.quaternion);
    }
  });

  if (!bot.isAlive) return null;

  const healthColor = bot.health > 60 ? '#44ff44' : bot.health > 30 ? '#ffaa00' : '#ff4444';

  return (
    <group ref={groupRef} position={[bot.position.x, bot.position.y, bot.position.z]}>
      {/* ===== TORSO ===== */}
      {/* Tactical vest */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[0.55, 0.5, 0.32]} />
        <meshStandardMaterial color={outfit.vest} roughness={0.7} metalness={0.15} />
      </mesh>
      {/* Vest front plate */}
      <mesh position={[0, 1.15, -0.17]} castShadow>
        <boxGeometry args={[0.4, 0.35, 0.03]} />
        <meshStandardMaterial color={outfit.vest} roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Shirt */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.15, 8]} />
        <meshStandardMaterial color={outfit.shirt} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* ===== HEAD ===== */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.15, 8]} />
        <meshStandardMaterial color="#b8876a" roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.72, 0]} castShadow>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#b8876a" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Helmet - matches outfit color */}
      <mesh position={[0, 1.82, 0]} castShadow>
        <sphereGeometry args={[0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={outfit.vest} roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Helmet brim */}
      <mesh position={[0, 1.78, -0.08]} castShadow>
        <boxGeometry args={[0.5, 0.03, 0.15]} />
        <meshStandardMaterial color={outfit.vest} roughness={0.5} metalness={0.3} />
      </mesh>

      {/* ===== LEFT ARM ===== */}
      <group ref={leftArmRef} position={[-0.35, 1.35, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.065, 0.35, 8]} />
          <meshStandardMaterial color={outfit.shirt} roughness={0.7} metalness={0.15} />
        </mesh>
        <mesh position={[0, -0.5, -0.05]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.3, 8]} />
          <meshStandardMaterial color={outfit.shirt} roughness={0.7} metalness={0.15} />
        </mesh>
        <mesh position={[0, -0.68, -0.08]} castShadow>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#b8876a" roughness={0.6} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== RIGHT ARM ===== */}
      <group ref={rightArmRef} position={[0.35, 1.35, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.065, 0.35, 8]} />
          <meshStandardMaterial color={outfit.shirt} roughness={0.7} metalness={0.15} />
        </mesh>
        <mesh position={[0, -0.5, -0.1]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.3, 8]} />
          <meshStandardMaterial color={outfit.shirt} roughness={0.7} metalness={0.15} />
        </mesh>
        <mesh position={[0, -0.68, -0.14]} castShadow>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#b8876a" roughness={0.6} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== WEAPON ===== */}
      <group position={[0.3, 1.0, -0.35]} rotation={[0.1, 0, 0]}>
        <BotWeaponModel weaponType={bot.weapon} />
        {weaponDef && (
          <pointLight
            color={rarityColor}
            intensity={0.2}
            distance={1.5}
            decay={2}
          />
        )}
      </group>

      {/* ===== LEFT LEG ===== */}
      <group ref={leftLegRef} position={[-0.14, 0.88, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.08, 0.4, 8]} />
          <meshStandardMaterial color={outfit.pants} roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.58, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.065, 0.38, 8]} />
          <meshStandardMaterial color={outfit.pants} roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.82, -0.03]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.16]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== RIGHT LEG ===== */}
      <group ref={rightLegRef} position={[0.14, 0.88, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.08, 0.4, 8]} />
          <meshStandardMaterial color={outfit.pants} roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.58, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.065, 0.38, 8]} />
          <meshStandardMaterial color={outfit.pants} roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.82, -0.03]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.16]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== BILLBOARD BARS + NAME ===== */}
      <group ref={barsRef} position={[0, 2.3, 0]}>
        {/* Name tag background */}
        <mesh position={[0, 0.35, 0]}>
          <planeGeometry args={[1.2, 0.16]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.5} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        {/* Name tag text as a bright colored bar (simplified, visible at distance) */}
        <mesh position={[0, 0.35, 0.005]}>
          <planeGeometry args={[1.0 * Math.min(1, bot.name.length / 10), 0.1]} />
          <meshBasicMaterial color="#ff6644" side={THREE.DoubleSide} depthTest={false} />
        </mesh>

        {/* Health bar background */}
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[1.0, 0.12]} />
          <meshBasicMaterial color="#222222" transparent opacity={0.8} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        {/* Health bar fill */}
        <mesh position={[(bot.health / 100) * 0.5 - 0.5, 0, 0.005]}>
          <planeGeometry args={[(bot.health / 100) * 1.0, 0.1]} />
          <meshBasicMaterial color={healthColor} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        {/* Health bar border */}
        <mesh position={[0, 0, 0.003]}>
          <planeGeometry args={[1.02, 0.14]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.4} side={THREE.DoubleSide} depthTest={false} />
        </mesh>

        {/* Shield bar */}
        {bot.shield > 0 && (
          <>
            <mesh position={[0, -0.16, 0]}>
              <planeGeometry args={[1.0, 0.09]} />
              <meshBasicMaterial color="#222222" transparent opacity={0.8} side={THREE.DoubleSide} depthTest={false} />
            </mesh>
            <mesh position={[(bot.shield / 100) * 0.5 - 0.5, -0.16, 0.005]}>
              <planeGeometry args={[(bot.shield / 100) * 1.0, 0.07]} />
              <meshBasicMaterial color="#4488ff" side={THREE.DoubleSide} depthTest={false} />
            </mesh>
            <mesh position={[0, -0.16, 0.003]}>
              <planeGeometry args={[1.02, 0.11]} />
              <meshBasicMaterial color="#000000" transparent opacity={0.4} side={THREE.DoubleSide} depthTest={false} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

export default function BotModel() {
  const bots = useGameStore((s) => s.bots);
  const aliveBots = useMemo(() => bots.filter((b) => b.isAlive), [bots]);

  return (
    <group>
      {aliveBots.map((bot, index) => (
        <BotMesh key={bot.id} bot={bot} colorIndex={index} />
      ))}
    </group>
  );
}
