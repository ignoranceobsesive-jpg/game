'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { MAP_SIZE } from '@/game/constants';

// ============================================
// SKY DOME - PUBG-style sunset gradient
// Deep blue at top, lighter blue mid, orange/pink at horizon
// ============================================
function SkyDome() {
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color('#0a1a3a') },
      midColor: { value: new THREE.Color('#2a5a8a') },
      horizonColor: { value: new THREE.Color('#ff8844') },
      offset: { value: 33 },
      exponent: { value: 0.5 },
    }),
    []
  );

  return (
    <mesh>
      <sphereGeometry args={[MAP_SIZE * 0.9, 32, 32]} />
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
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform float offset;
          uniform float exponent;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition + offset).y;
            float t = max(h, 0.0);
            vec3 color;
            if (t < 0.15) {
              // Horizon band: warm orange/pink
              color = mix(horizonColor, midColor, t / 0.15);
            } else if (t < 0.5) {
              // Mid sky: transition from mid blue to deeper blue
              color = mix(midColor, topColor, (t - 0.15) / 0.35);
            } else {
              // Top: deep blue/black
              color = mix(topColor, topColor * 0.5, pow((t - 0.5) / 0.5, exponent));
            }
            gl_FragColor = vec4(color, 1.0);
          }
        `}
        side={THREE.BackSide}
      />
    </mesh>
  );
}

// ============================================
// SUN - Low horizon for dramatic sunset shadows
// ============================================
function Sun() {
  const lightRef = useRef<THREE.DirectionalLight>(null);

  // Very slow rotation for subtle shadow movement
  useFrame((state) => {
    if (lightRef.current) {
      const time = state.clock.elapsedTime * 0.003;
      lightRef.current.position.x = 100 + Math.cos(time) * 20;
      lightRef.current.position.z = 50 + Math.sin(time) * 20;
    }
  });

  return (
    <>
      <directionalLight
        ref={lightRef}
        position={[100, 35, 50]}
        intensity={2.0}
        color="#ffd699"
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-far={400}
        shadow-camera-left={-150}
        shadow-camera-right={150}
        shadow-camera-top={150}
        shadow-camera-bottom={-150}
        shadow-bias={-0.0005}
      />
      {/* Sun visual disc - bright glow */}
      <mesh position={[100, 35, 50]}>
        <sphereGeometry args={[4, 16, 16]} />
        <meshBasicMaterial color="#ffdd88" />
      </mesh>
      {/* Sun halo - softer glow around the disc */}
      <mesh position={[100, 35, 50]}>
        <sphereGeometry args={[10, 16, 16]} />
        <meshBasicMaterial color="#ffaa44" transparent opacity={0.12} />
      </mesh>
      {/* Fill light from opposite side for shadow fill */}
      <directionalLight
        position={[-60, 40, -30]}
        intensity={0.25}
        color="#8ab4d0"
      />
    </>
  );
}

// ============================================
// CLOUDS - Semi-transparent drifting planes at high altitude
// ============================================
function Clouds() {
  const cloudsRef = useRef<THREE.Group>(null);

  const cloudData = useMemo(() => {
    const data: {
      position: [number, number, number];
      scale: [number, number, number];
      speed: number;
      opacity: number;
    }[] = [];
    for (let i = 0; i < 20; i++) {
      data.push({
        position: [
          (Math.random() - 0.5) * MAP_SIZE * 0.8,
          65 + Math.random() * 35,
          (Math.random() - 0.5) * MAP_SIZE * 0.8,
        ],
        scale: [
          20 + Math.random() * 40,
          0.5 + Math.random() * 0.5,
          12 + Math.random() * 18,
        ],
        speed: 0.3 + Math.random() * 0.8,
        opacity: 0.12 + Math.random() * 0.18,
      });
    }
    return data;
  }, []);

  useFrame((_, delta) => {
    if (!cloudsRef.current) return;
    cloudsRef.current.children.forEach((child, i) => {
      const data = cloudData[i];
      child.position.x += data.speed * delta;
      // Wrap around when off the map
      if (child.position.x > MAP_SIZE / 2 + 40) {
        child.position.x = -MAP_SIZE / 2 - 40;
      }
    });
  });

  return (
    <group ref={cloudsRef}>
      {cloudData.map((data, i) => (
        <mesh key={i} position={data.position} scale={data.scale}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#f0e8dd"
            transparent
            opacity={data.opacity}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

// ============================================
// CHROMATIC ABERRATION OFFSET - shared constant
// ============================================
const chromaticOffset = new THREE.Vector2(0.0005, 0.0005);

// ============================================
// MAIN ENVIRONMENT COMPONENT
// ============================================
export default function Environment() {
  return (
    <>
      {/* Sunset gradient sky dome */}
      <SkyDome />

      {/* Sun with dramatic low-angle shadows */}
      <Sun />

      {/* Drifting cloud layer */}
      <Clouds />

      {/* Soft blue ambient fill for shadow areas */}
      <ambientLight intensity={0.3} color="#8899bb" />

      {/* Hemisphere: sky blue above, warm earth below */}
      <hemisphereLight
        color="#7aabcc"
        groundColor="#6b5a3e"
        intensity={0.6}
      />

      {/* Exponential fog - warm haze for realistic distance fade */}
      <fogExp2 attach="fog" args={['#c9a876', 0.006]} />

      {/* Post-processing for cinematic look */}
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.4}
          luminanceThreshold={0.8}
          luminanceSmoothing={0.3}
        />
        <Vignette
          offset={0.3}
          darkness={0.4}
          blendFunction={BlendFunction.NORMAL}
        />
        <ChromaticAberration
          offset={chromaticOffset}
          blendFunction={BlendFunction.NORMAL}
        />
      </EffectComposer>
    </>
  );
}
