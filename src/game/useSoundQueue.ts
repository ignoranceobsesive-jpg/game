// ============================================
// BATTLE ROYALE - SOUND EFFECTS REACT HOOK
// Connects game store events to procedural sounds
// ============================================

import { useEffect, useRef } from 'react';
import { useGameStore } from './store';
import { gameSounds } from './sounds';

/**
 * Hook that watches the game store for state changes and triggers
 * corresponding sound effects. Must be called from a client component
 * inside the Canvas (or a child of the Game component).
 */
export function useSoundEffects() {
  // Track previous values to detect changes
  const prevIsShooting = useRef(false);
  const prevIsReloading = useRef(false);
  const prevHitMarkerTimestamp = useRef(0);
  const prevHealth = useRef(100);
  const prevShield = useRef(0);
  const prevGrenadeCount = useRef(0);
  const prevIsParachuting = useRef(false);
  const prevIsInVehicle = useRef(false);
  const prevVehicleSpeed = useRef(0);
  const prevIsZoneShrinking = useRef(false);
  const prevGrenadeExplosions = useRef(0);
  const prevLootPickedCount = useRef(0);
  const footstepTimer = useRef(0);
  const prevIsSprinting = useRef(false);
  const prevPosition = useRef({ x: 0, z: 0 });
  const isInitialized = useRef(false);
  const prevGameState = useRef<string>('');

  // Subscribe to store values
  const gameState = useGameStore((s) => s.gameState);
  const player = useGameStore((s) => s.player);
  const hitMarker = useGameStore((s) => s.hitMarker);
  const zone = useGameStore((s) => s.zone);
  const grenades = useGameStore((s) => s.grenades);
  const loot = useGameStore((s) => s.loot);
  const vehicles = useGameStore((s) => s.vehicles);
  const supplyDrops = useGameStore((s) => s.supplyDrops);
  const prevSupplyDropCount = useRef(0);

  useEffect(() => {
    // Initialize AudioContext on first interaction
    if (!isInitialized.current) {
      const initOnInteraction = () => {
        gameSounds.init();
        isInitialized.current = true;
        document.removeEventListener('click', initOnInteraction);
        document.removeEventListener('keydown', initOnInteraction);
      };
      document.addEventListener('click', initOnInteraction);
      document.addEventListener('keydown', initOnInteraction);

      return () => {
        document.removeEventListener('click', initOnInteraction);
        document.removeEventListener('keydown', initOnInteraction);
      };
    }
  }, []);

  useEffect(() => {
    if (!isInitialized.current) return;

    // === GAME STATE CHANGES ===
    if (gameState !== prevGameState.current) {
      if (gameState === 'gameover' || gameState === 'lobby') {
        gameSounds.stopAll();
      }
      prevGameState.current = gameState;
    }

    // Only process sound events during active gameplay
    if (gameState !== 'playing' && gameState !== 'dropping') return;

    // === SHOOTING - Gunshot sounds ===
    if (player.isShooting && !prevIsShooting.current) {
      const weaponSlot = player.weapons[player.activeWeaponIndex];
      if (weaponSlot) {
        gameSounds.playGunshot(weaponSlot.type);
      }
    }
    prevIsShooting.current = player.isShooting;

    // === RELOAD - Click-clack sound ===
    if (player.isReloading && !prevIsReloading.current) {
      gameSounds.playReload();
    }
    prevIsReloading.current = player.isReloading;

    // === HIT MARKER - Hit / Kill confirmation ===
    if (hitMarker && hitMarker.timestamp !== prevHitMarkerTimestamp.current) {
      if (hitMarker.isKill) {
        gameSounds.playKill();
      } else {
        gameSounds.playHit();
      }
      prevHitMarkerTimestamp.current = hitMarker.timestamp;
    }

    // === DAMAGE TAKEN - Low rumble ===
    if (player.health < prevHealth.current || player.shield < prevShield.current) {
      gameSounds.playDamage();
    }
    prevHealth.current = player.health;
    prevShield.current = player.shield;

    // === GRENADE THROW ===
    if (player.grenadeCount < prevGrenadeCount.current) {
      gameSounds.playGrenadeThrow();
    }
    prevGrenadeCount.current = player.grenadeCount;

    // === GRENADE EXPLOSIONS ===
    const explodedCount = grenades.filter((g) => g.hasExploded).length;
    if (explodedCount > prevGrenadeExplosions.current) {
      gameSounds.playExplosion();
    }
    prevGrenadeExplosions.current = explodedCount;

    // === LOOT PICKUP - Quick chime ===
    const pickedCount = loot.filter((l) => l.isPicked).length;
    if (pickedCount > prevLootPickedCount.current) {
      gameSounds.playPickup();
    }
    prevLootPickedCount.current = pickedCount;

    // === PARACHUTE - Wind rush ===
    if (player.isParachuting && !prevIsParachuting.current) {
      gameSounds.playParachute();
    }
    if (!player.isParachuting && prevIsParachuting.current) {
      gameSounds.stopParachute();
    }
    prevIsParachuting.current = player.isParachuting;

    // === VEHICLE ENGINE ===
    if (player.isInVehicle) {
      const vehicle = vehicles.find((v) => v.id === player.vehicleId);
      if (vehicle) {
        gameSounds.playVehicleEngine(vehicle.speed);
      }
    } else if (prevIsInVehicle.current) {
      gameSounds.stopVehicleEngine();
    }
    prevIsInVehicle.current = player.isInVehicle;

    // === ZONE WARNING - Ominous pulse ===
    if (zone.isShrinking && !prevIsZoneShrinking.current) {
      gameSounds.startZoneWarningLoop();
    }
    if (!zone.isShrinking && prevIsZoneShrinking.current) {
      gameSounds.stopZoneWarningLoop();
    }
    prevIsZoneShrinking.current = zone.isShrinking;

    // === SUPPLY DROP ===
    if (supplyDrops.length > prevSupplyDropCount.current) {
      gameSounds.playSupplyDrop();
    }
    prevSupplyDropCount.current = supplyDrops.length;

    // === FOOTSTEPS ===
    if (player.isGrounded && player.isAlive) {
      const dx = player.position.x - prevPosition.current.x;
      const dz = player.position.z - prevPosition.current.z;
      const moved = Math.sqrt(dx * dx + dz * dz);

      if (moved > 0.01) {
        const interval = player.isSprinting ? 250 : 400; // ms between steps
        footstepTimer.current += 16; // approximate frame time

        if (footstepTimer.current >= interval) {
          if (player.isSprinting) {
            gameSounds.playSprintFootstep();
          } else {
            gameSounds.playFootstep();
          }
          footstepTimer.current = 0;
        }
      } else {
        footstepTimer.current = 200; // Ready to play on next movement
      }
    }
    prevPosition.current = { x: player.position.x, z: player.position.z };
    prevIsSprinting.current = player.isSprinting;
  });
}
