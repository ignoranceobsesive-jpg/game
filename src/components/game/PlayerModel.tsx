'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { WEAPONS, RARITY_COLORS } from '@/game/constants';

/** Weapon model sub-component - renders different geometry per weapon type */
function WeaponModel({ weaponType }: { weaponType: string }) {
  const weaponDef = WEAPONS[weaponType];
  const rarityColor = weaponDef ? RARITY_COLORS[weaponDef.rarity] : '#9ca3af';

  switch (weaponType) {
    case 'pistol':
      return (
        <group>
          {/* Pistol grip */}
          <mesh position={[0, -0.08, 0.04]} castShadow>
            <boxGeometry args={[0.04, 0.12, 0.06]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Pistol slide */}
          <mesh position={[0, 0.02, -0.08]} castShadow>
            <boxGeometry args={[0.04, 0.05, 0.16]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.25} metalness={0.8} />
          </mesh>
          {/* Barrel */}
          <mesh position={[0, 0.02, -0.18]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.06, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Rarity glow point */}
          <mesh position={[0, 0.02, -0.1]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial
              color={rarityColor}
              emissive={rarityColor}
              emissiveIntensity={0.8}
              transparent
              opacity={0.6}
            />
          </mesh>
        </group>
      );

    case 'ar':
      return (
        <group>
          {/* AR body */}
          <mesh position={[0, 0, -0.15]} castShadow>
            <boxGeometry args={[0.05, 0.06, 0.45]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          {/* Stock */}
          <mesh position={[0, 0.01, 0.18]} castShadow>
            <boxGeometry args={[0.04, 0.07, 0.16]} />
            <meshStandardMaterial color="#3d3020" roughness={0.6} metalness={0.2} />
          </mesh>
          {/* Magazine */}
          <mesh position={[0, -0.08, -0.05]} castShadow>
            <boxGeometry args={[0.035, 0.1, 0.04]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
          </mesh>
          {/* Barrel */}
          <mesh position={[0, 0.01, -0.42]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.2, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Handguard */}
          <mesh position={[0, 0, -0.3]} castShadow>
            <boxGeometry args={[0.045, 0.05, 0.15]} />
            <meshStandardMaterial color="#333333" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Rarity glow */}
          <mesh position={[0, 0.04, -0.15]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshStandardMaterial
              color={rarityColor}
              emissive={rarityColor}
              emissiveIntensity={0.8}
              transparent
              opacity={0.6}
            />
          </mesh>
        </group>
      );

    case 'shotgun':
      return (
        <group>
          {/* Shotgun body */}
          <mesh position={[0, 0, -0.12]} castShadow>
            <boxGeometry args={[0.06, 0.06, 0.35]} />
            <meshStandardMaterial color="#2a2020" roughness={0.4} metalness={0.7} />
          </mesh>
          {/* Wide barrel */}
          <mesh position={[0, 0.01, -0.35]} castShadow>
            <cylinderGeometry args={[0.02, 0.025, 0.25, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Pump */}
          <mesh position={[0, -0.03, -0.22]} castShadow>
            <boxGeometry args={[0.055, 0.04, 0.1]} />
            <meshStandardMaterial color="#3d2b1a" roughness={0.6} metalness={0.2} />
          </mesh>
          {/* Stock */}
          <mesh position={[0, 0.01, 0.14]} castShadow>
            <boxGeometry args={[0.05, 0.07, 0.15]} />
            <meshStandardMaterial color="#3d2b1a" roughness={0.6} metalness={0.2} />
          </mesh>
          {/* Rarity glow */}
          <mesh position={[0, 0.04, -0.1]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial
              color={rarityColor}
              emissive={rarityColor}
              emissiveIntensity={0.8}
              transparent
              opacity={0.6}
            />
          </mesh>
        </group>
      );

    case 'sniper':
      return (
        <group>
          {/* Sniper body */}
          <mesh position={[0, 0, -0.2]} castShadow>
            <boxGeometry args={[0.04, 0.05, 0.55]} />
            <meshStandardMaterial color="#1a1a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          {/* Very long barrel */}
          <mesh position={[0, 0.01, -0.55]} castShadow>
            <cylinderGeometry args={[0.01, 0.013, 0.35, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.15} metalness={0.95} />
          </mesh>
          {/* Scope */}
          <mesh position={[0, 0.05, -0.1]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Scope lens */}
          <mesh position={[0, 0.05, -0.165]}>
            <circleGeometry args={[0.02, 8]} />
            <meshStandardMaterial
              color="#4488ff"
              emissive="#2244aa"
              emissiveIntensity={0.5}
              roughness={0.1}
              metalness={1}
            />
          </mesh>
          {/* Stock */}
          <mesh position={[0, 0, 0.2]} castShadow>
            <boxGeometry args={[0.04, 0.06, 0.18]} />
            <meshStandardMaterial color="#2a2018" roughness={0.5} metalness={0.2} />
          </mesh>
          {/* Bipod legs */}
          <mesh position={[-0.04, -0.06, -0.25]} rotation={[0.3, 0, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.1, 4]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0.04, -0.06, -0.25]} rotation={[0.3, 0, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.1, 4]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.8} />
          </mesh>
          {/* Rarity glow */}
          <mesh position={[0, 0.05, -0.05]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshStandardMaterial
              color={rarityColor}
              emissive={rarityColor}
              emissiveIntensity={1.0}
              transparent
              opacity={0.7}
            />
          </mesh>
        </group>
      );

    case 'smg':
      return (
        <group>
          {/* SMG compact body */}
          <mesh position={[0, 0, -0.08]} castShadow>
            <boxGeometry args={[0.05, 0.06, 0.22]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Short barrel */}
          <mesh position={[0, 0.01, -0.22]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.1, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Magazine */}
          <mesh position={[0, -0.07, -0.02]} castShadow>
            <boxGeometry args={[0.03, 0.08, 0.035]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.6} />
          </mesh>
          {/* Folding stock */}
          <mesh position={[0, 0.01, 0.14]} castShadow>
            <boxGeometry args={[0.035, 0.04, 0.1]} />
            <meshStandardMaterial color="#333333" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Rarity glow */}
          <mesh position={[0, 0.04, -0.05]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshStandardMaterial
              color={rarityColor}
              emissive={rarityColor}
              emissiveIntensity={0.8}
              transparent
              opacity={0.6}
            />
          </mesh>
        </group>
      );

    default:
      // Fallback generic weapon
      return (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.04, 0.04, 0.3]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, -0.2]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.1, 6]} />
            <meshStandardMaterial color="#111111" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      );
  }
}

export default function PlayerModel() {
  const player = useGameStore((s) => s.player);
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const barsRef = useRef<THREE.Group>(null);
  const walkCycle = useRef(0);

  // Get current weapon type
  const currentWeapon = player.weapons[player.activeWeaponIndex];
  const weaponType = currentWeapon?.type || 'pistol';
  const weaponDef = currentWeapon ? WEAPONS[currentWeapon.type] : null;
  const rarityColor = weaponDef ? RARITY_COLORS[weaponDef.rarity] : '#9ca3af';

  // Smoothly interpolate position + walking animation
  useFrame((_, delta) => {
    if (!groupRef.current || !player.isAlive) return;

    // Position interpolation
    const targetX = player.position.x;
    const targetZ = player.position.z;
    const targetY = player.position.y;
    groupRef.current.position.lerp(
      new THREE.Vector3(targetX, targetY, targetZ),
      0.3
    );

    // Rotate to face movement direction / camera direction
    groupRef.current.rotation.y = player.rotation;

    // Walking animation
    const speed = Math.sqrt(player.velocity.x ** 2 + player.velocity.z ** 2);
    if (speed > 1) {
      walkCycle.current += delta * speed * 0.8;

      // Left leg swings forward/back
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(walkCycle.current) * 0.5;
      }
      // Right leg opposite phase
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = -Math.sin(walkCycle.current) * 0.5;
      }
      // Left arm swings opposite to left leg
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -Math.sin(walkCycle.current) * 0.3;
      }
      // Right arm (weapon arm) less swing
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = Math.sin(walkCycle.current) * 0.15;
      }
    } else {
      // Idle - gradually return to 0
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 0.9;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 0.9;
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 0.9;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 0.9;
      walkCycle.current *= 0.95;
    }

    // Billboard the health/shield bars toward camera
    if (barsRef.current) {
      barsRef.current.quaternion.copy(camera.quaternion);
    }
  });

  if (!player.isAlive) return null;

  // Health color
  const healthColor = player.health > 60 ? '#44ff44' : player.health > 30 ? '#ffaa00' : '#ff4444';

  return (
    <group ref={groupRef} position={[player.position.x, player.position.y, player.position.z]}>
      {/* ===== TORSO ===== */}
      {/* Tactical vest (outer) */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[0.55, 0.5, 0.32]} />
        <meshStandardMaterial color="#3d4a2a" roughness={0.7} metalness={0.15} />
      </mesh>
      {/* Vest detail - front plate */}
      <mesh position={[0, 1.15, -0.17]} castShadow>
        <boxGeometry args={[0.4, 0.35, 0.03]} />
        <meshStandardMaterial color="#4a5530" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Shirt underneath (visible at shoulders/neck) */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.15, 8]} />
        <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* ===== HEAD ===== */}
      {/* Neck */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.15, 8]} />
        <meshStandardMaterial color="#c4956a" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.72, 0]} castShadow>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#c4956a" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0, 1.82, 0]} castShadow>
        <sphereGeometry args={[0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3d5c35" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Helmet brim */}
      <mesh position={[0, 1.78, -0.08]} castShadow>
        <boxGeometry args={[0.5, 0.03, 0.15]} />
        <meshStandardMaterial color="#3d5c35" roughness={0.5} metalness={0.3} />
      </mesh>

      {/* ===== LEFT ARM (separate group for animation) ===== */}
      <group ref={leftArmRef} position={[-0.35, 1.35, 0]}>
        {/* Upper arm */}
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.065, 0.35, 8]} />
          <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.15} />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, -0.5, -0.05]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.3, 8]} />
          <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.15} />
        </mesh>
        {/* Hand */}
        <mesh position={[0, -0.68, -0.08]} castShadow>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#c4956a" roughness={0.6} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== RIGHT ARM (weapon arm, separate group for animation) ===== */}
      <group ref={rightArmRef} position={[0.35, 1.35, 0]}>
        {/* Upper arm */}
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.065, 0.35, 8]} />
          <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.15} />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, -0.5, -0.1]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.3, 8]} />
          <meshStandardMaterial color="#4a6741" roughness={0.7} metalness={0.15} />
        </mesh>
        {/* Hand */}
        <mesh position={[0, -0.68, -0.14]} castShadow>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#c4956a" roughness={0.6} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== WEAPON (attached to right hand area) ===== */}
      <group position={[0.3, 1.0, -0.35]} rotation={[0.1, 0, 0]}>
        <WeaponModel weaponType={weaponType} />
        {/* Weapon rarity ambient glow */}
        {weaponDef && (
          <pointLight
            color={rarityColor}
            intensity={0.3}
            distance={2}
            decay={2}
          />
        )}
      </group>

      {/* ===== LEFT LEG (separate group for animation) ===== */}
      <group ref={leftLegRef} position={[-0.14, 0.88, 0]}>
        {/* Upper leg */}
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.08, 0.4, 8]} />
          <meshStandardMaterial color="#3a4a2a" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Lower leg */}
        <mesh position={[0, -0.58, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.065, 0.38, 8]} />
          <meshStandardMaterial color="#3a4a2a" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Boot */}
        <mesh position={[0, -0.82, -0.03]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.16]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== RIGHT LEG (separate group for animation) ===== */}
      <group ref={rightLegRef} position={[0.14, 0.88, 0]}>
        {/* Upper leg */}
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.08, 0.4, 8]} />
          <meshStandardMaterial color="#3a4a2a" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Lower leg */}
        <mesh position={[0, -0.58, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.065, 0.38, 8]} />
          <meshStandardMaterial color="#3a4a2a" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Boot */}
        <mesh position={[0, -0.82, -0.03]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.16]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} metalness={0.1} />
        </mesh>
      </group>

      {/* ===== HEALTH BAR (billboards toward camera) ===== */}
      <group ref={barsRef} position={[0, 2.3, 0]}>
        {/* Health bar background */}
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[1.0, 0.12]} />
          <meshBasicMaterial color="#222222" transparent opacity={0.8} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        {/* Health bar fill */}
        <mesh position={[(player.health / 100) * 0.5 - 0.5, 0, 0.005]}>
          <planeGeometry args={[(player.health / 100) * 1.0, 0.1]} />
          <meshBasicMaterial color={healthColor} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        {/* Health bar border */}
        <mesh position={[0, 0, 0.003]}>
          <planeGeometry args={[1.02, 0.14]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.4} side={THREE.DoubleSide} depthTest={false} />
        </mesh>

        {/* Shield bar (if any) */}
        {player.shield > 0 && (
          <>
            <mesh position={[0, 0.16, 0]}>
              <planeGeometry args={[1.0, 0.09]} />
              <meshBasicMaterial color="#222222" transparent opacity={0.8} side={THREE.DoubleSide} depthTest={false} />
            </mesh>
            <mesh position={[(player.shield / 100) * 0.5 - 0.5, 0.16, 0.005]}>
              <planeGeometry args={[(player.shield / 100) * 1.0, 0.07]} />
              <meshBasicMaterial color="#4488ff" side={THREE.DoubleSide} depthTest={false} />
            </mesh>
            <mesh position={[0, 0.16, 0.003]}>
              <planeGeometry args={[1.02, 0.11]} />
              <meshBasicMaterial color="#000000" transparent opacity={0.4} side={THREE.DoubleSide} depthTest={false} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}
