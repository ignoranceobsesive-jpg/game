'use client';

import { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { MAP_SIZE, RARITY_COLORS, WEAPONS } from '@/game/constants';
import { getTerrainHeight, terrainNoise } from '@/game/terrain';
import type { Bullet, Grenade, SupplyDrop } from '@/game/types';

// Re-export for other modules
export { getTerrainHeight } from '@/game/terrain';

const HALF_MAP = MAP_SIZE / 2;

// ============================================
// TERRAIN - Smoother height-mapped hills with richer vertex colors
// ============================================
function Terrain() {
  const terrainGeometry = useMemo(() => {
    const segments = 300;
    const geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, segments, segments);
    const pos = geo.attributes.position;

    const deepGreen = new THREE.Color('#1e4a12');
    const darkGreen = new THREE.Color('#2d5a1e');
    const lightGreen = new THREE.Color('#5a9e3e');
    const yellowGreen = new THREE.Color('#7aad4a');
    const sandy = new THREE.Color('#8b7d55');
    const brown = new THREE.Color('#6b5a3e');
    const rockGray = new THREE.Color('#7a7068');

    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const worldX = x;
      const worldZ = -y;
      const height = getTerrainHeight(worldX, worldZ);

      pos.setZ(i, height);

      const t = Math.max(0, Math.min(1, height / 15));
      const color = new THREE.Color();
      if (t < 0.08) {
        color.copy(deepGreen).lerp(darkGreen, t / 0.08);
      } else if (t < 0.2) {
        color.copy(darkGreen).lerp(lightGreen, (t - 0.08) / 0.12);
      } else if (t < 0.4) {
        color.copy(lightGreen).lerp(yellowGreen, (t - 0.2) / 0.2);
      } else if (t < 0.6) {
        color.copy(yellowGreen).lerp(sandy, (t - 0.4) / 0.2);
      } else if (t < 0.8) {
        color.copy(sandy).lerp(brown, (t - 0.6) / 0.2);
      } else {
        color.copy(brown).lerp(rockGray, (t - 0.8) / 0.2);
      }

      const variation = (terrainNoise(x * 0.7, y * 0.7) - 0.5) * 0.07;
      const moisture = terrainNoise(x * 0.3 + 500, y * 0.3 + 500);
      color.r = Math.max(0, Math.min(1, color.r + variation - moisture * 0.02));
      color.g = Math.max(0, Math.min(1, color.g + variation + moisture * 0.03));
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <primitive object={terrainGeometry} />
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
        <ringGeometry args={[HALF_MAP - 1, HALF_MAP, 64]} />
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
// WATER - Animated water with better material
// ============================================
function Water() {
  const waterRef = useRef<THREE.Mesh>(null);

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
// GRASS PATCHES - InstancedMesh with more variety
// ============================================
function GrassPatches() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 800;

  const grassData = useMemo(() => {
    const data: { x: number; z: number; rotY: number; scaleY: number; scaleXZ: number }[] = [];
    for (let i = 0; i < count; i++) {
      const x = (terrainNoise(i * 7.31, i * 3.17) - 0.5) * MAP_SIZE * 0.9;
      const z = (terrainNoise(i * 11.23, i * 5.89) - 0.5) * MAP_SIZE * 0.9;
      data.push({
        x,
        z,
        rotY: terrainNoise(i * 2.71, i * 4.33) * Math.PI * 2,
        scaleY: 0.5 + terrainNoise(i * 1.91, i * 6.47) * 0.8,
        scaleXZ: 0.8 + terrainNoise(i * 5.11, i * 2.33) * 0.5,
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
      if (y < 1.2) {
        dummy.position.set(data.x, y, data.z);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        meshRef.current!.setMatrixAt(i, dummy.matrix);
        meshRef.current!.setColorAt(i, new THREE.Color('#000000'));
        return;
      }
      dummy.position.set(data.x, y + 0.15, data.z);
      dummy.rotation.set(0, data.rotY, 0);
      dummy.scale.set(data.scaleXZ, data.scaleY, data.scaleXZ);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      const g = 0.2 + terrainNoise(i * 3.14, i * 1.62) * 0.3;
      const hueShift = terrainNoise(i * 8.1, i * 2.9) * 0.04;
      color.setRGB(g * 0.45 + hueShift, g, g * 0.25 + hueShift);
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
// BUILDINGS - Type-specific geometry with InstancedMesh
// ============================================

// Custom triangular prism geometry for peaked roofs
function createPeakedRoofGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const hw = 1;
  const hd = 1;
  const h = 0.7;
  const vertices = new Float32Array([
    -hw, 0, hd, hw, 0, hd, 0, h, hd,
    -hw, 0, -hd, 0, h, -hd, hw, 0, -hd,
    -hw, 0, -hd, hw, 0, -hd, hw, 0, hd,
    -hw, 0, -hd, hw, 0, hd, -hw, 0, hd,
    -hw, 0, hd, 0, h, hd, 0, h, -hd,
    -hw, 0, hd, 0, h, -hd, -hw, 0, -hd,
    hw, 0, hd, 0, h, -hd, 0, h, hd,
    hw, 0, hd, hw, 0, -hd, 0, h, -hd,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

// Custom sloped roof geometry (shed style - one side higher)
function createSlopedRoofGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const hw = 1;
  const hd = 1;
  const hLow = 0.1;
  const hHigh = 0.6;
  const vertices = new Float32Array([
    -hw, hLow, hd, hw, hHigh, hd, hw, hLow, hd,
    -hw, hLow, -hd, hw, hLow, -hd, hw, hHigh, -hd,
    -hw, hLow, -hd, hw, hLow, -hd, hw, hLow, hd,
    -hw, hLow, -hd, hw, hLow, hd, -hw, hLow, hd,
    -hw, hLow, hd, -hw, hLow, -hd, hw, hHigh, -hd,
    -hw, hLow, hd, hw, hHigh, -hd, hw, hHigh, hd,
    hw, hHigh, hd, hw, hHigh, -hd, hw, hLow, -hd,
    hw, hHigh, hd, hw, hLow, -hd, hw, hLow, hd,
    -hw, hLow, hd, hw, hHigh, hd, hw, hLow, hd,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

// Color palettes per building type
const BUILDING_TYPE_COLORS: Record<string, { body: string[]; roof: string[]; accent: string }> = {
  house: {
    body: ['#9e8e7e', '#b8a898', '#a09080', '#c4b49e'],
    roof: ['#7a3020', '#5a2a1a', '#8a3a28', '#6b2c1c'],
    accent: '#d4c4a8',
  },
  warehouse: {
    body: ['#6a6a6a', '#707880', '#5a5a5a', '#606868'],
    roof: ['#4a4a4a', '#3a3a3a', '#505050', '#383838'],
    accent: '#888888',
  },
  tower: {
    body: ['#808080', '#707880', '#6a6e72', '#8a8a8a'],
    roof: ['#3a3a3a', '#2a2a2e', '#4a4a4e', '#333338'],
    accent: '#aaaaaa',
  },
  compound: {
    body: ['#8a7a6a', '#7a6a5a', '#9a8a7a', '#6a5a4a'],
    roof: ['#5a4a38', '#4a3a2a', '#6a5a48', '#504030'],
    accent: '#b0a090',
  },
  shed: {
    body: ['#7a6b5a', '#8a7b6a', '#6a5b4a', '#9a8b7a'],
    roof: ['#5a4a38', '#4a3a28', '#6a5a48', '#503828'],
    accent: '#a09080',
  },
  store: {
    body: ['#b8a898', '#c4b4a0', '#a89888', '#d0c0b0'],
    roof: ['#5a5050', '#4a4040', '#6a5a58', '#504848'],
    accent: '#e0d0c0',
  },
};

function Buildings() {
  const buildings = useGameStore((s) => s.buildings);

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const foundationRef = useRef<THREE.InstancedMesh>(null);
  const flatRoofRef = useRef<THREE.InstancedMesh>(null);
  const peakedRoofRef = useRef<THREE.InstancedMesh>(null);
  const slopedRoofRef = useRef<THREE.InstancedMesh>(null);
  const awningRef = useRef<THREE.InstancedMesh>(null);
  const balconyRef = useRef<THREE.InstancedMesh>(null);
  const windowRef = useRef<THREE.InstancedMesh>(null);
  const windowFrameRef = useRef<THREE.InstancedMesh>(null);
  const doorRef = useRef<THREE.InstancedMesh>(null);

  const peakedRoofGeo = useMemo(() => createPeakedRoofGeometry(), []);
  const slopedRoofGeo = useMemo(() => createSlopedRoofGeometry(), []);

  const buildingRenderData = useMemo(() => {
    return buildings.map((b) => {
      const terrainY = getTerrainHeight(b.position.x, b.position.z);
      const palette = BUILDING_TYPE_COLORS[b.type] || BUILDING_TYPE_COLORS.house;
      const colorIdx = Math.abs(Math.floor(terrainNoise(b.position.x * 0.1, b.position.z * 0.1) * palette.body.length));
      const bodyColor = new THREE.Color(palette.body[colorIdx % palette.body.length]);
      const roofColor = new THREE.Color(palette.roof[colorIdx % palette.roof.length]);
      const foundationColor = bodyColor.clone().multiplyScalar(0.6);
      return { ...b, terrainY, bodyColor, roofColor, foundationColor };
    });
  }, [buildings]);

  // Separate buildings by roof type
  const { flatRoofBuildings, peakedRoofBuildings, slopedRoofBuildings, storeBuildings, towerBuildings } = useMemo(() => {
    const flat: typeof buildingRenderData = [];
    const peaked: typeof buildingRenderData = [];
    const sloped: typeof buildingRenderData = [];
    const stores: typeof buildingRenderData = [];
    const towers: typeof buildingRenderData = [];
    buildingRenderData.forEach((b) => {
      if (b.type === 'house') peaked.push(b);
      else if (b.type === 'shed') sloped.push(b);
      else flat.push(b);
      if (b.type === 'store') stores.push(b);
      if (b.type === 'tower') towers.push(b);
    });
    return { flatRoofBuildings: flat, peakedRoofBuildings: peaked, slopedRoofBuildings: sloped, storeBuildings: stores, towerBuildings: towers };
  }, [buildingRenderData]);

  // Set all instances
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // Bodies
    if (bodyRef.current) {
      buildingRenderData.forEach((b, i) => {
        const foundationH = 0.6;
        const bodyH = b.height - foundationH;
        dummy.position.set(b.position.x, b.terrainY + foundationH + bodyH / 2, b.position.z);
        dummy.rotation.set(0, 0, 0);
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
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.width + 1.2, 0.6, b.depth + 1.2);
        dummy.updateMatrix();
        foundationRef.current!.setMatrixAt(i, dummy.matrix);
        foundationRef.current!.setColorAt(i, b.foundationColor);
      });
      foundationRef.current.instanceMatrix.needsUpdate = true;
      if (foundationRef.current.instanceColor) foundationRef.current.instanceColor.needsUpdate = true;
    }

    // Flat roofs (warehouse, compound, tower, store)
    if (flatRoofRef.current) {
      flatRoofBuildings.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + b.height + 0.15, b.position.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.width + 0.8, 0.3, b.depth + 0.8);
        dummy.updateMatrix();
        flatRoofRef.current!.setMatrixAt(i, dummy.matrix);
        flatRoofRef.current!.setColorAt(i, b.roofColor);
      });
      flatRoofRef.current.instanceMatrix.needsUpdate = true;
      if (flatRoofRef.current.instanceColor) flatRoofRef.current.instanceColor.needsUpdate = true;
    }

    // Peaked roofs (house)
    if (peakedRoofRef.current) {
      peakedRoofBuildings.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + b.height, b.position.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.width * 0.6, b.depth * 0.55, (b.width + 1.0) * 0.55);
        dummy.updateMatrix();
        peakedRoofRef.current!.setMatrixAt(i, dummy.matrix);
        peakedRoofRef.current!.setColorAt(i, b.roofColor);
      });
      peakedRoofRef.current.instanceMatrix.needsUpdate = true;
      if (peakedRoofRef.current.instanceColor) peakedRoofRef.current.instanceColor.needsUpdate = true;
    }

    // Sloped roofs (shed)
    if (slopedRoofRef.current) {
      slopedRoofBuildings.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + b.height, b.position.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.width * 0.6, b.depth * 0.55, (b.width + 0.6) * 0.55);
        dummy.updateMatrix();
        slopedRoofRef.current!.setMatrixAt(i, dummy.matrix);
        slopedRoofRef.current!.setColorAt(i, b.roofColor);
      });
      slopedRoofRef.current.instanceMatrix.needsUpdate = true;
      if (slopedRoofRef.current.instanceColor) slopedRoofRef.current.instanceColor.needsUpdate = true;
    }

    // Store awnings
    if (awningRef.current) {
      storeBuildings.forEach((b, i) => {
        dummy.position.set(b.position.x, b.terrainY + 3.2, b.position.z + b.depth / 2 + 1.2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.width * 0.8, 0.08, 2.0);
        dummy.updateMatrix();
        awningRef.current!.setMatrixAt(i, dummy.matrix);
        awningRef.current!.setColorAt(i, new THREE.Color('#cc3838'));
      });
      awningRef.current.instanceMatrix.needsUpdate = true;
      if (awningRef.current.instanceColor) awningRef.current.instanceColor.needsUpdate = true;
    }

    // Tower balconies
    if (balconyRef.current) {
      let idx = 0;
      towerBuildings.forEach((b) => {
        const floors = Math.max(1, Math.floor(b.height / 4));
        for (let floor = 1; floor < floors; floor++) {
          if (idx >= 30) break;
          const y = b.terrainY + 0.6 + floor * 4;
          dummy.position.set(b.position.x, y, b.position.z + b.depth / 2 + 0.5);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(b.width * 0.9, 0.15, 1.5);
          dummy.updateMatrix();
          balconyRef.current!.setMatrixAt(idx, dummy.matrix);
          balconyRef.current!.setColorAt(idx, new THREE.Color('#606060'));
          idx++;
        }
      });
      // Hide unused instances
      for (let i = idx; i < 30; i++) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        balconyRef.current!.setMatrixAt(i, dummy.matrix);
      }
      balconyRef.current.instanceMatrix.needsUpdate = true;
      if (balconyRef.current.instanceColor) balconyRef.current.instanceColor.needsUpdate = true;
    }
  }, [buildingRenderData, flatRoofBuildings, peakedRoofBuildings, slopedRoofBuildings, storeBuildings, towerBuildings]);

  // Window + door data
  const windowData = useMemo(() => {
    const windows: { px: number; py: number; pz: number; rotY: number; isFrame: boolean; scaleX: number; scaleY: number }[] = [];
    const doors: { px: number; py: number; pz: number; rotY: number }[] = [];

    buildingRenderData.forEach((b) => {
      const floors = Math.max(1, Math.floor(b.height / 3.5));
      const foundationH = 0.6;
      const winW = b.type === 'warehouse' ? 2.0 : 1.5;
      const winH = b.type === 'tower' ? 2.0 : 1.5;

      for (let floor = 0; floor < floors; floor++) {
        const y = b.terrainY + foundationH + 1.5 + floor * 3.2;
        const windowSpacing = b.width * 0.3;

        for (let w = -1; w <= 1; w += 2) {
          const wx = b.position.x + w * windowSpacing;
          const wz = b.position.z + b.depth / 2 + 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: 0, isFrame: true, scaleX: winW, scaleY: winH });
          windows.push({ px: wx, py: y, pz: wz + 0.005, rotY: 0, isFrame: false, scaleX: winW * 0.75, scaleY: winH * 0.75 });
        }

        for (let w = -1; w <= 1; w += 2) {
          const wx = b.position.x + w * windowSpacing;
          const wz = b.position.z - b.depth / 2 - 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: Math.PI, isFrame: true, scaleX: winW, scaleY: winH });
          windows.push({ px: wx, py: y, pz: wz - 0.005, rotY: Math.PI, isFrame: false, scaleX: winW * 0.75, scaleY: winH * 0.75 });
        }

        for (let w = -1; w <= 1; w += 2) {
          const wz = b.position.z + w * (b.depth * 0.3);
          const wx = b.position.x - b.width / 2 - 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: Math.PI / 2, isFrame: true, scaleX: winW, scaleY: winH });
          windows.push({ px: wx - 0.005, py: y, pz: wz, rotY: Math.PI / 2, isFrame: false, scaleX: winW * 0.75, scaleY: winH * 0.75 });
        }

        for (let w = -1; w <= 1; w += 2) {
          const wz = b.position.z + w * (b.depth * 0.3);
          const wx = b.position.x + b.width / 2 + 0.02;
          windows.push({ px: wx, py: y, pz: wz, rotY: -Math.PI / 2, isFrame: true, scaleX: winW, scaleY: winH });
          windows.push({ px: wx + 0.005, py: y, pz: wz, rotY: -Math.PI / 2, isFrame: false, scaleX: winW * 0.75, scaleY: winH * 0.75 });
        }
      }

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

    const frames = windowData.windows.filter((w) => w.isFrame);
    if (windowFrameRef.current && frames.length > 0) {
      frames.forEach((w, i) => {
        dummy.position.set(w.px, w.py, w.pz);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(w.scaleX, w.scaleY, 1);
        dummy.updateMatrix();
        windowFrameRef.current!.setMatrixAt(i, dummy.matrix);
        windowFrameRef.current!.setColorAt(i, new THREE.Color('#9a9a9a'));
      });
      windowFrameRef.current.instanceMatrix.needsUpdate = true;
      if (windowFrameRef.current.instanceColor) windowFrameRef.current.instanceColor.needsUpdate = true;
    }

    const panes = windowData.windows.filter((w) => !w.isFrame);
    if (windowRef.current && panes.length > 0) {
      panes.forEach((w, i) => {
        dummy.position.set(w.px, w.py, w.pz);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(w.scaleX, w.scaleY, 1);
        dummy.updateMatrix();
        windowRef.current!.setMatrixAt(i, dummy.matrix);
        windowRef.current!.setColorAt(i, new THREE.Color('#1a1a2e'));
      });
      windowRef.current.instanceMatrix.needsUpdate = true;
      if (windowRef.current.instanceColor) windowRef.current.instanceColor.needsUpdate = true;
    }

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
      <instancedMesh ref={foundationRef} args={[undefined, undefined, buildings.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0.05} />
      </instancedMesh>

      <instancedMesh ref={bodyRef} args={[undefined, undefined, buildings.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.8} metalness={0.1} />
      </instancedMesh>

      {flatRoofBuildings.length > 0 && (
        <instancedMesh ref={flatRoofRef} args={[undefined, undefined, flatRoofBuildings.length]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.7} metalness={0.15} />
        </instancedMesh>
      )}

      {peakedRoofBuildings.length > 0 && (
        <instancedMesh ref={peakedRoofRef} args={[undefined, undefined, peakedRoofBuildings.length]} castShadow>
          <primitive object={peakedRoofGeo} attach="geometry" />
          <meshStandardMaterial roughness={0.7} metalness={0.1} />
        </instancedMesh>
      )}

      {slopedRoofBuildings.length > 0 && (
        <instancedMesh ref={slopedRoofRef} args={[undefined, undefined, slopedRoofBuildings.length]} castShadow>
          <primitive object={slopedRoofGeo} attach="geometry" />
          <meshStandardMaterial roughness={0.75} metalness={0.1} />
        </instancedMesh>
      )}

      {storeBuildings.length > 0 && (
        <instancedMesh ref={awningRef} args={[undefined, undefined, storeBuildings.length]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.6} metalness={0.1} />
        </instancedMesh>
      )}

      <instancedMesh ref={balconyRef} args={[undefined, undefined, 30]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.7} metalness={0.2} />
      </instancedMesh>

      {frameCount > 0 && (
        <instancedMesh ref={windowFrameRef} args={[undefined, undefined, frameCount]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial roughness={0.7} metalness={0.1} side={THREE.DoubleSide} />
        </instancedMesh>
      )}

      {paneCount > 0 && (
        <instancedMesh ref={windowRef} args={[undefined, undefined, paneCount]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial roughness={0.2} metalness={0.6} emissive="#111133" emissiveIntensity={0.2} side={THREE.DoubleSide} />
        </instancedMesh>
      )}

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
// TREES - Pine and Deciduous with more variety
// ============================================
function Trees() {
  const trees = useGameStore((s) => s.trees);

  if (trees.length === 0) return null;

  return (
    <group>
      {trees.map((tree) => {
        const terrainY = getTerrainHeight(tree.position.x, tree.position.z);
        if (terrainY < 1.2) return null;

        const typeNoise = terrainNoise(tree.position.x * 0.1, tree.position.z * 0.1);
        const isPine = typeNoise > 0.35;
        const colorShift = (typeNoise - 0.5) * 0.12;
        const scale = tree.scale * (0.8 + terrainNoise(tree.position.x * 0.5, tree.position.z * 0.5) * 0.4);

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

function PineTree({ scale, colorShift }: { scale: number; colorShift: number }) {
  const trunkColor = new THREE.Color('#3d2b1f');
  const foliage1 = new THREE.Color().setHSL(0.3 + colorShift, 0.6, 0.18);
  const foliage2 = new THREE.Color().setHSL(0.32 + colorShift, 0.55, 0.22);
  const foliage3 = new THREE.Color().setHSL(0.28 + colorShift, 0.5, 0.15);

  return (
    <group>
      <mesh position={[0, scale * 2, 0]} castShadow>
        <cylinderGeometry args={[scale * 0.1, scale * 0.2, scale * 4, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[0, scale * 3.5, 0]} castShadow>
        <coneGeometry args={[scale * 2.2, scale * 3.5, 7]} />
        <meshStandardMaterial color={foliage1} roughness={0.85} />
      </mesh>
      <mesh position={[0, scale * 5.5, 0]} castShadow>
        <coneGeometry args={[scale * 1.6, scale * 2.8, 7]} />
        <meshStandardMaterial color={foliage2} roughness={0.85} />
      </mesh>
      <mesh position={[0, scale * 7.0, 0]} castShadow>
        <coneGeometry args={[scale * 1.0, scale * 2.0, 7]} />
        <meshStandardMaterial color={foliage3} roughness={0.85} />
      </mesh>
    </group>
  );
}

function DeciduousTree({ scale, colorShift }: { scale: number; colorShift: number }) {
  const trunkColor = new THREE.Color('#5c3d1e');
  const foliageMain = new THREE.Color().setHSL(0.28 + colorShift, 0.5, 0.28);
  const foliageSide1 = new THREE.Color().setHSL(0.3 + colorShift, 0.55, 0.32);
  const foliageSide2 = new THREE.Color().setHSL(0.26 + colorShift, 0.45, 0.25);

  return (
    <group>
      <mesh position={[0, scale * 2, 0]} castShadow>
        <cylinderGeometry args={[scale * 0.15, scale * 0.25, scale * 4, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, scale * 5, 0]} castShadow>
        <sphereGeometry args={[scale * 2.2, 8, 8]} />
        <meshStandardMaterial color={foliageMain} roughness={0.85} />
      </mesh>
      <mesh position={[scale * 1.2, scale * 4.5, scale * 0.5]} castShadow>
        <sphereGeometry args={[scale * 1.4, 8, 6]} />
        <meshStandardMaterial color={foliageSide1} roughness={0.85} />
      </mesh>
      <mesh position={[-scale * 0.8, scale * 4.8, -scale * 0.8]} castShadow>
        <sphereGeometry args={[scale * 1.3, 8, 6]} />
        <meshStandardMaterial color={foliageSide2} roughness={0.85} />
      </mesh>
      <mesh position={[scale * 0.3, scale * 6.2, scale * 0.2]} castShadow>
        <sphereGeometry args={[scale * 1.0, 7, 6]} />
        <meshStandardMaterial color={foliageSide1} roughness={0.85} />
      </mesh>
    </group>
  );
}

// ============================================
// BUSHES - Semi-transparent sphere clusters for hiding
// ============================================
function Bushes() {
  const bushes = useGameStore((s) => s.bushes);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!meshRef.current || bushes.length === 0) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    bushes.forEach((bush, i) => {
      const terrainY = getTerrainHeight(bush.position.x, bush.position.z);
      if (terrainY < 1.5) {
        dummy.position.set(bush.position.x, -100, bush.position.z);
        dummy.scale.set(0.01, 0.01, 0.01);
        dummy.updateMatrix();
        meshRef.current!.setMatrixAt(i, dummy.matrix);
        meshRef.current!.setColorAt(i, new THREE.Color('#000000'));
        return;
      }
      const s = bush.scale;
      dummy.position.set(bush.position.x, terrainY + s * 0.5, bush.position.z);
      dummy.rotation.set(0, terrainNoise(bush.position.x, bush.position.z) * Math.PI * 2, 0);
      dummy.scale.set(s * 1.2, s * 0.9, s * 1.2);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);

      const g = 0.15 + terrainNoise(bush.position.x * 0.5, bush.position.z * 0.5) * 0.15;
      color.setRGB(g * 0.5, g, g * 0.25);
      meshRef.current!.setColorAt(i, color);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [bushes]);

  if (bushes.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, bushes.length]} castShadow>
      <sphereGeometry args={[1, 8, 6]} />
      <meshStandardMaterial roughness={0.9} metalness={0} transparent opacity={0.75} />
    </instancedMesh>
  );
}

// ============================================
// COVER OBJECTS - Crates, sandbags, barrels, walls
// ============================================
function CoverObjects() {
  const cover = useGameStore((s) => s.cover);
  const crateRef = useRef<THREE.InstancedMesh>(null);
  const sandbagRef = useRef<THREE.InstancedMesh>(null);
  const barrelRef = useRef<THREE.InstancedMesh>(null);
  const wallRef = useRef<THREE.InstancedMesh>(null);

  const { crates, sandbags, barrels, walls } = useMemo(() => {
    const c: typeof cover = [];
    const s: typeof cover = [];
    const b: typeof cover = [];
    const w: typeof cover = [];
    cover.forEach((obj) => {
      if (obj.type === 'crate') c.push(obj);
      else if (obj.type === 'sandbag') s.push(obj);
      else if (obj.type === 'barrel') b.push(obj);
      else if (obj.type === 'wall') w.push(obj);
    });
    return { crates: c, sandbags: s, barrels: b, walls: w };
  }, [cover]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (crateRef.current) {
      crates.forEach((c, i) => {
        const ty = getTerrainHeight(c.position.x, c.position.z);
        dummy.position.set(c.position.x, ty + c.scale * 0.6, c.position.z);
        dummy.rotation.set(0, c.rotation, 0);
        dummy.scale.set(c.scale * 1.2, c.scale * 1.2, c.scale * 1.2);
        dummy.updateMatrix();
        crateRef.current!.setMatrixAt(i, dummy.matrix);
        const shade = 0.35 + terrainNoise(c.position.x, c.position.z) * 0.15;
        color.setRGB(shade + 0.1, shade, shade * 0.7);
        crateRef.current!.setColorAt(i, color);
      });
      crateRef.current.instanceMatrix.needsUpdate = true;
      if (crateRef.current.instanceColor) crateRef.current.instanceColor.needsUpdate = true;
    }

    if (sandbagRef.current) {
      sandbags.forEach((s, i) => {
        const ty = getTerrainHeight(s.position.x, s.position.z);
        dummy.position.set(s.position.x, ty + s.scale * 0.3, s.position.z);
        dummy.rotation.set(0, s.rotation, 0);
        dummy.scale.set(s.scale * 2.0, s.scale * 0.6, s.scale * 1.0);
        dummy.updateMatrix();
        sandbagRef.current!.setMatrixAt(i, dummy.matrix);
        color.setRGB(0.55, 0.48, 0.35);
        sandbagRef.current!.setColorAt(i, color);
      });
      sandbagRef.current.instanceMatrix.needsUpdate = true;
      if (sandbagRef.current.instanceColor) sandbagRef.current.instanceColor.needsUpdate = true;
    }

    if (barrelRef.current) {
      barrels.forEach((b, i) => {
        const ty = getTerrainHeight(b.position.x, b.position.z);
        dummy.position.set(b.position.x, ty + b.scale * 0.7, b.position.z);
        dummy.rotation.set(0, b.rotation, 0);
        dummy.scale.set(b.scale * 0.5, b.scale * 1.2, b.scale * 0.5);
        dummy.updateMatrix();
        barrelRef.current!.setMatrixAt(i, dummy.matrix);
        color.setRGB(0.3, 0.35, 0.3);
        barrelRef.current!.setColorAt(i, color);
      });
      barrelRef.current.instanceMatrix.needsUpdate = true;
      if (barrelRef.current.instanceColor) barrelRef.current.instanceColor.needsUpdate = true;
    }

    if (wallRef.current) {
      walls.forEach((w, i) => {
        const ty = getTerrainHeight(w.position.x, w.position.z);
        dummy.position.set(w.position.x, ty + w.scale * 1.0, w.position.z);
        dummy.rotation.set(0, w.rotation, 0);
        dummy.scale.set(w.scale * 3.0, w.scale * 2.0, w.scale * 0.3);
        dummy.updateMatrix();
        wallRef.current!.setMatrixAt(i, dummy.matrix);
        color.setRGB(0.5, 0.48, 0.42);
        wallRef.current!.setColorAt(i, color);
      });
      wallRef.current.instanceMatrix.needsUpdate = true;
      if (wallRef.current.instanceColor) wallRef.current.instanceColor.needsUpdate = true;
    }
  }, [crates, sandbags, barrels, walls]);

  if (cover.length === 0) return null;

  return (
    <group>
      {crates.length > 0 && (
        <instancedMesh ref={crateRef} args={[undefined, undefined, crates.length]} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.85} metalness={0.05} />
        </instancedMesh>
      )}
      {sandbags.length > 0 && (
        <instancedMesh ref={sandbagRef} args={[undefined, undefined, sandbags.length]} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.5, 1, 8]} />
          <meshStandardMaterial roughness={0.95} metalness={0} />
        </instancedMesh>
      )}
      {barrels.length > 0 && (
        <instancedMesh ref={barrelRef} args={[undefined, undefined, barrels.length]} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.5, 1, 10]} />
          <meshStandardMaterial roughness={0.7} metalness={0.3} />
        </instancedMesh>
      )}
      {walls.length > 0 && (
        <instancedMesh ref={wallRef} args={[undefined, undefined, walls.length]} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.9} metalness={0.05} />
        </instancedMesh>
      )}
    </group>
  );
}

