// ============================================
// TERRAIN GENERATION UTILITIES (EXPANDED)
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

function fbm(x: number, z: number, octaves: number = 5): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxAmplitude = 0;
  for (let i = 0; i < octaves; i++) {
    value += smoothNoise(x * frequency, z * frequency) * amplitude;
    maxAmplitude += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return value / maxAmplitude; // Normalized to [0, 1]
}

/** Returns the terrain height at world position (x, z). Range: [0, 15] */
export function getTerrainHeight(x: number, z: number): number {
  // Base rolling hills
  const base = fbm(x * 0.008, z * 0.008, 5) * 12;
  
  // Add medium frequency detail
  const detail = fbm(x * 0.03, z * 0.03, 3) * 3;
  
  // Add some ridges
  const ridge = Math.abs(fbm(x * 0.015 + 100, z * 0.015 + 100, 3) - 0.5) * 4;
  
  // Flatten near center slightly (spawn area)
  const distFromCenter = Math.sqrt(x * x + z * z);
  const centerFlatten = Math.max(0, 1 - distFromCenter / 100) * 3;
  
  return base + detail + ridge - centerFlatten;
}

/** Returns terrain steepness at a position (for vehicle speed reduction) */
export function getTerrainSteepness(x: number, z: number): number {
  const h = getTerrainHeight(x, z);
  const hx = getTerrainHeight(x + 1, z);
  const hz = getTerrainHeight(x, z + 1);
  const dx = hx - h;
  const dz = hz - h;
  return Math.sqrt(dx * dx + dz * dz);
}

/** Noise function exposed for tree/rock/bush type determination */
export function terrainNoise(x: number, z: number): number {
  return noise2D(x, z);
}

/** Check if position is in a water area */
export function isWaterArea(x: number, z: number): boolean {
  return getTerrainHeight(x, z) < 1.5;
}
