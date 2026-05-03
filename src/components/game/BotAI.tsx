'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '@/game/store';
import {
  BOT_SPEED,
  BOT_SHOOT_RANGE,
  BOT_REACTION_TIME,
  WEAPONS,
  ZONE_DAMAGE,
  HALF_MAP,
  SHOTGUN_PELLETS,
} from '@/game/constants';
import { getTerrainHeight } from '@/game/terrain';
import type { BotState, Vector3 } from '@/game/types';

// ============================================
// BATTLE ROYALE - BOT AI SYSTEM
// ============================================
// Manages all AI-controlled bots with behavior states:
// roaming, chasing, shooting, fleeing, looting
// Processes bots in rotation for performance

/** Distance threshold to consider "reached" a roam target */
const ROAM_REACH_DIST = 3;

/** Distance threshold to pick up loot */
const LOOT_PICKUP_DIST = 2.5;

/** Flee health threshold */
const FLEE_HEALTH_THRESHOLD = 30;

/** How fast bots rotate toward their facing direction (lerp factor) */
const ROTATION_LERP = 5;

/** Number of bots to process per frame */
const BOTS_PER_FRAME = 6;

/** Bot collision radius for building AABB expansion */
const BOT_RADIUS = 0.5;

// ---- Utility functions ----

function distance2D(a: Vector3, b: Vector3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function randomPositionInMap(): Vector3 {
  const r = HALF_MAP - 20;
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * r;
  return {
    x: Math.cos(angle) * dist,
    y: 0,
    z: Math.sin(angle) * dist,
  };
}

function angleBetween(from: Vector3, to: Vector3): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function lerpAngle(from: number, to: number, t: number): number {
  const diff = normalizeAngle(to - from);
  return from + diff * t;
}

/** Check if a position is inside a building's expanded AABB and return push-back */
function checkBuildingCollision(
  x: number,
  z: number,
  buildings: { position: Vector3; width: number; depth: number }[]
): { pushX: number; pushZ: number; collided: boolean } {
  let pushX = x;
  let pushZ = z;
  let collided = false;

  for (const building of buildings) {
    const halfW = building.width / 2 + BOT_RADIUS;
    const halfD = building.depth / 2 + BOT_RADIUS;
    const bx = building.position.x;
    const bz = building.position.z;

    if (pushX > bx - halfW && pushX < bx + halfW && pushZ > bz - halfD && pushZ < bz + halfD) {
      collided = true;

      const overlapLeft = pushX - (bx - halfW);
      const overlapRight = (bx + halfW) - pushX;
      const overlapFront = pushZ - (bz - halfD);
      const overlapBack = (bz + halfD) - pushZ;

      const minOverlap = Math.min(overlapLeft, overlapRight, overlapFront, overlapBack);

      if (minOverlap === overlapLeft) {
        pushX = bx - halfW;
      } else if (minOverlap === overlapRight) {
        pushX = bx + halfW;
      } else if (minOverlap === overlapFront) {
        pushZ = bz - halfD;
      } else {
        pushZ = bz + halfD;
      }
    }
  }

  return { pushX, pushZ, collided };
}

/** Simple line-of-sight check: does a straight line from `from` to `to` intersect any building? */
function hasLineOfSight(
  from: Vector3,
  to: Vector3,
  buildings: { position: Vector3; width: number; depth: number }[]
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist < 0.1) return true;

  const steps = Math.ceil(dist / 3); // Check every 3 units
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = from.x + dx * t;
    const pz = from.z + dz * t;

    for (const b of buildings) {
      const halfW = b.width / 2;
      const halfD = b.depth / 2;
      if (
        px > b.position.x - halfW &&
        px < b.position.x + halfW &&
        pz > b.position.z - halfD &&
        pz < b.position.z + halfD
      ) {
        return false; // Blocked by building
      }
    }
  }
  return true;
}

interface EnemyInfo {
  id: string;
  position: Vector3;
  distance: number;
  isPlayer: boolean;
}

// ---- Main bot processing logic (outside component to avoid hoisting issues) ----