// ============================================
// VEHICLES - Sedan, Buggy, Truck with health bars
// ============================================
function VehicleModel({ vehicle }: { vehicle: { id: string; position: { x: number; y: number; z: number }; rotation: number; health: number; type: 'sedan' | 'buggy' | 'truck' } }) {
  const groupRef = useRef<THREE.Group>(null);
  const healthBarRef = useRef<THREE.Mesh>(null);
  const healthBgRef = useRef<THREE.Mesh>(null);
  const billboardRef = useRef<THREE.Group>(null);

  const terrainY = getTerrainHeight(vehicle.position.x, vehicle.position.z);

  useFrame(({ camera }) => {
    if (billboardRef.current) {
      billboardRef.current.quaternion.copy(camera.quaternion);
    }
    if (healthBarRef.current) {
      const hp = Math.max(0, vehicle.health / 200);
      healthBarRef.current.scale.x = Math.max(0.01, hp * 2);
      healthBarRef.current.position.x = -(1 - hp) * 1;
      const mat = healthBarRef.current.material as THREE.MeshStandardMaterial;
      if (hp > 0.5) mat.color.set('#44cc44');
      else if (hp > 0.25) mat.color.set('#ccaa22');
      else mat.color.set('#cc2222');
    }
  });

  const vType = vehicle.type;

  return (
    <group ref={groupRef} position={[vehicle.position.x, terrainY, vehicle.position.z]} rotation={[0, vehicle.rotation, 0]}>
      {vType === 'sedan' && (
        <group>
          {/* Body */}
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[2.0, 0.7, 4.0]} />
            <meshStandardMaterial color="#4a6a8a" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Cabin */}
          <mesh position={[0, 1.1, -0.2]} castShadow>
            <boxGeometry args={[1.8, 0.6, 2.2]} />
            <meshStandardMaterial color="#3a5a7a" roughness={0.3} metalness={0.4} />
          </mesh>
          {/* Windshield */}
          <mesh position={[0, 1.1, 0.85]} rotation={[0.3, 0, 0]}>
            <planeGeometry args={[1.7, 0.55]} />
            <meshStandardMaterial color="#88bbdd" roughness={0.1} metalness={0.8} transparent opacity={0.5} />
          </mesh>
          {/* Wheels */}
          {[[-0.9, 0.3, 1.3], [0.9, 0.3, 1.3], [-0.9, 0.3, -1.3], [0.9, 0.3, -1.3]].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.3, 0.3, 0.2, 8]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
            </mesh>
          ))}
          {/* Headlights */}
          <mesh position={[-0.6, 0.55, 2.01]}>
            <circleGeometry args={[0.15, 8]} />
            <meshStandardMaterial color="#ffeeaa" emissive="#ffeeaa" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0.6, 0.55, 2.01]}>
            <circleGeometry args={[0.15, 8]} />
            <meshStandardMaterial color="#ffeeaa" emissive="#ffeeaa" emissiveIntensity={0.3} />
          </mesh>
        </group>
      )}

      {vType === 'buggy' && (
        <group>
          {/* Lower body frame */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[1.6, 0.4, 3.0]} />
            <meshStandardMaterial color="#5a7a4a" roughness={0.6} metalness={0.3} />
          </mesh>
          {/* Roll cage - vertical bars */}
          {[[-0.7, 0, -0.8], [0.7, 0, -0.8], [-0.7, 0, 0.8], [0.7, 0, 0.8]].map((pos, i) => (
            <mesh key={i} position={[pos[0], 1.0, pos[2]] as [number, number, number]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 1.1, 6]} />
              <meshStandardMaterial color="#444444" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {/* Roll cage - top bars */}
          <mesh position={[0, 1.5, 0]} castShadow>
            <boxGeometry args={[1.5, 0.06, 1.7]} />
            <meshStandardMaterial color="#444444" roughness={0.5} metalness={0.6} />
          </mesh>
          {/* Seat */}
          <mesh position={[0, 0.8, -0.2]}>
            <boxGeometry args={[0.6, 0.4, 0.5]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.8} />
          </mesh>
          {/* Wheels (larger off-road) */}
          {[[-0.85, 0.35, 1.1], [0.85, 0.35, 1.1], [-0.85, 0.35, -1.1], [0.85, 0.35, -1.1]].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.38, 0.38, 0.25, 8]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {vType === 'truck' && (
        <group>
          {/* Long body/cargo */}
          <mesh position={[0, 0.7, -0.5]} castShadow>
            <boxGeometry args={[2.2, 1.0, 5.0]} />
            <meshStandardMaterial color="#6a6a5a" roughness={0.7} metalness={0.2} />
          </mesh>
          {/* Cabin */}
          <mesh position={[0, 1.2, 2.2]} castShadow>
            <boxGeometry args={[2.0, 0.8, 1.8]} />
            <meshStandardMaterial color="#5a5a4a" roughness={0.5} metalness={0.3} />
          </mesh>
          {/* Windshield */}
          <mesh position={[0, 1.3, 3.05]}>
            <planeGeometry args={[1.8, 0.6]} />
            <meshStandardMaterial color="#88bbdd" roughness={0.1} metalness={0.8} transparent opacity={0.5} />
          </mesh>
          {/* 6 Wheels */}
          {[[-1.0, 0.3, 2.5], [1.0, 0.3, 2.5], [-1.0, 0.3, 0.5], [1.0, 0.3, 0.5], [-1.0, 0.3, -1.5], [1.0, 0.3, -1.5]].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.35, 0.35, 0.25, 8]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {/* Health bar billboard */}
      <group ref={billboardRef} position={[0, 2.5, 0]}>
        <mesh ref={healthBgRef} position={[0, 0, 0]}>
          <planeGeometry args={[2.2, 0.2]} />
          <meshBasicMaterial color="#333333" transparent opacity={0.7} depthWrite={false} />
        </mesh>
        <mesh ref={healthBarRef} position={[0, 0, 0.001]}>
          <planeGeometry args={[2, 0.15]} />
          <meshBasicMaterial color="#44cc44" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function Vehicles() {
  const vehicles = useGameStore((s) => s.vehicles);
  const player = useGameStore((s) => s.player);

  if (vehicles.length === 0) return null;

  const viewRange = 250;

  return (
    <group>
      {vehicles.map((vehicle) => {
        const dx = vehicle.position.x - player.position.x;
        const dz = vehicle.position.z - player.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > viewRange) return null;

        return <VehicleModel key={vehicle.id} vehicle={vehicle} />;
      })}
    </group>
  );
}

// ============================================
// ROCKS - Scattered rock formations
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

    for (let i = 0; i < 20; i++) {
      const x = (terrainNoise(i * 13.7, i * 7.3) - 0.5) * MAP_SIZE * 0.8;
      const z = (terrainNoise(i * 9.1, i * 11.7) - 0.5) * MAP_SIZE * 0.8;
      const terrainY = getTerrainHeight(x, z);

      if (terrainY < 1.5) continue;

      rocks.push({
        x,
        z,
        scale: 1.5 + terrainNoise(i * 4.7, i * 2.3) * 3.0,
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
            <meshStandardMaterial color={rock.color} roughness={0.85} metalness={0.1} />
          </mesh>
        );
      })}
    </group>
  );
}

// ============================================
// GRENADES - Dark sphere with flashing red fuse light
// ============================================
function GrenadeComponent({ grenade }: { grenade: Grenade }) {
  const groupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const explosionRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!grenade.hasExploded && groupRef.current) {
      groupRef.current.position.set(grenade.position.x, grenade.position.y, grenade.position.z);

      if (flashRef.current) {
        const flashIntensity = Math.sin(Date.now() * 0.02) > 0 ? 1 : 0.1;
        const mat = flashRef.current.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 2 + flashIntensity * 5;
        mat.opacity = 0.5 + flashIntensity * 0.5;
      }
      if (lightRef.current) {
        lightRef.current.intensity = Math.sin(Date.now() * 0.02) > 0 ? 2 : 0.3;
      }
    }
  });

  if (grenade.hasExploded) {
    return <GrenadeExplosion position={grenade.position} />;
  }

  return (
    <group ref={groupRef} position={[grenade.position.x, grenade.position.y, grenade.position.z]}>
      {/* Grenade body */}
      <mesh castShadow>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.7} metalness={0.4} />
      </mesh>
      {/* Grenade pin/lever */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.04, 0.1, 0.04]} />
        <meshStandardMaterial color="#888888" roughness={0.5} metalness={0.8} />
      </mesh>
      {/* Flashing red fuse light */}
      <mesh ref={flashRef} position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.05, 6, 6]} />
        <meshStandardMaterial
          color="#ff0000"
          emissive="#ff0000"
          emissiveIntensity={3}
          transparent
          opacity={0.8}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} color="#ff2200" intensity={1} distance={5} decay={2} />
    </group>
  );
}

