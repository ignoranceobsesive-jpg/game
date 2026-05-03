// ============================================
// TERRAIN GENERATION UTILITIES
// ============================================
// Shared noise functions for terrain heightmap.
// Used by World.tsx (mesh generation), PlayerController, and BotAI.

function noise2D(x: number, z: number): number {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  // Smooth hermite interpolation
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = noise2D(ix, iz);
  const b = noise2D(ix + 1, iz);
  const c = noise2D(ix, iz + 1);
  const d = noise2D(ix + 1, iz + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x: number, z: number): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxAmplitude = 0;
  for (let i = 0; i < 4; i++) {
    value += smoothNoise(x * frequency, z * frequency) * amplitude;
    maxAmplitude += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return value / maxAmplitude; // Normalized to [0, 1]
}

/** Returns the terrain height at world position (x, z). Range: [0, 8] */
export function getTerrainHeight(x: number, z: number): number {
  return fbm(x * 0.02, z * 0.02) * 8;
}

/** Noise function exposed for tree/rock type determination */
export function terrainNoise(x: number, z: number): number {
  return noise2D(x, z);
}