function processBot(
  bot: BotState,
  dt: number,
  now: number,
  player: { id: string; position: Vector3; isAlive: boolean },
  aliveBots: BotState[],
  buildings: { position: Vector3; width: number; depth: number }[],
  loot: { id: string; type: string; subType: string; position: Vector3; isPicked: boolean }[],
  zone: { center: Vector3; currentRadius: number },
  store: ReturnType<typeof useGameStore.getState>,
  zoneDamageTimers: React.MutableRefObject<Record<string, number>>,
  reactionTimers: React.MutableRefObject<Record<string, number>>
) {
  // === FIND NEAREST ENEMY ===
  const enemies: EnemyInfo[] = [];

  // Check player
  if (player.isAlive) {
    const dist = distance2D(bot.position, player.position);
    enemies.push({
      id: player.id,
      position: player.position,
      distance: dist,
      isPlayer: true,
    });
  }

  // Check other bots
  for (const other of aliveBots) {
    if (other.id === bot.id) continue;
    const dist = distance2D(bot.position, other.position);
    enemies.push({
      id: other.id,
      position: other.position,
      distance: dist,
      isPlayer: false,
    });
  }

  // Sort by distance
  enemies.sort((a, b) => a.distance - b.distance);

  // Find nearest visible enemy within detection range
  let nearestEnemy: EnemyInfo | null = null;
  for (const enemy of enemies) {
    if (enemy.distance <= bot.detectionRange && hasLineOfSight(bot.position, enemy.position, buildings)) {
      nearestEnemy = enemy;
      break;
    }
  }

  // === ZONE CHECK ===
  const distToZoneCenter = distance2D(bot.position, zone.center);
  const isOutsideZone = distToZoneCenter > zone.currentRadius;

  // Zone damage
  if (isOutsideZone) {
    if (!zoneDamageTimers.current[bot.id]) {
      zoneDamageTimers.current[bot.id] = 0;
    }
    zoneDamageTimers.current[bot.id] += dt;
    // Apply zone damage every second
    if (zoneDamageTimers.current[bot.id] >= 1) {
      zoneDamageTimers.current[bot.id] -= 1;
      store.damageBot(bot.id, ZONE_DAMAGE, 'zone');
    }
  } else {
    zoneDamageTimers.current[bot.id] = 0;
  }

  // === DECIDE STATE ===
  let newState: BotState['state'] = 'roaming';
  let moveTarget: Vector3 | null = null;
  let shouldShoot = false;
  let shootTarget: EnemyInfo | null = null;

  // Priority 1: Fleeing (low health and there's an enemy nearby)
  if (bot.health < FLEE_HEALTH_THRESHOLD && nearestEnemy && nearestEnemy.distance < bot.detectionRange) {
    newState = 'fleeing';
    // Move away from nearest enemy
    const fleeAngle = angleBetween(nearestEnemy.position, bot.position);
    moveTarget = {
      x: bot.position.x + Math.sin(fleeAngle) * 20,
      y: 0,
      z: bot.position.z + Math.cos(fleeAngle) * 20,
    };
  }
  // Priority 2: Shooting (enemy in range and has LoS)
  else if (nearestEnemy && nearestEnemy.distance <= BOT_SHOOT_RANGE) {
    // Check reaction timer - bots don't shoot instantly
    if (!reactionTimers.current[bot.id] || now - reactionTimers.current[bot.id] >= BOT_REACTION_TIME) {
      newState = 'shooting';
      shouldShoot = true;
      shootTarget = nearestEnemy;
      moveTarget = null; // Don't move while shooting
    } else {
      // Still reacting, chase toward them
      newState = 'chasing';
      moveTarget = nearestEnemy.position;
    }
  }
  // Priority 3: Chasing (enemy detected but out of shoot range)
  else if (nearestEnemy && nearestEnemy.distance <= bot.detectionRange) {
    newState = 'chasing';
    moveTarget = nearestEnemy.position;
    // Set reaction timer when we first notice an enemy
    if (!reactionTimers.current[bot.id]) {
      reactionTimers.current[bot.id] = now;
    }
  }
  // No enemy nearby - loot or roam
  else {
    // Reset reaction timer since no enemy
    reactionTimers.current[bot.id] = 0;

    // Check for nearby loot
    let nearestLoot: { position: Vector3; distance: number; id: string; type: string; subType: string } | null = null;
    for (const item of loot) {
      if (item.isPicked) continue;
      // Bots only loot weapons if they have a pistol, or health if wounded, or shield if no shield
      if (item.type === 'weapon' && bot.weapon !== 'pistol') continue;
      if (item.type === 'health' && bot.health >= 70) continue;
      if (item.type === 'shield' && bot.shield >= 50) continue;
      const dist = distance2D(bot.position, item.position);
      if (dist < bot.detectionRange * 0.6) {
        if (!nearestLoot || dist < nearestLoot.distance) {
          nearestLoot = { position: item.position, distance: dist, id: item.id, type: item.type, subType: item.subType };
        }
      }
    }

    if (nearestLoot) {
      newState = 'looting';
      moveTarget = nearestLoot.position;

      // Pick up loot if close enough
      if (nearestLoot.distance < LOOT_PICKUP_DIST) {
        const item = loot.find(l => l.id === nearestLoot!.id);
        if (item && !item.isPicked) {
          store.pickLoot(item.id);
          if (item.type === 'weapon') {
            store.updateBot(bot.id, { weapon: item.subType });
          } else if (item.type === 'health') {
            const healAmount = item.subType === 'medkit' ? 50 : 25;
            store.updateBot(bot.id, { health: Math.min(100, bot.health + healAmount) });
          } else if (item.type === 'shield') {
            const shieldAmount = item.subType === 'shield50' ? 50 : 25;
            store.updateBot(bot.id, { shield: Math.min(100, bot.shield + shieldAmount) });
          }
        }
      }
    } else {
      // Priority 5: Roaming
      newState = 'roaming';
      moveTarget = bot.roamTarget;

      // Check if reached roam target
      const distToRoam = distance2D(bot.position, bot.roamTarget);
      if (distToRoam < ROAM_REACH_DIST) {
        // Pick a new random roam target
        const newRoamTarget = randomPositionInMap();
        store.updateBot(bot.id, { roamTarget: newRoamTarget });
        moveTarget = newRoamTarget;
      }
    }
  }

  // === ZONE OVERRIDE: If outside zone, prioritize moving toward center ===
  if (isOutsideZone) {
    moveTarget = zone.center;
    if (newState !== 'shooting') {
      newState = 'fleeing';
    }
  }

  // === MOVEMENT ===
  let newX = bot.position.x;
  let newZ = bot.position.z;
  let newRotation = bot.rotation;

  if (moveTarget && newState !== 'shooting') {
    // Calculate direction to move target
    const targetAngle = angleBetween(bot.position, moveTarget);
    const dirX = Math.sin(targetAngle);
    const dirZ = Math.cos(targetAngle);

    // Move toward target
    const speed = newState === 'fleeing' ? BOT_SPEED * 1.1 : BOT_SPEED;
    newX = bot.position.x + dirX * speed * dt;
    newZ = bot.position.z + dirZ * speed * dt;

    // Smooth rotation toward movement direction
    newRotation = lerpAngle(bot.rotation, targetAngle, Math.min(1, ROTATION_LERP * dt));
  } else if (shouldShoot && shootTarget) {
    // Face the target when shooting
    const targetAngle = angleBetween(bot.position, shootTarget.position);
    newRotation = lerpAngle(bot.rotation, targetAngle, Math.min(1, ROTATION_LERP * 2 * dt));
  }

  // === BUILDING COLLISION ===
  const collision = checkBuildingCollision(newX, newZ, buildings);
  newX = collision.pushX;
  newZ = collision.pushZ;

  // If collision while roaming, pick a new roam target
  if (collision.collided && newState === 'roaming') {
    const newRoamTarget = randomPositionInMap();
    store.updateBot(bot.id, { roamTarget: newRoamTarget });
  }

  // === MAP BOUNDARIES ===
  newX = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newX));
  newZ = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newZ));

  // === SHOOTING ===
  if (shouldShoot && shootTarget) {
    const weaponDef = WEAPONS[bot.weapon];
    if (weaponDef) {
      const timeBetweenShots = 1000 / weaponDef.fireRate;
      if (now - bot.lastShotTime >= timeBetweenShots) {
        // Hitscan shooting: check if shot hits based on accuracy
        const dist = shootTarget.distance;
        const effectiveAccuracy = bot.accuracy * (1 - (dist / BOT_SHOOT_RANGE) * 0.5); // Accuracy decreases with distance
        const pellets = bot.weapon === 'shotgun' ? SHOTGUN_PELLETS : 1;
        let damageDealt = 0;

        for (let p = 0; p < pellets; p++) {
          if (Math.random() < effectiveAccuracy) {
            damageDealt += weaponDef.damage;
          }
        }

        // Apply damage if any pellets hit
        if (damageDealt > 0) {
          if (shootTarget.isPlayer) {
            store.damagePlayer(damageDealt, bot.id);
          } else {
            store.damageBot(shootTarget.id, damageDealt, bot.id);
          }
        }

        // Create visual bullet(s) for the shot (even misses create bullets for visual feedback)
        const bulletCount = bot.weapon === 'shotgun' ? SHOTGUN_PELLETS : 1;
        for (let p = 0; p < Math.min(bulletCount, 3); p++) { // Limit visual bullets for performance
          const direction = {
            x: shootTarget.position.x - bot.position.x,
            y: 0.5, // Slight upward angle
            z: shootTarget.position.z - bot.position.z,
          };
          const len = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);

          store.addBullet({
            id: `bullet-bot-${bot.id}-${now}-${p}`,
            position: {
              x: bot.position.x,
              y: 1.2,
              z: bot.position.z,
            },
            direction: {
              x: direction.x / len + (Math.random() - 0.5) * 0.1,
              y: direction.y / len,
              z: direction.z / len + (Math.random() - 0.5) * 0.1,
            },
            speed: weaponDef.bulletSpeed,
            damage: 0, // Damage already applied via hitscan
            ownerId: bot.id,
            weaponType: bot.weapon,
            lifetime: 0,
            maxLifetime: weaponDef.range / weaponDef.bulletSpeed,
          });
        }

        // Update last shot time
        store.updateBot(bot.id, { lastShotTime: now });
      }
    }
  }

  // === UPDATE BOT STATE ===
  const terrainY = getTerrainHeight(newX, newZ);
  store.updateBot(bot.id, {
    position: { x: newX, y: terrainY, z: newZ },
    rotation: newRotation,
    state: newState,
    targetId: shootTarget?.id || nearestEnemy?.id || null,
  });
}