function GrenadeExplosion({ position }: { position: { x: number; y: number; z: number } }) {
  const groupRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const startTime = useRef(Date.now());
  const duration = 600;

  useFrame(() => {
    const elapsed = Date.now() - startTime.current;
    const progress = Math.min(1, elapsed / duration);
    const intensity = Math.max(0, 1 - progress);

    if (sphereRef.current) {
      const scale = 1 + progress * 11;
      sphereRef.current.scale.set(scale, scale, scale);
      const mat = sphereRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = intensity * 0.6;
      mat.emissiveIntensity = intensity * 3;
    }
    if (lightRef.current) {
      lightRef.current.intensity = intensity * 5;
    }
  });

  const terrainY = getTerrainHeight(position.x, position.z);

  return (
    <group ref={groupRef} position={[position.x, Math.max(position.y, terrainY + 0.5), position.z]}>
      <mesh ref={sphereRef}>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={3}
          transparent
          opacity={0.6}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} color="#ff6600" intensity={5} distance={15} decay={2} />
    </group>
  );
}

function Grenades() {
  const grenades = useGameStore((s) => s.grenades);

  if (grenades.length === 0) return null;

  return (
    <group>
      {grenades.map((grenade) => (
        <GrenadeComponent key={grenade.id} grenade={grenade} />
      ))}
    </group>
  );
}

