'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { MAP_SIZE, RARITY_COLORS } from '@/game/constants';
import type { Bullet } from '@/game/types';

// ============================================
// TERRAIN
// ============================================
function Terrain() {
  const gridHelperRef = useRef<THREE.GridHelper>(null);

  return (
    <group>
      {/* Main ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[MAP_SIZE, MAP_SIZE]} />
        <meshStandardMaterial color="#4a7c3f" roughness={0.9} metalness={0} />
      </mesh>
      {/* Grid overlay for visual reference */}
      <gridHelper
        ref={gridHelperRef}
        args={[MAP_SIZE, 50, '#3a6c2f', '#3a6c2f']}
        position={[0, 0.01, 0]}
      />
      {/* Edge border / boundary indicator */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[MAP_SIZE / 2 - 1, MAP_SIZE / 2, 64]} />
        <meshStandardMaterial color="#8b4513" side={THREE.DoubleSide} transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

// ============================================
// BUILDINGS (Instanced)
// ============================================
function Buildings() {
  const buildings = useGameStore((s) => s.buildings);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const windowMeshRef = useRef<THREE.InstancedMesh>(null);

  const buildingData = useMemo(() => {
    return buildings.map((b) => ({
      position: new THREE.Vector3(b.position.x, b.height / 2, b.position.z),
      scale: new THREE.Vector3(b.width, b.height, b.depth),
      color: new THREE.Color(b.color),
    }));
  }, [buildings]);

  // Set instance matrices and colors
  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    buildingData.forEach((data, i) => {
      dummy.position.copy(data.position);
      dummy.scale.copy(data.scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, data.color);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [buildingData]);

  // Window instances - 2 windows per building face (4 faces)
  const windowData = useMemo(() => {
    const windows: { position: THREE.Vector3; color: THREE.Color }[] = [];
    buildings.forEach((b) => {
      const windowColor = new THREE.Color('#1a1a2e');
      // Front and back windows
      for (let row = 0; row < Math.floor(b.height / 3); row++) {
        const y = row * 3 + 2;
        // Front
        windows.push({
          position: new THREE.Vector3(b.position.x, y, b.position.z + b.depth / 2 + 0.01),
          color: windowColor,
        });
        // Back
        windows.push({
          position: new THREE.Vector3(b.position.x, y, b.position.z - b.depth / 2 - 0.01),
          color: windowColor,
        });
        // Left
        windows.push({
          position: new THREE.Vector3(b.position.x - b.width / 2 - 0.01, y, b.position.z),
          color: windowColor,
        });
        // Right
        windows.push({
          position: new THREE.Vector3(b.position.x + b.width / 2 + 0.01, y, b.position.z),
          color: windowColor,
        });
      }
    });
    return windows;
  }, [buildings]);

  useEffect(() => {
    if (!windowMeshRef.current || windowData.length === 0) return;
    const dummy = new THREE.Object3D();
    windowData.forEach((data, i) => {
      dummy.position.copy(data.position);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      windowMeshRef.current!.setMatrixAt(i, dummy.matrix);
      windowMeshRef.current!.setColorAt(i, data.color);
    });
    windowMeshRef.current.instanceMatrix.needsUpdate = true;
    if (windowMeshRef.current.instanceColor) windowMeshRef.current.instanceColor.needsUpdate = true;
  }, [windowData]);

  if (buildings.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, buildings.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.8} metalness={0.1} />
      </instancedMesh>
      {windowData.length > 0 && (
        <instancedMesh
          ref={windowMeshRef}
          args={[undefined, undefined, windowData.length]}
        >
          <planeGeometry args={[1.2, 1.2]} />
          <meshStandardMaterial roughness={0.3} metalness={0.5} emissive="#111133" emissiveIntensity={0.3} />
        </instancedMesh>
      )}
    </group>
  );
}

// ============================================
// TREES
// ============================================
function Trees() {
  const trees = useGameStore((s) => s.trees);

  if (trees.length === 0) return null;

  return (
    <group>
      {trees.map((tree) => (
        <group key={tree.id} position={[tree.position.x, 0, tree.position.z]}>
          {/* Trunk */}
          <mesh position={[0, tree.scale * 2, 0]} castShadow>
            <cylinderGeometry args={[tree.scale * 0.15, tree.scale * 0.25, tree.scale * 4, 6]} />
            <meshStandardMaterial color="#5c3d1e" roughness={0.9} />
          </mesh>
          {/* Foliage - lower cone */}
          <mesh position={[0, tree.scale * 4.5, 0]} castShadow>
            <coneGeometry args={[tree.scale * 1.8, tree.scale * 3, 7]} />
            <meshStandardMaterial color="#2d5a1e" roughness={0.8} />
          </mesh>
          {/* Foliage - upper cone */}
          <mesh position={[0, tree.scale * 6, 0]} castShadow>
            <coneGeometry args={[tree.scale * 1.2, tree.scale * 2.5, 7]} />
            <meshStandardMaterial color="#3a7a28" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ============================================
// LOOT ITEMS
// ============================================
function LootItems() {
  const loot = useGameStore((s) => s.loot);
  const groupRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        const item = loot[i];
        if (!item || item.isPicked) return;
        // Float up and down
        child.position.y = 0.5 + Math.sin(timeRef.current * 2 + i) * 0.2;
        // Rotate
        child.rotation.y = timeRef.current * 1.5 + i;
      });
    }
  });

  const visibleLoot = useMemo(() => loot.filter((l) => !l.isPicked), [loot]);

  if (visibleLoot.length === 0) return null;

  return (
    <group ref={groupRef}>
      {visibleLoot.map((item, i) => {
        const color = RARITY_COLORS[item.rarity] || '#ffffff';
        return (
          <group key={item.id} position={[item.position.x, 0.5, item.position.z]}>
            {/* Main loot orb */}
            <mesh>
              <sphereGeometry args={[0.35, 12, 12]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.6}
                roughness={0.2}
                metalness={0.8}
              />
            </mesh>
            {/* Glow ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.5, 0.05, 8, 24]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1.0}
                transparent
                opacity={0.5}
              />
            </mesh>
            {/* Icon indicator - small shape on top */}
            <mesh position={[0, 0.4, 0]}>
              {item.type === 'weapon' ? (
                <boxGeometry args={[0.3, 0.08, 0.08]} />
              ) : item.type === 'health' ? (
                <boxGeometry args={[0.08, 0.25, 0.08]} />
              ) : item.type === 'shield' ? (
                <octahedronGeometry args={[0.12, 0]} />
              ) : (
                <dodecahedronGeometry args={[0.1, 0]} />
              )}
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.8}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// ZONE (Shrinking safe zone boundary)
// ============================================
function Zone() {
  const zone = useGameStore((s) => s.zone);
  const updateZone = useGameStore((s) => s.updateZone);
  const damagePlayer = useGameStore((s) => s.damagePlayer);
  const bots = useGameStore((s) => s.bots);
  const damageBot = useGameStore((s) => s.damageBot);
  const player = useGameStore((s) => s.player);
  const meshRef = useRef<THREE.Mesh>(null);
  const zoneDamageTimerRef = useRef(0);

  // Zone shrinking logic
  useFrame((_, delta) => {
    const z = useGameStore.getState().zone;

    // Check if it's time to start shrinking
    if (!z.isShrinking && z.nextShrinkTime > 0 && Date.now() >= z.nextShrinkTime) {
      const newPhase = z.phase + 1;
      const shrinkAmount = Math.max(20, z.currentRadius * 0.6);
      updateZone({
        isShrinking: true,
        targetRadius: Math.max(20, z.currentRadius - shrinkAmount),
        phase: newPhase,
      });
    }

    // Shrink zone
    if (z.isShrinking) {
      const newRadius = Math.max(20, z.currentRadius - 0.5 * delta * 60);
      if (newRadius <= z.targetRadius) {
        updateZone({
          currentRadius: z.targetRadius,
          isShrinking: false,
          nextShrinkTime: Date.now() + 30000,
        });
      } else {
        updateZone({ currentRadius: newRadius });
      }
    }

    // Apply zone damage every 0.5 seconds
    zoneDamageTimerRef.current += delta;
    if (zoneDamageTimerRef.current >= 0.5) {
      zoneDamageTimerRef.current = 0;
      const currentZone = useGameStore.getState().zone;
      const currentPlayer = useGameStore.getState().player;
      const currentBots = useGameStore.getState().bots;

      // Check player
      if (currentPlayer.isAlive) {
        const dx = currentPlayer.position.x - currentZone.center.x;
        const dz = currentPlayer.position.z - currentZone.center.z;
        const distFromCenter = Math.sqrt(dx * dx + dz * dz);
        if (distFromCenter > currentZone.currentRadius) {
          damagePlayer(1, 'zone');
        }
      }

      // Check bots
      currentBots.forEach((bot) => {
        if (!bot.isAlive) return;
        const dx = bot.position.x - currentZone.center.x;
        const dz = bot.position.z - currentZone.center.z;
        const distFromCenter = Math.sqrt(dx * dx + dz * dz);
        if (distFromCenter > currentZone.currentRadius) {
          damageBot(bot.id, 1, 'zone');
        }
      });
    }
  });

  const radius = zone.currentRadius;
  const height = 50;

  return (
    <group>
      {/* Zone wall - transparent blue cylinder */}
      <mesh
        ref={meshRef}
        position={[zone.center.x, height / 2, zone.center.z]}
      >
        <cylinderGeometry args={[radius, radius, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={zone.isShrinking ? 0.15 : 0.08}
          side={THREE.DoubleSide}
          emissive="#4488ff"
          emissiveIntensity={zone.isShrinking ? 0.4 : 0.15}
          depthWrite={false}
        />
      </mesh>
      {/* Zone floor ring indicator */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[zone.center.x, 0.1, zone.center.z]}
      >
        <ringGeometry args={[radius - 1, radius + 1, 64]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={0.3}
          emissive="#4488ff"
          emissiveIntensity={0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

// ============================================
// BULLETS
// ============================================
function Bullets() {
  const bullets = useGameStore((s) => s.bullets);
  const updateBullets = useGameStore((s) => s.updateBullets);
  const damageBot = useGameStore((s) => s.damageBot);
  const damagePlayer = useGameStore((s) => s.damagePlayer);
  const groupRef = useRef<THREE.Group>(null);
  const bulletRefs = useRef<Map<string, THREE.Mesh>>(new Map());

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    const currentBullets = state.bullets;
    const collisionRadius = 0.8;

    if (currentBullets.length === 0) return;

    const newBullets: Bullet[] = [];
    let bulletsChanged = false;

    for (const bullet of currentBullets) {
      const newLifetime = bullet.lifetime + delta;

      // Check if bullet expired
      if (newLifetime >= bullet.maxLifetime) {
        bulletsChanged = true;
        continue;
      }

      // Move bullet
      const newX = bullet.position.x + bullet.direction.x * bullet.speed * delta;
      const newY = bullet.position.y + bullet.direction.y * bullet.speed * delta;
      const newZ = bullet.position.z + bullet.direction.z * bullet.speed * delta;

      // Check out of bounds
      const halfMap = MAP_SIZE / 2;
      if (Math.abs(newX) > halfMap || Math.abs(newZ) > halfMap || newY < -1 || newY > 60) {
        bulletsChanged = true;
        continue;
      }

      // Check collision with bots (only for player bullets)
      let hit = false;
      if (bullet.ownerId === 'player-0') {
        for (const bot of state.bots) {
          if (!bot.isAlive) continue;
          const dx = newX - bot.position.x;
          const dy = newY - (bot.position.y + 1);
          const dz = newZ - bot.position.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < collisionRadius) {
            state.damageBot(bot.id, bullet.damage, bullet.ownerId);
            hit = true;
            bulletsChanged = true;
            break;
          }
        }
      }

      // Check collision with player (only for bot bullets)
      if (!hit && bullet.ownerId !== 'player-0') {
        const player = state.player;
        if (player.isAlive) {
          const dx = newX - player.position.x;
          const dy = newY - (player.position.y + 1);
          const dz = newZ - player.position.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < collisionRadius) {
            state.damagePlayer(bullet.damage, bullet.ownerId);
            hit = true;
            bulletsChanged = true;
          }
        }
      }

      if (!hit) {
        newBullets.push({
          ...bullet,
          position: { x: newX, y: newY, z: newZ },
          lifetime: newLifetime,
        });
      }
    }

    if (bulletsChanged) {
      updateBullets(newBullets);
    }
  });

  if (bullets.length === 0) return null;

  return (
    <group ref={groupRef}>
      {bullets.map((bullet) => {
        const isPlayerBullet = bullet.ownerId === 'player-0';
        return (
          <group
            key={bullet.id}
            position={[bullet.position.x, bullet.position.y, bullet.position.z]}
          >
            {/* Bullet core */}
            <mesh>
              <sphereGeometry args={[0.08, 6, 6]} />
              <meshStandardMaterial
                color={isPlayerBullet ? '#ffaa00' : '#ff4444'}
                emissive={isPlayerBullet ? '#ffaa00' : '#ff4444'}
                emissiveIntensity={2.0}
              />
            </mesh>
            {/* Bullet trail */}
            <mesh
              rotation={[
                Math.atan2(bullet.direction.y, Math.sqrt(bullet.direction.x ** 2 + bullet.direction.z ** 2)),
                0,
                -Math.atan2(bullet.direction.x, bullet.direction.z),
              ]}
            >
              <cylinderGeometry args={[0.02, 0.04, 0.6, 4]} />
              <meshStandardMaterial
                color={isPlayerBullet ? '#ffdd44' : '#ff6644'}
                emissive={isPlayerBullet ? '#ffdd44' : '#ff6644'}
                emissiveIntensity={1.5}
                transparent
                opacity={0.7}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// MAIN WORLD COMPONENT
// ============================================
export default function World() {
  return (
    <group>
      <Terrain />
      <Buildings />
      <Trees />
      <LootItems />
      <Zone />
      <Bullets />
    </group>
  );
}