// ---- Component ----

export default function BotAI() {
  // Track which bot index to start processing from each frame (rotation)
  const botIndexRef = useRef(0);
  // Track zone damage timers per bot
  const zoneDamageTimers = useRef<Record<string, number>>({});
  // Track reaction timers - bots don't react instantly
  const reactionTimers = useRef<Record<string, number>>({});

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== 'playing') return;

    const dt = Math.min(delta, 0.05);
    const now = Date.now();
    const bots = state.bots;
    const player = state.player;
    const buildings = state.buildings;
    const loot = state.loot;
    const zone = state.zone;

    const aliveBots = bots.filter((b) => b.isAlive);
    if (aliveBots.length === 0) return;

    // Determine which bots to process this frame (rotation for performance)
    const startIndex = botIndexRef.current % aliveBots.length;
    const processCount = Math.min(BOTS_PER_FRAME, aliveBots.length);

    for (let i = 0; i < processCount; i++) {
      const idx = (startIndex + i) % aliveBots.length;
      const bot = aliveBots[idx];

      processBot(bot, dt, now, player, aliveBots, buildings, loot, zone, state, zoneDamageTimers, reactionTimers);
    }

    // Advance the rotation index
    botIndexRef.current = (botIndexRef.current + processCount) % aliveBots.length;
  });

  // Pure logic component - no visual output
  return null;
}