// ============================================
// SUPPLY DROPS - Wooden crate descending on parachute
// ============================================
function SupplyDropComponent({ drop }: { drop: SupplyDrop }) {
  const groupRef = useRef<THREE.Group>(null);
  const crateRef = useRef<THREE.Group>(null);
  const parachuteRef = useRef<THREE.Mesh>(null);
  const smokeRef = useRef<THREE.Mesh>(null);
  const smokeTimeRef = useRef(0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const currentY = drop.isLanded
      ? getTerrainHeight(drop.targetPosition.x, drop.targetPosition.z) + 0.5
      : drop.position.y;

    groupRef.current.position.set(
      drop.isLanded ? drop.targetPosition.x : drop.position.x,
      currentY,
      drop.isLanded ? drop.targetPosition.z : drop.position.z
    );

    if (crateRef.current) {
      crateRef.current.rotation.y += delta * 0.3;
    }

    if (parachuteRef.current) {
      if (drop.isLanded) {
        parachuteRef.current.visible = false;
      } else {
        parachuteRef.current.visible = true;
        parachuteRef.current.position.y = 4 + Math.sin(Date.now() * 0.002) * 0.3;
        parachuteRef.current.rotation.y += delta * 0.5;
      }
    }

    // Red smoke when landed
    if (smokeRef.current) {
      if (drop.isLanded && !drop.isClaimed) {
        smokeTimeRef.current += delta;
        smokeRef.current.visible = true;
        const smokeScale = 0.5 + Math.sin(smokeTimeRef.current * 2) * 0.2;
        smokeRef.current.scale.set(smokeScale, smokeScale * 2, smokeScale);
        smokeRef.current.position.y = 1.5 + smokeTimeRef.current * 0.5 % 3;
        const mat = smokeRef.current.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0, 0.4 - (smokeTimeRef.current * 0.05 % 0.4));
      } else {
        smokeRef.current.visible = false;
      }
    }
  });

  if (drop.isClaimed) return null;

  return (
    <group ref={groupRef}>
      {/* Crate */}
      <group ref={crateRef}>
        <mesh castShadow>
          <boxGeometry args={[1.2, 1.0, 1.2]} />
          <meshStandardMaterial color="#8a6a3a" roughness={0.8} metalness={0.1} />
        </mesh>
        {/* Crate cross straps */}
        <mesh position={[0, 0, 0.61]}>
          <planeGeometry args={[0.15, 1.0]} />
          <meshStandardMaterial color="#555555" roughness={0.6} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.61]}>
          <planeGeometry args={[1.0, 0.15]} />
          <meshStandardMaterial color="#555555" roughness={0.6} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {/* Legendary glow */}
        <mesh>
          <sphereGeometry args={[0.8, 8, 8]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={0.4}
            transparent
            opacity={0.15}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Parachute */}
      <mesh ref={parachuteRef} position={[0, 4, 0]}>
        <coneGeometry args={[2.5, 2.0, 12, 1, true]} />
        <meshStandardMaterial
          color="#cc3333"
          roughness={0.7}
          metalness={0}
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Parachute lines */}
      {!drop.isLanded && (
        <>
          {[[-0.5, 0, -0.5], [0.5, 0, -0.5], [-0.5, 0, 0.5], [0.5, 0, 0.5]].map((anchor, i) => (
            <mesh key={i} position={[anchor[0] * 0.5, 2, anchor[2] * 0.5]}>
              <cylinderGeometry args={[0.015, 0.015, 3.5, 4]} />
              <meshStandardMaterial color="#888888" roughness={0.6} />
            </mesh>
          ))}
        </>
      )}

      {/* Red smoke when landed */}
      <mesh ref={smokeRef} position={[0, 2, 0]} visible={false}>
        <sphereGeometry args={[0.5, 6, 6]} />
        <meshStandardMaterial
          color="#ff2222"
          emissive="#ff0000"
          emissiveIntensity={0.5}
          transparent
          opacity={0.3}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function SupplyDrops() {
  const supplyDrops = useGameStore((s) => s.supplyDrops);

  if (supplyDrops.length === 0) return null;

  return (
    <group>
      {supplyDrops.map((drop) => (
        <SupplyDropComponent key={drop.id} drop={drop} />
      ))}
    </group>
  );
}

