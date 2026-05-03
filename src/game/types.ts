// ============================================
// BATTLE ROYALE - GAME TYPES
// ============================================

export type GameState = 'lobby' | 'dropping' | 'playing' | 'spectating' | 'gameover';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface PlayerState {
  id: string;
  name: string;
  position: Vector3;
  rotation: number; // Y rotation
  health: number;
  shield: number;
  isAlive: boolean;
  weapons: (WeaponSlot | null)[];
  activeWeaponIndex: number;
  kills: number;
  velocity: Vector3;
  isGrounded: boolean;
  isSprinting: boolean;
  isShooting: boolean;
  isReloading: boolean;
  reloadTimer: number;
  lastShotTime: number;
  currentAmmo: number[];
}

export interface WeaponSlot {
  type: string;
  ammo: number;
  maxAmmo: number;
}

export interface BotState {
  id: string;
  name: string;
  position: Vector3;
  rotation: number;
  health: number;
  shield: number;
  isAlive: boolean;
  weapon: string;
  targetId: string | null;
  lastShotTime: number;
  state: 'roaming' | 'chasing' | 'shooting' | 'fleeing' | 'looting';
  roamTarget: Vector3;
  velocity: Vector3;
  detectionRange: number;
  accuracy: number;
}

export interface Bullet {
  id: string;
  position: Vector3;
  direction: Vector3;
  speed: number;
  damage: number;
  ownerId: string;
  weaponType: string;
  lifetime: number;
  maxLifetime: number;
}

export interface LootItem {
  id: string;
  type: 'weapon' | 'health' | 'shield' | 'ammo';
  subType: string;
  position: Vector3;
  isPicked: boolean;
  rarity: string;
}

export interface Building {
  id: string;
  position: Vector3;
  width: number;
  depth: number;
  height: number;
  color: string;
}

export interface TreeObj {
  id: string;
  position: Vector3;
  scale: number;
}

export interface ZoneState {
  center: Vector3;
  currentRadius: number;
  targetRadius: number;
  isShrinking: boolean;
  nextShrinkTime: number;
  phase: number;
}

export interface KillFeedEntry {
  id: string;
  killer: string;
  victim: string;
  weapon: string;
  timestamp: number;
}

export interface DamageIndicator {
  id: string;
  direction: number; // angle from which damage came
  timestamp: number;
}

export interface HitMarker {
  timestamp: number;
  isKill: boolean;
}
