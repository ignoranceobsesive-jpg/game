'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAP_SIZE } from '@/game/constants';

// ============================================
// SKY DOME - gradient sky using custom shader
// ============================================
function SkyDome() {
  const uniforms = useMemo(() => ({
    topColor: { value: new THREE.Color('#87ceeb') },
    bottomColor: { value: new THREE.Color('#c8e6c9') },
    offset: { value: 20 },
    exponent: { value: 0.4 },
  }), []);

  return (
    <mesh>
      <sphereGeometry args={[MAP_SIZE * 0.8, 32, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          uniform float offset;
          uniform float exponent;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition + offset).y;
            gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
          }
        `}
        side={THREE.BackSide}
      />
    </mesh>
  );
}

// ============================================
// SUN - directional light with visual indicator
// ============================================
function Sun() {
  const lightRef = useRef<THREE.DirectionalLight>(null);

  // Slowly rotate sun for subtle shadow movement
  useFrame((state) => {
    if (lightRef.current) {
      const time = state.clock.elapsedTime * 0.01;
      lightRef.current.position.x = Math.cos(time) * 100;
      lightRef.current.position.z = Math.sin(time) * 100;
    }
  });

  return (
    <>
      <directionalLight
        ref={lightRef}
        position={[80, 100, 60]}
        intensity={1.5}
        color="#fff5e6"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={300}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.001}
      />
      {/* Sun visual indicator */}
      <mesh position={[80, 100, 60]}>
        <sphereGeometry args={[3, 12, 12]} />
        <meshBasicMaterial color="#fff5e0" />
      </mesh>
    </>
  );
}

// ============================================
// MAIN ENVIRONMENT COMPONENT
// ============================================
export default function Environment() {
  return (
    <>
      {/* Sky dome */}
      <SkyDome />

      {/* Sun with shadows */}
      <Sun />

      {/* Ambient light for base illumination */}
      <ambientLight intensity={0.35} color="#e8e8f0" />

      {/* Hemisphere light - sky blue above, ground green below */}
      <hemisphereLight
        color="#87ceeb"
        groundColor="#3a5a2a"
        intensity={0.5}
      />

      {/* Fog for atmosphere and draw distance limiting */}
      <fog attach="fog" args={['#b0c4de', 80, 280]} />

      {/* Secondary fill light from opposite side */}
      <directionalLight
        position={[-50, 60, -40]}
        intensity={0.3}
        color="#c4d4f0"
      />

      {/* Subtle ground bounce light */}
      <pointLight
        position={[0, 0.5, 0]}
        intensity={0.1}
        color="#4a7c3f"
        distance={50}
        decay={2}
      />
    </>
  );
}