// ============================================
// LOOT ITEMS - Including grenade type
// ============================================
function LootItems() {
  const loot = useGameStore((s) => s.loot);
  const groupRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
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
              ) : item.type === 'grenade' ? (
                <sphereGeometry args={[0.1, 8, 8]} />
              ) : (
                <dodecahedronGeometry args={[0.1, 0]} />
              )}
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.8}
              />
            </mesh>
            {/* Grenade pin indicator */}
            {item.type === 'grenade' && (
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[0.03, 0.08, 0.03]} />
                <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.3} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// ZONE (Shrinking safe zone boundary) - More dramatic
// ============================================
function Zone() {
  const zone = useGameStore((s) => s.zone);
  const updateZone = useGameStore((s) => s.updateZone);
  const damagePlayer = useGameStore((s) => s.damagePlayer);
  const damageBot = useGameStore((s) => s.damageBot);
  const meshRef = useRef<THREE.Mesh>(null);
  const zoneDamageTimerRef = useRef(0);
  const [zoneTime, setZoneTime] = useState(0);

  useFrame((_, delta) => {
    const z = useGameStore.getState().zone;
    setZoneTime((prev) => prev + delta);

    if (!z.isShrinking && z.nextShrinkTime > 0 && Date.now() >= z.nextShrinkTime) {
      const newPhase = z.phase + 1;
      const shrinkAmount = Math.max(20, z.currentRadius * 0.6);
      updateZone({
        isShrinking: true,
        targetRadius: Math.max(20, z.currentRadius - shrinkAmount),
        phase: newPhase,
      });
    }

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

    zoneDamageTimerRef.current += delta;
    if (zoneDamageTimerRef.current >= 0.5) {
      zoneDamageTimerRef.current = 0;
      const currentZone = useGameStore.getState().zone;
      const currentPlayer = useGameStore.getState().player;
      const currentBots = useGameStore.getState().bots;

      if (currentPlayer.isAlive) {
        const dx = currentPlayer.position.x - currentZone.center.x;
        const dz = currentPlayer.position.z - currentZone.center.z;
        const distFromCenter = Math.sqrt(dx * dx + dz * dz);
        if (distFromCenter > currentZone.currentRadius) {
          damagePlayer(1, 'zone');
        }
      }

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
  const t = zoneTime;

  return (
    <group>
      {/* Outer electric storm wall */}
      <mesh ref={meshRef} position={[zone.center.x, height / 2, zone.center.z]}>
        <cylinderGeometry args={[radius, radius, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#1144cc"
          transparent
          opacity={zone.isShrinking ? 0.2 : 0.08}
          side={THREE.DoubleSide}
          emissive="#2266ff"
          emissiveIntensity={zone.isShrinking ? 1.0 : 0.3}
          depthWrite={false}
        />
      </mesh>

      {/* Middle electric layer - pulsing */}
      <mesh position={[zone.center.x, height / 2, zone.center.z]}>
        <cylinderGeometry args={[radius - 0.5, radius - 0.5, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#3366ee"
          transparent
          opacity={0.08 + Math.sin(t * 3) * 0.04}
          side={THREE.DoubleSide}
          emissive="#3366ff"
          emissiveIntensity={0.6 + Math.sin(t * 2) * 0.25}
          depthWrite={false}
        />
      </mesh>

      {/* Inner glow layer */}
      <mesh position={[zone.center.x, height / 2, zone.center.z]}>
        <cylinderGeometry args={[radius - 1.5, radius - 1.5, height, 64, 1, true]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={0.05 + Math.sin(t * 4) * 0.03}
          side={THREE.DoubleSide}
          emissive="#4488ff"
          emissiveIntensity={0.5 + Math.sin(t * 2.5) * 0.2}
          depthWrite={false}
        />
      </mesh>

      {/* Electric edge ring at top */}
      <mesh position={[zone.center.x, height, zone.center.z]}>
        <torusGeometry args={[radius, 1.0, 8, 64]} />
        <meshStandardMaterial
          color="#66aaff"
          transparent
          opacity={zone.isShrinking ? 0.7 : 0.3}
          emissive="#4488ff"
          emissiveIntensity={zone.isShrinking ? 2.5 : 0.8}
          depthWrite={false}
        />
      </mesh>

      {/* Electric edge ring at bottom */}
      <mesh position={[zone.center.x, 0.5, zone.center.z]}>
        <torusGeometry args={[radius, 0.6, 8, 64]} />
        <meshStandardMaterial
          color="#66aaff"
          transparent
          opacity={0.5}
          emissive="#4488ff"
          emissiveIntensity={1.5}
          depthWrite={false}
        />
      </mesh>

      {/* Middle electric ring */}
      <mesh position={[zone.center.x, height * 0.5, zone.center.z]}>
        <torusGeometry args={[radius, 0.4, 8, 64]} />
        <meshStandardMaterial
          color="#5599ff"
          transparent
          opacity={0.3 + Math.sin(t * 5) * 0.15}
          emissive="#4488ff"
          emissiveIntensity={1.0 + Math.sin(t * 3) * 0.5}
          depthWrite={false}
        />
      </mesh>

      {/* Zone floor ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[zone.center.x, 0.15, zone.center.z]}>
        <ringGeometry args={[radius - 0.5, radius + 0.5, 64]} />
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={0.6}
          emissive="#4488ff"
          emissiveIntensity={1.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Electric arc lines on the wall - more dramatic */}
      {zone.isShrinking && (
        <>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i / 12) * Math.PI * 2 + t * 0.7;
            const flicker = Math.sin(t * 18 + i * 5.3) > 0.6 ? 1 : 0;
            if (flicker === 0) return null;
            return (
              <pointLight
                key={`lightning-${i}`}
                position={[
                  zone.center.x + Math.cos(angle) * radius,
                  (Math.abs(Math.sin(t * 3 + i * 2.7)) * 0.8) * height + 3,
                  zone.center.z + Math.sin(angle) * radius,
                ]}
                color="#88bbff"
                intensity={4}
                distance={25}
                decay={2}
              />
            );
          })}
          {/* Additional electric streak rings */}
          {[0.25, 0.5, 0.75].map((hFrac, i) => {
            const streakOpacity = Math.sin(t * 8 + i * 4) > 0.5 ? 0.4 : 0.1;
            return (
              <mesh key={`streak-${i}`} position={[zone.center.x, height * hFrac, zone.center.z]}>
                <torusGeometry args={[radius, 0.3 + Math.sin(t * 6 + i) * 0.15, 6, 64]} />
                <meshStandardMaterial
                  color="#77bbff"
                  transparent
                  opacity={streakOpacity}
                  emissive="#6699ff"
                  emissiveIntensity={2.0}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </>
      )}
    </group>
  );
}

// ============================================
// BULLETS - Enhanced bullet trails
// ============================================
function Bullets() {
  const bullets = useGameStore((s) => s.bullets);
  const updateBullets = useGameStore((s) => s.updateBullets);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    const currentBullets = state.bullets;
    const collisionRadius = 0.8;

    if (currentBullets.length === 0) return;

    const newBullets: Bullet[] = [];
    let bulletsChanged = false;

    for (const bullet of currentBullets) {
      const newLifetime = bullet.lifetime + delta;

      if (newLifetime >= bullet.maxLifetime) {
        bulletsChanged = true;
        continue;
      }

      const newX = bullet.position.x + bullet.direction.x * bullet.speed * delta;
      const newY = bullet.position.y + bullet.direction.y * bullet.speed * delta;
      const newZ = bullet.position.z + bullet.direction.z * bullet.speed * delta;

      if (Math.abs(newX) > HALF_MAP || Math.abs(newZ) > HALF_MAP || newY < -1 || newY > 60) {
        bulletsChanged = true;
        continue;
      }

      const terrainH = getTerrainHeight(newX, newZ);
      if (newY <= terrainH) {
        bulletsChanged = true;
        continue;
      }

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
    <group>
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
            <mesh>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={3.0} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.5} transparent opacity={0.4} depthWrite={false} />
            </mesh>
            <mesh
              rotation={[
                Math.atan2(bullet.direction.y, Math.sqrt(bullet.direction.x ** 2 + bullet.direction.z ** 2)),
                0,
                -Math.atan2(bullet.direction.x, bullet.direction.z),
              ]}
            >
              <cylinderGeometry args={[0.015, 0.05, 1.2, 6]} />
              <meshStandardMaterial color={trailColor} emissive={trailColor} emissiveIntensity={2.0} transparent opacity={0.8} depthWrite={false} />
            </mesh>
            <mesh
              rotation={[
                Math.atan2(bullet.direction.y, Math.sqrt(bullet.direction.x ** 2 + bullet.direction.z ** 2)),
                0,
                -Math.atan2(bullet.direction.x, bullet.direction.z),
              ]}
            >
              <cylinderGeometry args={[0.005, 0.025, 2.0, 4]} />
              <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.0} transparent opacity={0.35} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// MUZZLE FLASH - Bright flash at weapon tip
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

    if (state.player.isAlive && state.player.isShooting) {
      if (now - lastPlayerShotTime.current > 50) {
        lastPlayerShotTime.current = now;
        const weaponSlot = state.player.weapons[state.player.activeWeaponIndex];
        const weaponDef = weaponSlot ? WEAPONS[weaponSlot.type] : null;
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

    for (const bot of state.bots) {
      if (!bot.isAlive) continue;
      const lastShot = lastBotShotTimes.current.get(bot.id) || 0;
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
        const alive = prev.filter((f) => now - f.timestamp < 60);
        return [...alive, ...newFlashes];
      });
    } else {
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
            <pointLight color={flash.color} intensity={2.0 * intensity} distance={5} decay={2} />
          </group>
        );
      })}
    </group>
  );
}

// ============================================
// HIT EFFECTS - Red particle burst and death flash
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

    if (state.hitMarker && state.hitMarker.timestamp !== lastHitMarkerTime.current) {
      lastHitMarkerTime.current = state.hitMarker.timestamp;

      for (const bot of state.bots) {
        const isDead = !bot.isAlive;
        if (isDead && !trackedDeadBots.current.has(bot.id)) {
          trackedDeadBots.current.add(bot.id);
          newEffects.push({
            id: `kill-${bot.id}-${now}`,
            position: { x: bot.position.x, y: bot.position.y + 1.0, z: bot.position.z },
            timestamp: now,
            isKill: true,
          });
        }
      }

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

    const aliveBotIds = new Set(state.bots.filter((b) => b.isAlive).map((b) => b.id));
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
          return (
            <group key={effect.id} position={[effect.position.x, effect.position.y, effect.position.z]}>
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
              <pointLight color="#ff2200" intensity={3.0 * intensity} distance={6} decay={2} />
            </group>
          );
        } else {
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
      <Bushes />
      <CoverObjects />
      <Vehicles />
      <Rocks />
      <Grenades />
      <SupplyDrops />
      <LootItems />
      <Zone />
      <Bullets />
      <MuzzleFlash />
      <HitEffects />
    </group>
  );
}
