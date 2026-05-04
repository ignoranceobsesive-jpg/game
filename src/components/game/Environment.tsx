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
// SKY DOME - PUBG-style dramatic gradient
// ============================================
function SkyDome() {
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color('#06101e') },
      midColor: { value: new THREE.Color('#1a4a7a') },
      horizonColor: { value: new THREE.Color('#ff7733') },
      sunColor: { value: new THREE.Color('#ffdd88') },
      offset: { value: 33 },
      exponent: { value: 0.5 },
    }),
    []
  );

  return (
    <mesh>
      <sphereGeometry args={[MAP_SIZE * 0.9, 48, 48]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPosition;
          varying vec3 vNormal;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform vec3 sunColor;
          uniform float offset;
          uniform float exponent;
          varying vec3 vWorldPosition;
          varying vec3 vNormal;
          void main() {
            float h = normalize(vWorldPosition + offset).y;
            float t = max(h, 0.0);
            vec3 color;
            if (t < 0.1) {
              color = mix(horizonColor, midColor, t / 0.1);
            } else if (t < 0.35) {
              color = mix(midColor, topColor, (t - 0.1) / 0.25);
            } else {
              color = mix(topColor, topColor * 0.4, pow((t - 0.35) / 0.65, exponent));
            }
            
            // Sun glow on horizon - warm band
            float sunAngle = atan(vWorldPosition.x, vWorldPosition.z);
            float sunGlow = exp(-pow(sunAngle - 0.5, 2.0) * 2.0) * (1.0 - t) * 0.4;
            color += sunColor * sunGlow;
            
            gl_FragColor = vec4(color, 1.0);
          }
        `}
        side={THREE.BackSide}
      />
    </mesh>
  );
}

// ============================================
// SUN - Dramatic low-angle sunset
// ============================================
function Sun() {
  const lightRef = useRef<THREE.DirectionalLight>(null);

  useFrame((state) => {
    if (lightRef.current) {
      const time = state.clock.elapsedTime * 0.002;
      lightRef.current.position.x = 120 + Math.cos(time) * 25;
      lightRef.current.position.z = 60 + Math.sin(time) * 25;
    }
  });

  return (
    <>
      <directionalLight
        ref={lightRef}
        position={[120, 40, 60]}
        intensity={2.5}
        color="#ffd699"
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-far={500}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
        shadow-bias={-0.0003}
      />
      {/* Sun visual disc */}
      <mesh position={[120, 40, 60]}>
        <sphereGeometry args={[5, 16, 16]} />
        <meshBasicMaterial color="#ffee99" />
      </mesh>
      {/* Sun halo */}
      <mesh position={[120, 40, 60]}>
        <sphereGeometry args={[14, 16, 16]} />
        <meshBasicMaterial color="#ffaa44" transparent opacity={0.08} />
      </mesh>
      {/* Sun outer glow */}
      <mesh position={[120, 40, 60]}>
        <sphereGeometry args={[25, 16, 16]} />
        <meshBasicMaterial color="#ff8822" transparent opacity={0.03} />
      </mesh>
      {/* Fill light */}
      <directionalLight
        position={[-80, 50, -40]}
        intensity={0.3}
        color="#7aa4cc"
      />
    </>
  );
}

// ============================================
// CLOUDS - Multi-layer drifting clouds
// ============================================
function Clouds() {
  const cloudsRef = useRef<THREE.Group>(null);

  const cloudData = useMemo(() => {
    const data: {
      position: [number, number, number];
      scale: [number, number, number];
      speed: number;
      opacity: number;
      color: string;
    }[] = [];
    // Lower cloud layer
    for (let i = 0; i < 25; i++) {
      data.push({
        position: [
          (Math.random() - 0.5) * MAP_SIZE * 0.9,
          70 + Math.random() * 30,
          (Math.random() - 0.5) * MAP_SIZE * 0.9,
        ],
        scale: [
          25 + Math.random() * 50,
          0.5 + Math.random() * 0.5,
          15 + Math.random() * 25,
        ],
        speed: 0.3 + Math.random() * 0.8,
        opacity: 0.1 + Math.random() * 0.15,
        color: '#f0e8dd',
      });
    }
    // High wispy layer
    for (let i = 0; i < 15; i++) {
      data.push({
        position: [
          (Math.random() - 0.5) * MAP_SIZE * 0.9,
          110 + Math.random() * 40,
          (Math.random() - 0.5) * MAP_SIZE * 0.9,
        ],
        scale: [
          40 + Math.random() * 60,
          0.3 + Math.random() * 0.3,
          20 + Math.random() * 30,
        ],
        speed: 0.5 + Math.random() * 1.0,
        opacity: 0.05 + Math.random() * 0.08,
        color: '#e8ddd0',
      });
    }
    return data;
  }, []);

  useFrame((_, delta) => {
    if (!cloudsRef.current) return;
    cloudsRef.current.children.forEach((child, i) => {
      const data = cloudData[i];
      child.position.x += data.speed * delta;
      if (child.position.x > MAP_SIZE / 2 + 60) {
        child.position.x = -MAP_SIZE / 2 - 60;
      }
    });
  });

  return (
    <group ref={cloudsRef}>
      {cloudData.map((data, i) => (
        <mesh key={i} position={data.position} scale={data.scale}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color={data.color}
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
// CHROMATIC ABERRATION OFFSET
// ============================================
const chromaticOffset = new THREE.Vector2(0.0004, 0.0004);

// ============================================
// MAIN ENVIRONMENT COMPONENT
// ============================================
export default function Environment() {
  return (
    <>
      <SkyDome />
      <Sun />
      <Clouds />

      {/* Ambient light - soft blue for shadows */}
      <ambientLight intensity={0.25} color="#8899bb" />

      {/* Hemisphere light - sky/ground */}
      <hemisphereLight
        color="#7aabcc"
        groundColor="#6b5a3e"
        intensity={0.65}
      />

      {/* Exponential fog - warm haze */}
      <fogExp2 attach="fog" args={['#c9a876', 0.004]} />

      {/* Post-processing */}
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.35}
          luminanceThreshold={0.85}
          luminanceSmoothing={0.3}
        />
        <Vignette
          offset={0.3}
          darkness={0.45}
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
