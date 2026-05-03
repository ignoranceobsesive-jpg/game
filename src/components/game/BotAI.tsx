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

const ROAM_REACH_DIST = 3;
const LOOT_PICKUP_DIST = 2.5;
const FLEE_HEALTH_THRESHOLD = 30;
const ROTATION_LERP = 5;
const BOTS_PER_FRAME = 8;
const BOT_RADIUS = 0.5;

function distance2D(a: Vector3, b: Vector3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function randomPositionInMap(): Vector3 {
  const r = HALF_MAP - 30;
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

      if (minOverlap === overlapLeft) pushX = bx - halfW;
      else if (minOverlap === overlapRight) pushX = bx + halfW;
      else if (minOverlap === overlapFront) pushZ = bz - halfD;
      else pushZ = bz + halfD;
    }
  }
  return { pushX, pushZ, collided };
}

function hasLineOfSight(
  from: Vector3,
  to: Vector3,
  buildings: { position: Vector3; width: number; depth: number }[]
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist < 0.1) return true;

  const steps = Math.ceil(dist / 3);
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
        return false;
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
  // Find nearest enemy
  const enemies: EnemyInfo[] = [];

  if (player.isAlive) {
    const dist = distance2D(bot.position, player.position);
    enemies.push({ id: player.id, position: player.position, distance: dist, isPlayer: true });
  }

  for (const other of aliveBots) {
    if (other.id === bot.id) continue;
    const dist = distance2D(bot.position, other.position);
    enemies.push({ id: other.id, position: other.position, distance: dist, isPlayer: false });
  }

  enemies.sort((a, b) => a.distance - b.distance);

  let nearestEnemy: EnemyInfo | null = null;
  for (const enemy of enemies) {
    if (enemy.distance <= bot.detectionRange && hasLineOfSight(bot.position, enemy.position, buildings)) {
      nearestEnemy = enemy;
      break;
    }
  }

  // Zone check
  const distToZoneCenter = distance2D(bot.position, zone.center);
  const isOutsideZone = distToZoneCenter > zone.currentRadius;

  if (isOutsideZone) {
    if (!zoneDamageTimers.current[bot.id]) zoneDamageTimers.current[bot.id] = 0;
    zoneDamageTimers.current[bot.id] += dt;
    if (zoneDamageTimers.current[bot.id] >= 1) {
      zoneDamageTimers.current[bot.id] -= 1;
      store.damageBot(bot.id, ZONE_DAMAGE, 'zone');
    }
  } else {
    zoneDamageTimers.current[bot.id] = 0;
  }

  // Decide state
  let newState: BotState['state'] = 'roaming';
  let moveTarget: Vector3 | null = null;
  let shouldShoot = false;
  let shootTarget: EnemyInfo | null = null;

  if (bot.health < FLEE_HEALTH_THRESHOLD && nearestEnemy && nearestEnemy.distance < bot.detectionRange) {
    newState = 'fleeing';
    const fleeAngle = angleBetween(nearestEnemy.position, bot.position);
    moveTarget = {
      x: bot.position.x + Math.sin(fleeAngle) * 25,
      y: 0,
      z: bot.position.z + Math.cos(fleeAngle) * 25,
    };
  } else if (nearestEnemy && nearestEnemy.distance <= BOT_SHOOT_RANGE) {
    if (!reactionTimers.current[bot.id] || now - reactionTimers.current[bot.id] >= BOT_REACTION_TIME) {
      newState = 'shooting';
      shouldShoot = true;
      shootTarget = nearestEnemy;
      moveTarget = null;
    } else {
      newState = 'chasing';
      moveTarget = nearestEnemy.position;
    }
  } else if (nearestEnemy && nearestEnemy.distance <= bot.detectionRange) {
    newState = 'chasing';
    moveTarget = nearestEnemy.position;
    if (!reactionTimers.current[bot.id]) {
      reactionTimers.current[bot.id] = now;
    }
  } else {
    reactionTimers.current[bot.id] = 0;

    // Check for nearby loot
    let nearestLoot: { position: Vector3; distance: number; id: string; type: string; subType: string } | null = null;
    for (const item of loot) {
      if (item.isPicked) continue;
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
      newState = 'roaming';
      moveTarget = bot.roamTarget;
      const distToRoam = distance2D(bot.position, bot.roamTarget);
      if (distToRoam < ROAM_REACH_DIST) {
        const newRoamTarget = randomPositionInMap();
        store.updateBot(bot.id, { roamTarget: newRoamTarget });
        moveTarget = newRoamTarget;
      }
    }
  }

  // Zone override
  if (isOutsideZone) {
    moveTarget = zone.center;
    if (newState !== 'shooting') newState = 'fleeing';
  }

  // Movement
  let newX = bot.position.x;
  let newZ = bot.position.z;
  let newRotation = bot.rotation;

  if (moveTarget && newState !== 'shooting') {
    const targetAngle = angleBetween(bot.position, moveTarget);
    const dirX = Math.sin(targetAngle);
    const dirZ = Math.cos(targetAngle);
    const speed = newState === 'fleeing' ? BOT_SPEED * 1.15 : BOT_SPEED;
    newX = bot.position.x + dirX * speed * dt;
    newZ = bot.position.z + dirZ * speed * dt;
    newRotation = lerpAngle(bot.rotation, targetAngle, Math.min(1, ROTATION_LERP * dt));
  } else if (shouldShoot && shootTarget) {
    const targetAngle = angleBetween(bot.position, shootTarget.position);
    newRotation = lerpAngle(bot.rotation, targetAngle, Math.min(1, ROTATION_LERP * 2 * dt));
  }

  // Building collision
  const collision = checkBuildingCollision(newX, newZ, buildings);
  newX = collision.pushX;
  newZ = collision.pushZ;
  if (collision.collided && newState === 'roaming') {
    store.updateBot(bot.id, { roamTarget: randomPositionInMap() });
  }

  // Map boundaries
  newX = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newX));
  newZ = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newZ));

  // Shooting
  if (shouldShoot && shootTarget) {
    const weaponDef = WEAPONS[bot.weapon];
    if (weaponDef) {
      const timeBetweenShots = 1000 / weaponDef.fireRate;
      if (now - bot.lastShotTime >= timeBetweenShots) {
        const dist = shootTarget.distance;
        const effectiveAccuracy = bot.accuracy * (1 - (dist / BOT_SHOOT_RANGE) * 0.5);
        const pellets = bot.weapon === 'shotgun' ? SHOTGUN_PELLETS : 1;
        let damageDealt = 0;

        for (let p = 0; p < pellets; p++) {
          if (Math.random() < effectiveAccuracy) {
            damageDealt += weaponDef.damage;
          }
        }

        if (damageDealt > 0) {
          if (shootTarget.isPlayer) {
            store.damagePlayer(damageDealt, bot.id);
          } else {
            store.damageBot(shootTarget.id, damageDealt, bot.id);
          }
        }

        // Visual bullets
        const bulletCount = bot.weapon === 'shotgun' ? Math.min(SHOTGUN_PELLETS, 3) : 1;
        for (let p = 0; p < bulletCount; p++) {
          const direction = {
            x: shootTarget.position.x - bot.position.x,
            y: 0.5,
            z: shootTarget.position.z - bot.position.z,
          };
          const len = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);

          store.addBullet({
            id: `bullet-bot-${bot.id}-${now}-${p}`,
            position: { x: bot.position.x, y: 1.2, z: bot.position.z },
            direction: {
              x: direction.x / len + (Math.random() - 0.5) * 0.1,
              y: direction.y / len,
              z: direction.z / len + (Math.random() - 0.5) * 0.1,
            },
            speed: weaponDef.bulletSpeed,
            damage: 0,
            ownerId: bot.id,
            weaponType: bot.weapon,
            lifetime: 0,
            maxLifetime: weaponDef.range / weaponDef.bulletSpeed,
          });
        }

        store.updateBot(bot.id, { lastShotTime: now });
      }
    }
  }

  // Update bot state
  const terrainY = getTerrainHeight(newX, newZ);
  store.updateBot(bot.id, {
    position: { x: newX, y: terrainY, z: newZ },
    rotation: newRotation,
    state: newState,
    targetId: shootTarget?.id || nearestEnemy?.id || null,
  });
}

export default function BotAI() {
  const botIndexRef = useRef(0);
  const zoneDamageTimers = useRef<Record<string, number>>({});
  const reactionTimers = useRef<Record<string, number>>({});

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== 'playing') return;

    const dt = Math.min(delta, 0.05);
    const now = Date.now();
    const aliveBots = state.bots.filter((b) => b.isAlive);
    if (aliveBots.length === 0) return;

    const startIndex = botIndexRef.current % aliveBots.length;
    const processCount = Math.min(BOTS_PER_FRAME, aliveBots.length);

    for (let i = 0; i < processCount; i++) {
      const idx = (startIndex + i) % aliveBots.length;
      const bot = aliveBots[idx];
      processBot(bot, dt, now, state.player, aliveBots, state.buildings, state.loot, state.zone, state, zoneDamageTimers, reactionTimers);
    }

    botIndexRef.current = (botIndexRef.current + processCount) % aliveBots.length;
  });

  return null;
}
