'use client';

import { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { MAP_SIZE, RARITY_COLORS, WEAPONS } from '@/game/constants';
import { getTerrainHeight, terrainNoise } from '@/game/terrain';
import type { Bullet } from '@/game/types';

// Re-export for other modules
export { getTerrainHeight } from '@/game/terrain';

// ============================================
// TERRAIN - Height-mapped rolling hills with vertex colors
// ============================================
function Terrain() {
  // Generate the heightmap geometry with vertex colors
  const terrainGeometry = useMemo(() => {
    const segments = 200;
    const geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, segments, segments);
    const pos = geo.attributes.position;

    // Color palette for terrain blending
    const darkGreen = new THREE.Color('#2d5a1e');
    const lightGreen = new THREE.Color('#5a9e3e');
    const sandy = new THREE.Color('#8b7d55');
    const brown = new THREE.Color('#6b5a3e');

    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // After rotation -PI/2 around X: worldX = x, worldZ = -y
      const worldX = x;
      const worldZ = -y;
      const height = getTerrainHeight(worldX, worldZ);

      // Set Z (which becomes Y after rotation)
      pos.setZ(i, height);

      // Vertex color based on height
      const t = height / 8; // Normalize 0-1
      const color = new THREE.Color();
      if (t < 0.2) {
        color.copy(darkGreen).lerp(lightGreen, t / 0.2);
      } else if (t < 0.55) {
        color.copy(lightGreen).lerp(sandy, (t - 0.2) / 0.35);
      } else {
        color.copy(sandy).lerp(brown, (t - 0.55) / 0.45);
      }
      // Add slight random variation for natural look
      const variation = (terrainNoise(x * 0.5, y * 0.5) - 0.5) * 0.06;
      color.r = Math.max(0, Math.min(1, color.r + variation));
      color.g = Math.max(0, Math.min(1, color.g + variation));
      color.b = Math.max(0, Math.min(1, color.b + variation * 0.5));

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group>
      {/* Height-mapped terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <primitive object={terrainGeometry} />
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
      </mesh>

      {/* Map boundary ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
        <ringGeometry args={[MAP_SIZE / 2 - 1, MAP_SIZE / 2, 64]} />
        <meshStandardMaterial
          color="#8b4513"
          side={THREE.DoubleSide}
          transparent
          opacity={0.5}
        />
      </mesh>
    </group>
  );
}

// ============================================
// WATER - Reflective water plane at low elevation
// ============================================
function Water() {
  const waterRef = useRef<THREE.Mesh>(null);

  // Subtle wave animation
  useFrame((state) => {
    if (waterRef.current) {
      waterRef.current.position.y = 1.0 + Math.sin(state.clock.elapsedTime * 0.5) * 0.04;
    }
  });

  return (
    <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.0, 0]}>
      <planeGeometry args={[MAP_SIZE, MAP_SIZE]} />
      <meshStandardMaterial
        color="#1a6688"
        transparent
        opacity={0.55}
        roughness={0.05}
        metalness={0.35}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ============================================
// GRASS PATCHES - InstancedMesh for performance
// ============================================
function GrassPatches() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 500;

  const grassData = useMemo(() => {
    const data: { x: number; z: number; rotY: number; scaleY: number }[] = [];
    for (let i = 0; i < count; i++) {
      const x = (terrainNoise(i * 7.31, i * 3.17) - 0.5) * MAP_SIZE * 0.9;
      const z = (terrainNoise(i * 11.23, i * 5.89) - 0.5) * MAP_SIZE * 0.9;
      data.push({
        x,
        z,
        rotY: terrainNoise(i * 2.71, i * 4.33) * Math.PI * 2,
        scaleY: 0.7 + terrainNoise(i * 1.91, i * 6.47) * 0.6,
      });
    }
    return data;
  }, []);

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    grassData.forEach((data, i) => {
      const y = getTerrainHeight(data.x, data.z);
      // Only place grass above water level
      if (y < 1.2) {
        dummy.position.set(data.x, y + 0.15, data.z);
      } else {
        dummy.position.set(data.x, y + 0.15, data.z);
      }
      dummy.rotation.set(0, data.rotY, 0);
      dummy.scale.set(1, data.scaleY, 1);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      // Vary green shades
      const g = 0.25 + terrainNoise(i * 3.14, i * 1.62) * 0.25;
      color.setRGB(g * 0.5, g, g * 0.3);
      meshRef.current!.setColorAt(i, color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [grassData]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[0.15, 0.35, 0.15]} />
      <meshStandardMaterial roughness={0.9} metalness={0} />
    </instancedMesh>
  );
}

// ============================================
// BUILDINGS - Multi-story with roofs, windows, doors, foundations
// ============================================
function Buildings() {
  const buildings = useGameStore((s) => s.buildings);

  // Building body instanced mesh
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const foundationRef = useRef<THREE.InstancedMesh>(null);
  const roofRef = useRef<THREE.InstancedMesh>(null);
  const windowRef = useRef<THREE.InstancedMesh>(null);
  const windowFrameRef = useRef<THREE.InstancedMesh>(null);
  const doorRef = useRef<THREE.InstancedMesh>(null);

  // Building color palettes
  const buildingColors = useMemo(
    () => [
      '#808080', // concrete gray
      '#9e8e7e', // beige stucco
      '#7a5c4a', // brick brown
      '#6e6e6e', // dark gray
      '#b8a898', // light beige
      '#5c4a3a', // dark brick
      '#8a7a6a', // dusty brown
      '#707880', // blue-gray metal
    ],
    []
  );

  const roofColors = useMemo(
    () => [
      '#4a3a2a', // dark brown
      '#3a3a3a', // dark gray
      '#5a4a38', // medium brown
      '#2a2a2e', // near black
    ],
    []
  );

  // Compute building rendering data
  const buildingRenderData = useMemo(() => {
    return buildings.map((b, idx) => {
      const terrainY = getTerrainHeight(b.position.x, b.position.z);
      const colorIdx = Math.floor(terrainNoise(b.position.x * 0.1, b.position.z * 0.1) * buildingColors.length);
      const roofColorIdx = Math.floor(terrainNoise(b.position.x * 0.2 + 50, b.position.z * 0.2 + 50) * roofColors.length);

      return {
        ...b,
        terrainY,
        bodyColor: new THREE.Color(buildingColors[colorIdx % buildingColors.length]),
        roofColor: new THREE.Color(roofColors[roofColorIdx % roofColors.length]),
        foundationColor: new THREE.Color(buildingColors[colorIdx % buildingColors.length]).multiplyScalar(0.6),
      };
    });
  }, [buildings, buildingColors, roofColors]);

  // Set body + foundation + roof instances
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // Bodies
    if (bodyRef.current) {
      buildingRenderData.forEach((b, i) => {
        const foundationH = 0.6;
        const bodyH = b.height - foundationH;
        dummy.position.set(b.position.x, b.terrainY + foundationH + bodyH / 2, b.position.z);
        dummy.scale.set(b.width, bodyH, b.depth);
        dummy.updateMatrix();
        bodyRef.current!.setMatrixAt(i, dummy.matrix);
        bodyRef.current!.setColorAt(i, b.bodyColor);
      });
      bodyRef.current.instanceMatrix.needsUpdate = true;
      if (bodyRef.current.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
    }

    // Foundations
    if (foundationRef.current) {
      buildingRenderData.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + 0.3, b.position.z);
        dummy.scale.set(b.width + 1.2, 0.6, b.depth + 1.2);
        dummy.updateMatrix();
        foundationRef.current!.setMatrixAt(i, dummy.matrix);
        foundationRef.current!.setColorAt(i, b.foundationColor);
      });
      foundationRef.current.instanceMatrix.needsUpdate = true;
      if (foundationRef.current.instanceColor) foundationRef.current.instanceColor.needsUpdate = true;
    }

    // Roofs
    if (roofRef.current) {
      buildingRenderData.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + b.height + 0.15, b.position.z);
        dummy.scale.set(b.width + 0.6, 0.3, b.depth + 0.6);
        dummy.updateMatrix();
        roofRef.current!.setMatrixAt(i, dummy.matrix);
        roofRef.current!.setColorAt(i, b.roofColor);
      });
      roofRef.current.instanceMatrix.needsUpdate = true;
      if (roofRef.current.instanceColor) roofRef.current.instanceColor.needsUpdate = true;
    }
  }, [buildingRenderData]);

  // Window + door data
  const windowData = useMemo(() => {
    const windows: { px: number; py: number; pz: number; rotY: number; isFrame: boolean }[] = [];
    const doors: { px: number; py: number; pz: number; rotY: number }[] = [];

    buildingRenderData.forEach((b) => {
      const floors = Math.max(1, Math.floor(b.height / 3.5));
      const foundationH = 0.6;

      for (let floor = 0; floor < floors; floor++) {
        const y = b.terrainY + foundationH + 1.5 + floor * 3.2;

        // Windows per face (2 per face)
        const windowSpacing = b.width * 0.3;

        // Front face (+Z)
        for (let w = -1; w <= 1; w += 2) {
          const wx = b.position.x + w * windowSpacing;
          const wz = b.position.z + b.depth / 2 + 0.02;
          // Window frame
          windows.push({ px: wx, py: y, pz: wz, rotY: 0, isFrame: true });
          // Window pane
          windows.push({ px: wx, py: y, pz: wz + 0.005, rotY: 0, isFrame: false });
        }

        // Back face (-Z)
        for (let w = -1; w <= 1; w += 2) {
          const wx = b.position.x + w * windowSpacing;
          const wz = b.position.z - b.depth / 2 - 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: Math.PI, isFrame: true });
          windows.push({ px: wx, py: y, pz: wz - 0.005, rotY: Math.PI, isFrame: false });
        }

        // Left face (-X)
        for (let w = -1; w <= 1; w += 2) {
          const wz = b.position.z + w * (b.depth * 0.3);
          const wx = b.position.x - b.width / 2 - 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: Math.PI / 2, isFrame: true });
          windows.push({ px: wx - 0.005, py: y, pz: wz, rotY: Math.PI / 2, isFrame: false });
        }

        // Right face (+X)
        for (let w = -1; w <= 1; w += 2) {
          const wz = b.position.z + w * (b.depth * 0.3);
          const wx = b.position.x + b.width / 2 + 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: -Math.PI / 2, isFrame: true });
          windows.push({ px: wx + 0.005, py: y, pz: wz, rotY: -Math.PI / 2, isFrame: false });
        }
      }

      // Door on front face (ground level)
      doors.push({
        px: b.position.x,
        py: b.terrainY + foundationH + 1.2,
        pz: b.position.z + b.depth / 2 + 0.02,
        rotY: 0,
      });
    });

    return { windows, doors };
  }, [buildingRenderData]);

  // Set window + frame + door instances
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // Window frames (lighter colored, slightly larger)
    const frames = windowData.windows.filter((w) => w.isFrame);
    if (windowFrameRef.current && frames.length > 0) {
      frames.forEach((w, i) => {
        dummy.position.set(w.px, w.py, w.pz);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        windowFrameRef.current!.setMatrixAt(i, dummy.matrix);
        windowFrameRef.current!.setColorAt(i, new THREE.Color('#9a9a9a'));
      });
      windowFrameRef.current.instanceMatrix.needsUpdate = true;
      if (windowFrameRef.current.instanceColor) windowFrameRef.current.instanceColor.needsUpdate = true;
    }

    // Window panes (dark, reflective)
    const panes = windowData.windows.filter((w) => !w.isFrame);
    if (windowRef.current && panes.length > 0) {
      panes.forEach((w, i) => {
        dummy.position.set(w.px, w.py, w.pz);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        windowRef.current!.setMatrixAt(i, dummy.matrix);
        windowRef.current!.setColorAt(i, new THREE.Color('#1a1a2e'));
      });
      windowRef.current.instanceMatrix.needsUpdate = true;
      if (windowRef.current.instanceColor) windowRef.current.instanceColor.needsUpdate = true;
    }

    // Doors
    if (doorRef.current && windowData.doors.length > 0) {
      windowData.doors.forEach((d, i) => {
        dummy.position.set(d.px, d.py, d.pz);
        dummy.rotation.set(0, d.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        doorRef.current!.setMatrixAt(i, dummy.matrix);
        doorRef.current!.setColorAt(i, new THREE.Color('#1a1210'));
      });
      doorRef.current.instanceMatrix.needsUpdate = true;
      if (doorRef.current.instanceColor) doorRef.current.instanceColor.needsUpdate = true;
    }
  }, [windowData]);

  if (buildings.length === 0) return null;

  const frameCount = windowData.windows.filter((w) => w.isFrame).length;
  const paneCount = windowData.windows.filter((w) => !w.isFrame).length;
  const doorCount = windowData.doors.length;

  return (
    <group>
      {/* Building foundations */}
      <instancedMesh ref={foundationRef} args={[undefined, undefined, buildings.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0.05} />
      </instancedMesh>

      {/* Building bodies */}
      <instancedMesh ref={bodyRef} args={[undefined, undefined, buildings.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.8} metalness={0.1} />
      </instancedMesh>

      {/* Building roofs */}
      <instancedMesh ref={roofRef} args={[undefined, undefined, buildings.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.7} metalness={0.15} />
      </instancedMesh>

      {/* Window frames */}
      {frameCount > 0 && (
        <instancedMesh ref={windowFrameRef} args={[undefined, undefined, frameCount]}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshStandardMaterial roughness={0.7} metalness={0.1} side={THREE.DoubleSide} />
        </instancedMesh>
      )}

      {/* Window panes (dark, slightly emissive) */}
      {paneCount > 0 && (
        <instancedMesh ref={windowRef} args={[undefined, undefined, paneCount]}>
          <planeGeometry args={[1.1, 1.1]} />
          <meshStandardMaterial
            roughness={0.2}
            metalness={0.6}
            emissive="#111133"
            emissiveIntensity={0.2}
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      )}

      {/* Doors */}
      {doorCount > 0 && (
        <instancedMesh ref={doorRef} args={[undefined, undefined, doorCount]}>
          <planeGeometry args={[1.6, 2.2]} />
          <meshStandardMaterial roughness={0.8} metalness={0.1} side={THREE.DoubleSide} />
        </instancedMesh>
      )}
    </group>
  );
}

// ============================================
// TREES - Pine and Deciduous varieties
// ============================================
function Trees() {
  const trees = useGameStore((s) => s.trees);

  if (trees.length === 0) return null;

  return (
    <group>
      {trees.map((tree) => {
        const terrainY = getTerrainHeight(tree.position.x, tree.position.z);
        // Skip trees under water
        if (terrainY < 1.2) return null;

        // Determine tree type: pine or deciduous
        const typeNoise = terrainNoise(tree.position.x * 0.1, tree.position.z * 0.1);
        const isPine = typeNoise > 0.35;
        // Slight color variation
        const colorShift = (typeNoise - 0.5) * 0.1;
        const scale = tree.scale;

        return (
          <group key={tree.id} position={[tree.position.x, terrainY, tree.position.z]}>
            {isPine ? (
              <PineTree scale={scale} colorShift={colorShift} />
            ) : (
              <DeciduousTree scale={scale} colorShift={colorShift} />
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Pine tree - layered cones */
function PineTree({ scale, colorShift }: { scale: number; colorShift: number }) {
  const trunkColor = new THREE.Color('#3d2b1f');
  const foliage1 = new THREE.Color().setHSL(0.3 + colorShift, 0.6, 0.18);
  const foliage2 = new THREE.Color().setHSL(0.32 + colorShift, 0.55, 0.22);
  const foliage3 = new THREE.Color().setHSL(0.28 + colorShift, 0.5, 0.15);

  return (
    <group>
      {/* Trunk - tapered cylinder */}
      <mesh position={[0, scale * 2, 0]} castShadow>
        <cylinderGeometry args={[scale * 0.12, scale * 0.22, scale * 4, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      {/* Lower cone - widest */}
      <mesh position={[0, scale * 4, 0]} castShadow>
        <coneGeometry args={[scale * 2.0, scale * 3.0, 7]} />
        <meshStandardMaterial color={foliage1} roughness={0.85} />
      </mesh>
      {/* Middle cone */}
      <mesh position={[0, scale * 5.5, 0]} castShadow>
        <coneGeometry args={[scale * 1.5, scale * 2.5, 7]} />
        <meshStandardMaterial color={foliage2} roughness={0.85} />
      </mesh>
      {/* Top cone - narrowest */}
      <mesh position={[0, scale * 6.8, 0]} castShadow>
        <coneGeometry args={[scale * 1.0, scale * 2.0, 7]} />
        <meshStandardMaterial color={foliage3} roughness={0.85} />
      </mesh>
    </group>
  );
}

/** Deciduous tree - sphere cluster foliage */
function DeciduousTree({ scale, colorShift }: { scale: number; colorShift: number }) {
  const trunkColor = new THREE.Color('#5c3d1e');
  const foliageMain = new THREE.Color().setHSL(0.28 + colorShift, 0.5, 0.28);
  const foliageSide1 = new THREE.Color().setHSL(0.3 + colorShift, 0.55, 0.32);
  const foliageSide2 = new THREE.Color().setHSL(0.26 + colorShift, 0.45, 0.25);

  return (
    <group>
      {/* Trunk - tapered cylinder */}
      <mesh position={[0, scale * 2, 0]} castShadow>
        <cylinderGeometry args={[scale * 0.15, scale * 0.25, scale * 4, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.9} />
      </mesh>
      {/* Main foliage sphere */}
      <mesh position={[0, scale * 5, 0]} castShadow>
        <sphereGeometry args={[scale * 2.2, 8, 8]} />
        <meshStandardMaterial color={foliageMain} roughness={0.85} />
      </mesh>
      {/* Side foliage cluster 1 */}
      <mesh position={[scale * 1.2, scale * 4.5, scale * 0.5]} castShadow>
        <sphereGeometry args={[scale * 1.4, 8, 6]} />
        <meshStandardMaterial color={foliageSide1} roughness={0.85} />
      </mesh>
      {/* Side foliage cluster 2 */}
      <mesh position={[-scale * 0.8, scale * 4.8, -scale * 0.8]} castShadow>
        <sphereGeometry args={[scale * 1.3, 8, 6]} />
        <meshStandardMaterial color={foliageSide2} roughness={0.85} />
      </mesh>
      {/* Top foliage */}
      <mesh position={[scale * 0.3, scale * 6.2, scale * 0.2]} castShadow>
        <sphereGeometry args={[scale * 1.0, 7, 6]} />
        <meshStandardMaterial color={foliageSide1} roughness={0.85} />
      </mesh>
    </group>
  );
}

// ============================================
// ROCKS - Scattered rock formations for cover
// ============================================
function Rocks() {
  const rockData = useMemo(() => {
    const rocks: {
      x: number;
      z: number;
      scale: number;
      rotX: number;
      rotY: number;
      rotZ: number;
      color: string;
    }[] = [];

    const rockColors = ['#6a6a6a', '#7a7068', '#585850', '#706860', '#5a5a55'];

    for (let i = 0; i < 14; i++) {
      const x = (terrainNoise(i * 13.7, i * 7.3) - 0.5) * MAP_SIZE * 0.75;
      const z = (terrainNoise(i * 9.1, i * 11.7) - 0.5) * MAP_SIZE * 0.75;
      const terrainY = getTerrainHeight(x, z);

      // Skip rocks under water
      if (terrainY < 1.5) continue;

      rocks.push({
        x,
        z,
        scale: 1.5 + terrainNoise(i * 4.7, i * 2.3) * 2.5,
        rotX: terrainNoise(i * 3.1, i * 5.9) * 0.3,
        rotY: terrainNoise(i * 6.3, i * 1.7) * Math.PI * 2,
        rotZ: terrainNoise(i * 2.7, i * 8.1) * 0.3,
        color: rockColors[i % rockColors.length],
      });
    }
    return rocks;
  }, []);

  return (
    <group>
      {rockData.map((rock, i) => {
        const terrainY = getTerrainHeight(rock.x, rock.z);
        return (
          <mesh
            key={i}
            position={[rock.x, terrainY + rock.scale * 0.4, rock.z]}
            rotation={[rock.rotX, rock.rotY, rock.rotZ]}
            scale={rock.scale}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={rock.color}
              roughness={0.85}
              metalness={0.1}
            />
          </mesh>
        );
      })}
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
        // Use child's XZ position to get terrain height for base Y
        const baseY = getTerrainHeight(child.position.x, child.position.z);
        child.position.y = baseY + 0.5 + Math.sin(timeRef.current * 2 + i) * 0.2;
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
        const baseY = getTerrainHeight(item.position.x, item.position.z);
        return (
          <group key={item.id} position={[item.position.x, baseY + 0.5, item.position.z]}>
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
  const height = 60;
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
  });

  // Electric storm wall - like PUBG's blue zone
  return (
    <group>
      {/* Outer electric storm wall - multiple layers for depth */}
      <mesh
        ref={meshRef}
        position={[zone.center.x, height / 2, zone.center.z]}
      >
        <cylinderGeometry args={[radius, radius, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#1144cc"
          transparent
          opacity={zone.isShrinking ? 0.18 : 0.08}
          side={THREE.DoubleSide}
          emissive="#2266ff"
          emissiveIntensity={zone.isShrinking ? 0.8 : 0.3}
          depthWrite={false}
        />
      </mesh>

      {/* Inner glow layer - brighter, pulsing */}
      <mesh position={[zone.center.x, height / 2, zone.center.z]}>
        <cylinderGeometry args={[radius - 1, radius - 1, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={0.06 + Math.sin(timeRef.current * 3) * 0.03}
          side={THREE.DoubleSide}
          emissive="#4488ff"
          emissiveIntensity={0.5 + Math.sin(timeRef.current * 2) * 0.2}
          depthWrite={false}
        />
      </mesh>

      {/* Electric edge ring at top */}
      <mesh position={[zone.center.x, height, zone.center.z]}>
        <torusGeometry args={[radius, 0.8, 8, 64]} />
        <meshStandardMaterial
          color="#66aaff"
          transparent
          opacity={zone.isShrinking ? 0.6 : 0.3}
          emissive="#4488ff"
          emissiveIntensity={zone.isShrinking ? 2.0 : 0.8}
          depthWrite={false}
        />
      </mesh>

      {/* Electric edge ring at bottom */}
      <mesh position={[zone.center.x, 0.5, zone.center.z]}>
        <torusGeometry args={[radius, 0.5, 8, 64]} />
        <meshStandardMaterial
          color="#66aaff"
          transparent
          opacity={0.4}
          emissive="#4488ff"
          emissiveIntensity={1.2}
          depthWrite={false}
        />
      </mesh>

      {/* Zone floor ring indicator - glowing blue line */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[zone.center.x, 0.15, zone.center.z]}
      >
        <ringGeometry args={[radius - 0.5, radius + 0.5, 64]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={0.5}
          emissive="#4488ff"
          emissiveIntensity={1.0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Lightning bolt flashes on the wall when shrinking */}
      {zone.isShrinking && (
        <>
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i / 8) * Math.PI * 2 + timeRef.current * 0.5;
            const flickerIntensity = Math.sin(timeRef.current * 15 + i * 7) > 0.7 ? 1 : 0;
            if (flickerIntensity === 0) return null;
            return (
              <pointLight
                key={`lightning-${i}`}
                position={[
                  zone.center.x + Math.cos(angle) * radius,
                  Math.random() * height * 0.8 + 5,
                  zone.center.z + Math.sin(angle) * radius,
                ]}
                color="#88bbff"
                intensity={3}
                distance={20}
                decay={2}
              />
            );
          })}
        </>
      )}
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

      // Check terrain collision
      const terrainH = getTerrainHeight(newX, newZ);
      if (newY <= terrainH) {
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
        const trailColor = isPlayerBullet ? '#ffcc22' : '#ff3333';
        const coreColor = isPlayerBullet ? '#ffaa00' : '#ff4444';
        const glowColor = isPlayerBullet ? '#ffee66' : '#ff6644';
        return (
          <group
            key={bullet.id}
            position={[bullet.position.x, bullet.position.y, bullet.position.z]}
          >
            {/* Bullet core - bright glowing sphere */}
            <mesh>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial
                color={coreColor}
                emissive={coreColor}
                emissiveIntensity={3.0}
              />
            </mesh>
            {/* Outer glow */}
            <mesh>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial
                color={glowColor}
                emissive={glowColor}
                emissiveIntensity={1.5}
                transparent
                opacity={0.4}
                depthWrite={false}
              />
            </mesh>
            {/* Long bullet trail */}
            <mesh
              rotation={[
                Math.atan2(bullet.direction.y, Math.sqrt(bullet.direction.x ** 2 + bullet.direction.z ** 2)),
                0,
                -Math.atan2(bullet.direction.x, bullet.direction.z),
              ]}
            >
              <cylinderGeometry args={[0.015, 0.05, 1.2, 6]} />
              <meshStandardMaterial
                color={trailColor}
                emissive={trailColor}
                emissiveIntensity={2.0}
                transparent
                opacity={0.8}
                depthWrite={false}
              />
            </mesh>
            {/* Secondary thinner trail for glow effect */}
            <mesh
              rotation={[
                Math.atan2(bullet.direction.y, Math.sqrt(bullet.direction.x ** 2 + bullet.direction.z ** 2)),
                0,
                -Math.atan2(bullet.direction.x, bullet.direction.z),
              ]}
            >
              <cylinderGeometry args={[0.005, 0.025, 2.0, 4]} />
              <meshStandardMaterial
                color={glowColor}
                emissive={glowColor}
                emissiveIntensity={1.0}
                transparent
                opacity={0.35}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// MUZZLE FLASH - Bright flash at weapon tip when shooting
// ============================================
interface MuzzleFlashEntry {
  id: string;
  position: { x: number; y: number; z: number };
  color: string;
  timestamp: number;
}

function MuzzleFlash() {
  const [flashes, setFlashes] = useState<MuzzleFlashEntry[]>([]);
  const lastPlayerShotTime = useRef(0);
  const lastBotShotTimes = useRef<Map<string, number>>(new Map());

  useFrame(() => {
    const state = useGameStore.getState();
    const now = Date.now();
    const newFlashes: MuzzleFlashEntry[] = [];

    // Check player shooting
    if (state.player.isAlive && state.player.isShooting) {
      if (now - lastPlayerShotTime.current > 50) {
        lastPlayerShotTime.current = now;
        const weaponSlot = state.player.weapons[state.player.activeWeaponIndex];
        const weaponDef = weaponSlot ? WEAPONS[weaponSlot.type] : null;
        // Muzzle position: slightly in front of the weapon tip
        const muzzleOffsetX = Math.sin(state.player.rotation) * 0.8;
        const muzzleOffsetZ = Math.cos(state.player.rotation) * 0.8;
        newFlashes.push({
          id: `mf-player-${now}`,
          position: {
            x: state.player.position.x + muzzleOffsetX,
            y: state.player.position.y + 1.1,
            z: state.player.position.z - muzzleOffsetZ,
          },
          color: weaponDef?.color || '#ffaa00',
          timestamp: now,
        });
      }
    }

    // Check bot shooting
    for (const bot of state.bots) {
      if (!bot.isAlive) continue;
      const lastShot = lastBotShotTimes.current.get(bot.id) || 0;
      // Detect if bot recently shot (within last 120ms)
      if (now - bot.lastShotTime < 120 && now - lastShot > 50) {
        lastBotShotTimes.current.set(bot.id, now);
        const weaponDef = WEAPONS[bot.weapon];
        const muzzleOffsetX = Math.sin(bot.rotation) * 0.8;
        const muzzleOffsetZ = Math.cos(bot.rotation) * 0.8;
        newFlashes.push({
          id: `mf-${bot.id}-${now}`,
          position: {
            x: bot.position.x + muzzleOffsetX,
            y: bot.position.y + 1.1,
            z: bot.position.z - muzzleOffsetZ,
          },
          color: weaponDef?.color || '#ff4444',
          timestamp: now,
        });
      }
    }

    if (newFlashes.length > 0) {
      setFlashes((prev) => {
        // Keep only flashes younger than 60ms, add new ones
        const alive = prev.filter((f) => now - f.timestamp < 60);
        return [...alive, ...newFlashes];
      });
    } else {
      // Clean up expired flashes
      setFlashes((prev) => {
        const alive = prev.filter((f) => now - f.timestamp < 60);
        if (alive.length !== prev.length) return alive;
        return prev;
      });
    }
  });

  if (flashes.length === 0) return null;

  return (
    <group>
      {flashes.map((flash) => {
        const age = Date.now() - flash.timestamp;
        const intensity = Math.max(0, 1 - age / 60);
        return (
          <group key={flash.id} position={[flash.position.x, flash.position.y, flash.position.z]}>
            {/* Bright core flash */}
            <mesh>
              <sphereGeometry args={[0.15 * intensity, 8, 8]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#ffffff"
                emissiveIntensity={5.0 * intensity}
                transparent
                opacity={intensity}
                depthWrite={false}
              />
            </mesh>
            {/* Orange outer glow */}
            <mesh>
              <sphereGeometry args={[0.3 * intensity, 8, 8]} />
              <meshStandardMaterial
                color={flash.color}
                emissive={flash.color}
                emissiveIntensity={3.0 * intensity}
                transparent
                opacity={0.6 * intensity}
                depthWrite={false}
              />
            </mesh>
            {/* Point light for dynamic lighting */}
            <pointLight
              color={flash.color}
              intensity={2.0 * intensity}
              distance={5}
              decay={2}
            />
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// HIT EFFECTS - Red particle burst on impact, death flash
// ============================================
interface HitEffectEntry {
  id: string;
  position: { x: number; y: number; z: number };
  timestamp: number;
  isKill: boolean;
}

function HitEffects() {
  const [effects, setEffects] = useState<HitEffectEntry[]>([]);
  const lastHitMarkerTime = useRef(0);
  const trackedDeadBots = useRef<Set<string>>(new Set());

  useFrame(() => {
    const state = useGameStore.getState();
    const now = Date.now();
    const newEffects: HitEffectEntry[] = [];

    // Check hit marker for impact effects
    if (state.hitMarker && state.hitMarker.timestamp !== lastHitMarkerTime.current) {
      lastHitMarkerTime.current = state.hitMarker.timestamp;
      // Find the nearest bot that was recently hit (within 200ms) to get impact position
      for (const bot of state.bots) {
        // Check if this bot recently took damage (health < max recently)
        // Use the most recently damaged bot as impact point
        const isDead = !bot.isAlive;
        if (isDead && !trackedDeadBots.current.has(bot.id)) {
          // Bot just died - death effect at their position
          trackedDeadBots.current.add(bot.id);
          newEffects.push({
            id: `kill-${bot.id}-${now}`,
            position: { x: bot.position.x, y: bot.position.y + 1.0, z: bot.position.z },
            timestamp: now,
            isKill: true,
          });
        }
      }

      // Add a hit impact effect near the hit bot
      // Find nearest alive bot that's close to the player's aim direction
      const player = state.player;
      if (player.isAlive) {
        const yaw = state.cameraYaw;
        const aimDirX = -Math.sin(yaw);
        const aimDirZ = -Math.cos(yaw);

        let closestBot = null;
        let closestDist = Infinity;

        for (const bot of state.bots) {
          if (!bot.isAlive) continue;
          const dx = bot.position.x - player.position.x;
          const dz = bot.position.z - player.position.z;
          const dist = Math.sqrt(dx * dx + dz * dz);

          // Check if bot is roughly in aim direction
          const dot = (dx * aimDirX + dz * aimDirZ) / (dist || 1);
          if (dot > 0.8 && dist < closestDist && dist < 50) {
            closestDist = dist;
            closestBot = bot;
          }
        }

        if (closestBot) {
          newEffects.push({
            id: `hit-${closestBot.id}-${now}`,
            position: { x: closestBot.position.x, y: closestBot.position.y + 1.0, z: closestBot.position.z },
            timestamp: now,
            isKill: false,
          });
        }
      }
    }

    // Also check for any bots that died from other causes (bot vs bot, zone)
    for (const bot of state.bots) {
      if (!bot.isAlive && !trackedDeadBots.current.has(bot.id)) {
        trackedDeadBots.current.add(bot.id);
        newEffects.push({
          id: `kill-${bot.id}-${now}`,
          position: { x: bot.position.x, y: bot.position.y + 1.0, z: bot.position.z },
          timestamp: now,
          isKill: true,
        });
      }
    }

    // Clean up tracked dead bots that are alive again (game restart)
    const aliveBotIds = new Set(state.bots.filter(b => b.isAlive).map(b => b.id));
    for (const id of trackedDeadBots.current) {
      if (aliveBotIds.has(id)) {
        trackedDeadBots.current.delete(id);
      }
    }

    if (newEffects.length > 0) {
      setEffects((prev) => {
        const alive = prev.filter((e) => now - e.timestamp < (e.isKill ? 500 : 300));
        return [...alive, ...newEffects];
      });
    } else {
      setEffects((prev) => {
        const alive = prev.filter((e) => now - e.timestamp < (e.isKill ? 500 : 300));
        if (alive.length !== prev.length) return alive;
        return prev;
      });
    }
  });

  if (effects.length === 0) return null;

  return (
    <group>
      {effects.map((effect) => {
        const now = Date.now();
        const age = now - effect.timestamp;
        const maxAge = effect.isKill ? 500 : 300;
        const progress = age / maxAge;
        const intensity = Math.max(0, 1 - progress);

        if (effect.isKill) {
          // Death effect: larger red flash + expanding ring
          return (
            <group key={effect.id} position={[effect.position.x, effect.position.y, effect.position.z]}>
              {/* Red flash core */}
              <mesh>
                <sphereGeometry args={[0.4 * intensity, 8, 8]} />
                <meshStandardMaterial
                  color="#ff2200"
                  emissive="#ff2200"
                  emissiveIntensity={4.0 * intensity}
                  transparent
                  opacity={intensity}
                  depthWrite={false}
                />
              </mesh>
              {/* Expanding ring */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3 * progress, 0.5 * progress + 0.1, 16]} />
                <meshStandardMaterial
                  color="#ff4400"
                  emissive="#ff4400"
                  emissiveIntensity={2.0 * intensity}
                  transparent
                  opacity={0.5 * intensity}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              {/* Point light */}
              <pointLight
                color="#ff2200"
                intensity={3.0 * intensity}
                distance={6}
                decay={2}
              />
            </group>
          );
        } else {
          // Hit impact effect: small red particle burst
          const particleCount = 5;
          const particles = [];
          for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const spreadDist = progress * 0.5;
            particles.push({
              x: Math.cos(angle) * spreadDist,
              y: progress * 0.3,
              z: Math.sin(angle) * spreadDist,
            });
          }
          return (
            <group key={effect.id} position={[effect.position.x, effect.position.y, effect.position.z]}>
              {/* Central red flash */}
              <mesh>
                <sphereGeometry args={[0.2 * intensity, 6, 6]} />
                <meshStandardMaterial
                  color="#ff4400"
                  emissive="#ff4400"
                  emissiveIntensity={3.0 * intensity}
                  transparent
                  opacity={0.8 * intensity}
                  depthWrite={false}
                />
              </mesh>
              {/* Particle burst */}
              {particles.map((p, i) => (
                <mesh key={i} position={[p.x, p.y, p.z]}>
                  <sphereGeometry args={[0.04 * intensity, 4, 4]} />
                  <meshStandardMaterial
                    color="#ff6644"
                    emissive="#ff6644"
                    emissiveIntensity={2.0 * intensity}
                    transparent
                    opacity={0.6 * intensity}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>
          );
        }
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
      <Water />
      <GrassPatches />
      <Buildings />
      <Trees />
      <Rocks />
      <LootItems />
      <Zone />
      <Bullets />
      <MuzzleFlash />
      <HitEffects />
    </group>
  );
}
