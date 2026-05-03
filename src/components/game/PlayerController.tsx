'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { getTerrainHeight, getTerrainSteepness } from '@/game/terrain';
import {
  PLAYER_SPEED,
  SPRINT_SPEED,
  PLAYER_RADIUS,
  JUMP_FORCE,
  GRAVITY,
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  CAMERA_SENSITIVITY,
  CAMERA_MIN_ANGLE,
  CAMERA_MAX_ANGLE,
  HALF_MAP,
  WEAPONS,
  VEHICLE_SPEED,
  VEHICLE_ACCELERATION,
  PARACHUTE_HEIGHT,
  PARACHUTE_SPEED,
  PARACHUTE_FREEFALL_SPEED,
} from '@/game/constants';

// Key tracking
const keys: Record<string, boolean> = {};

export default function PlayerController() {
  const { camera, gl } = useThree();
  const isPointerLocked = useRef(false);
  const mouseDown = useRef(false);
  const lastShootTime = useRef(0);
  const cameraTarget = useRef(new THREE.Vector3());
  const cameraPosition = useRef(new THREE.Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE));
  const footstepTimer = useRef(0);
  const vehicleEntryCooldown = useRef(0);

  // Store selectors
  const gameState = useGameStore((s) => s.gameState);
  const player = useGameStore((s) => s.player);
  const updatePlayer = useGameStore((s) => s.updatePlayer);
  const cameraYaw = useGameStore((s) => s.cameraYaw);
  const cameraPitch = useGameStore((s) => s.cameraPitch);
  const setCameraYaw = useGameStore((s) => s.setCameraYaw);
  const setCameraPitch = useGameStore((s) => s.setCameraPitch);
  const playerShoot = useGameStore((s) => s.playerShoot);
  const playerReload = useGameStore((s) => s.playerReload);
  const playerSwitchWeapon = useGameStore((s) => s.playerSwitchWeapon);
  const playerPickupLoot = useGameStore((s) => s.playerPickupLoot);
  const playerThrowGrenade = useGameStore((s) => s.playerThrowGrenade);
  const playerEnterVehicle = useGameStore((s) => s.playerEnterVehicle);
  const playerExitVehicle = useGameStore((s) => s.playerExitVehicle);
  const buildings = useGameStore((s) => s.buildings);
  const vehicles = useGameStore((s) => s.vehicles);
  const updateVehicle = useGameStore((s) => s.updateVehicle);

  // Mutable refs for smooth camera state
  const yawRef = useRef(cameraYaw);
  const pitchRef = useRef(cameraPitch);

  useEffect(() => { yawRef.current = cameraYaw; }, [cameraYaw]);
  useEffect(() => { pitchRef.current = cameraPitch; }, [cameraPitch]);

  // Pointer lock handling
  const requestPointerLock = useCallback(() => {
    const canvas = gl.domElement;
    if (!isPointerLocked.current) {
      canvas.requestPointerLock();
    }
  }, [gl]);

  const onPointerLockChange = useCallback(() => {
    isPointerLocked.current = document.pointerLockElement === gl.domElement;
  }, [gl]);

  const onMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isPointerLocked.current) return;
      const st = useGameStore.getState();
      if (st.gameState !== 'playing' && st.gameState !== 'dropping') return;

      const deltaX = e.movementX * CAMERA_SENSITIVITY;
      const deltaY = e.movementY * CAMERA_SENSITIVITY;

      yawRef.current -= deltaX;
      pitchRef.current = Math.max(
        CAMERA_MIN_ANGLE,
        Math.min(CAMERA_MAX_ANGLE, pitchRef.current + deltaY)
      );

      st.setCameraYaw(yawRef.current);
      st.setCameraPitch(pitchRef.current);
    },
    []
  );

  const onMouseDown = useCallback(
    (e: MouseEvent) => {
      if (e.button === 0) {
        mouseDown.current = true;
        const st = useGameStore.getState();
        if (!isPointerLocked.current && (st.gameState === 'playing' || st.gameState === 'dropping')) {
          requestPointerLock();
          return;
        }
        if (st.gameState === 'playing' && st.player.isAlive && !st.player.isInVehicle) {
          st.playerShoot();
          lastShootTime.current = Date.now();
        }
      }
      // Right click for ADS
      if (e.button === 2) {
        const st = useGameStore.getState();
        if (st.gameState === 'playing') {
          st.updatePlayer({ isAiming: true });
        }
      }
    },
    [requestPointerLock]
  );

  const onMouseUp = useCallback((e: MouseEvent) => {
    if (e.button === 0) mouseDown.current = false;
    if (e.button === 2) {
      useGameStore.getState().updatePlayer({ isAiming: false });
    }
  }, []);

  // Prevent context menu on right click
  const onContextMenu = useCallback((e: MouseEvent) => {
    e.preventDefault();
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      keys[e.code] = true;

      const currentState = useGameStore.getState();
      if (currentState.gameState !== 'playing' || !currentState.player.isAlive) return;

      const p = currentState.player;

      switch (e.code) {
        case 'KeyR':
          currentState.playerReload();
          break;
        case 'Digit1':
          currentState.playerSwitchWeapon(0);
          break;
        case 'Digit2':
          currentState.playerSwitchWeapon(1);
          break;
        case 'KeyE':
          // Check for nearby vehicle first
          if (!p.isInVehicle && vehicleEntryCooldown.current <= 0) {
            const nearbyVehicle = currentState.vehicles.find(v => {
              if (v.isOccupied) return false;
              const dx = p.position.x - v.position.x;
              const dz = p.position.z - v.position.z;
              return Math.sqrt(dx * dx + dz * dz) < 5;
            });
            if (nearbyVehicle) {
              currentState.playerEnterVehicle(nearbyVehicle.id);
              vehicleEntryCooldown.current = 1.0;
            } else {
              currentState.playerPickupLoot();
            }
          } else if (p.isInVehicle && vehicleEntryCooldown.current <= 0) {
            currentState.playerExitVehicle();
            vehicleEntryCooldown.current = 1.0;
          }
          break;
        case 'KeyG':
          currentState.playerThrowGrenade();
          break;
        case 'KeyF':
          if (p.isInVehicle && vehicleEntryCooldown.current <= 0) {
            currentState.playerExitVehicle();
            vehicleEntryCooldown.current = 1.0;
          } else if (!p.isInVehicle && vehicleEntryCooldown.current <= 0) {
            const nearbyVehicle = currentState.vehicles.find(v => {
              if (v.isOccupied) return false;
              const dx = p.position.x - v.position.x;
              const dz = p.position.z - v.position.z;
              return Math.sqrt(dx * dx + dz * dz) < 5;
            });
            if (nearbyVehicle) {
              currentState.playerEnterVehicle(nearbyVehicle.id);
              vehicleEntryCooldown.current = 1.0;
            }
          }
          break;
        case 'Space':
          if (p.isInVehicle && vehicleEntryCooldown.current <= 0) {
            currentState.playerExitVehicle();
            vehicleEntryCooldown.current = 1.0;
          }
          break;
      }
    },
    [vehicleEntryCooldown]
  );

  const onKeyUp = useCallback((e: KeyboardEvent) => {
    keys[e.code] = false;
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
    };
  }, [onMouseMove, onMouseDown, onMouseUp, onContextMenu, onKeyDown, onKeyUp, onPointerLockChange]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('click', requestPointerLock);
    return () => canvas.removeEventListener('click', requestPointerLock);
  }, [gl, requestPointerLock]);

  // Building collision check (AABB)
  const checkBuildingCollision = useCallback(
    (x: number, z: number): { collided: boolean; pushX: number; pushZ: number } => {
      let pushX = x;
      let pushZ = z;
      let collided = false;

      for (const building of buildings) {
        const halfW = building.width / 2 + PLAYER_RADIUS;
        const halfD = building.depth / 2 + PLAYER_RADIUS;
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
      return { collided, pushX, pushZ };
    },
    [buildings]
  );

  // Main game loop
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Cooldown timers
    if (vehicleEntryCooldown.current > 0) {
      vehicleEntryCooldown.current -= dt;
    }

    // === PARACHUTE / DROPPING PHASE ===
    if (gameState === 'dropping') {
      const state = useGameStore.getState();
      const p = state.player;

      if (p.isParachuting) {
        let newY = p.position.y;
        const fallSpeed = p.parachuteDeployed ? PARACHUTE_SPEED : PARACHUTE_FREEFALL_SPEED;
        newY -= fallSpeed * dt;

        // Allow WASD movement while parachuting
        const yaw = yawRef.current;
        let moveX = 0;
        let moveZ = 0;
        if (keys['KeyW']) { moveX -= Math.sin(yaw); moveZ -= Math.cos(yaw); }
        if (keys['KeyS']) { moveX += Math.sin(yaw); moveZ += Math.cos(yaw); }
        if (keys['KeyA']) { moveX -= Math.cos(yaw); moveZ += Math.sin(yaw); }
        if (keys['KeyD']) { moveX += Math.cos(yaw); moveZ -= Math.sin(yaw); }

        const moveSpeed = p.parachuteDeployed ? 8 : 3;
        const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
        if (moveLen > 0) {
          moveX = (moveX / moveLen) * moveSpeed;
          moveZ = (moveZ / moveLen) * moveSpeed;
        }

        const newX = p.position.x + moveX * dt;
        const newZ = p.position.z + moveZ * dt;

        // Auto-deploy parachute below certain height
        const terrainY = getTerrainHeight(newX, newZ);
        const shouldDeploy = newY - terrainY < 50 || keys['Space'];

        // Landing
        if (newY <= terrainY + 0.1) {
          updatePlayer({
            position: { x: newX, y: terrainY, z: newZ },
            isParachuting: false,
            parachuteDeployed: false,
            isGrounded: true,
          });
          useGameStore.getState().setGameState('playing');
        } else {
          updatePlayer({
            position: { x: newX, y: newY, z: newZ },
            parachuteDeployed: shouldDeploy || p.parachuteDeployed,
          });
        }

        // Camera during parachute - higher up, looking down
        const camDist = p.parachuteDeployed ? 12 : 8;
        const camH = p.parachuteDeployed ? 8 : 5;
        const pitchVal = pitchRef.current;
        const horizontalDistance = camDist * Math.cos(pitchVal);
        const verticalDistance = camDist * Math.sin(pitchVal) + camH;
        const camOffsetX = Math.sin(yawRef.current) * horizontalDistance;
        const camOffsetZ = Math.cos(yawRef.current) * horizontalDistance;

        const desiredCameraPos = new THREE.Vector3(
          (newX || p.position.x) + camOffsetX,
          (newY || p.position.y) + verticalDistance,
          (newZ || p.position.z) + camOffsetZ
        );
        const lookTarget = new THREE.Vector3(newX || p.position.x, (newY || p.position.y) + 1.5, newZ || p.position.z);

        const lerpFactor = 1 - Math.pow(0.001, dt);
        cameraPosition.current.lerp(desiredCameraPos, lerpFactor);
        cameraTarget.current.lerp(lookTarget, lerpFactor);
        camera.position.copy(cameraPosition.current);
        camera.lookAt(cameraTarget.current);
      }
      return;
    }

    if (gameState !== 'playing' || !player.isAlive) return;

    // === VEHICLE MODE ===
    if (player.isInVehicle && player.vehicleId) {
      const state = useGameStore.getState();
      const vehicle = state.vehicles.find(v => v.id === player.vehicleId);
      if (!vehicle) return;

      const yaw = yawRef.current;
      let accel = 0;
      let steer = 0;

      if (keys['KeyW']) accel = 1;
      if (keys['KeyS']) accel = -0.5; // Reverse is slower
      if (keys['KeyA']) steer = 1;
      if (keys['KeyD']) steer = -1;

      // Update vehicle speed
      const targetSpeed = accel * VEHICLE_SPEED;
      const newSpeed = vehicle.speed + (targetSpeed - vehicle.speed) * dt * VEHICLE_ACCELERATION / VEHICLE_SPEED;
      const finalSpeed = Math.abs(newSpeed) < 0.5 ? 0 : newSpeed;

      // Steer only when moving
      const steerRate = 2.0 * Math.min(1, Math.abs(finalSpeed) / 10);
      const newRotation = vehicle.rotation + steer * steerRate * dt * Math.sign(finalSpeed || 1);

      // Move vehicle
      const dirX = Math.sin(newRotation);
      const dirZ = Math.cos(newRotation);
      let newX = vehicle.position.x + dirX * finalSpeed * dt;
      let newZ = vehicle.position.z + dirZ * finalSpeed * dt;

      // Terrain steepness slows vehicle
      const steepness = getTerrainSteepness(newX, newZ);
      const steepnessFactor = Math.max(0.3, 1 - steepness * 0.3);

      // Building collision for vehicle
      const collision = checkBuildingCollision(newX, newZ);
      newX = collision.pushX;
      newZ = collision.pushZ;

      // Map boundaries
      newX = Math.max(-HALF_MAP + 2, Math.min(HALF_MAP - 2, newX));
      newZ = Math.max(-HALF_MAP + 2, Math.min(HALF_MAP - 2, newZ));

      const terrainY = getTerrainHeight(newX, newZ);

      // Update vehicle
      updateVehicle(vehicle.id, {
        position: { x: newX, y: terrainY, z: newZ },
        rotation: newRotation,
        speed: finalSpeed * steepnessFactor,
      });

      // Update player position to match vehicle
      updatePlayer({
        position: { x: newX, y: terrainY, z: newZ },
        rotation: newRotation,
        velocity: { x: dirX * finalSpeed, y: 0, z: dirZ * finalSpeed },
      });

      // Camera for vehicle - further back and higher
      const camDist = 10;
      const camH = 5;
      const pitchVal = pitchRef.current;
      const horizontalDistance = camDist * Math.cos(pitchVal);
      const verticalDistance = camDist * Math.sin(pitchVal) + camH;
      const camOffsetX = Math.sin(yawRef.current) * horizontalDistance;
      const camOffsetZ = Math.cos(yawRef.current) * horizontalDistance;

      const desiredCameraPos = new THREE.Vector3(
        newX + camOffsetX, terrainY + verticalDistance, newZ + camOffsetZ
      );
      const lookTarget = new THREE.Vector3(newX, terrainY + 2, newZ);

      const lerpFactor = 1 - Math.pow(0.001, dt);
      cameraPosition.current.lerp(desiredCameraPos, lerpFactor);
      cameraTarget.current.lerp(lookTarget, lerpFactor);
      camera.position.copy(cameraPosition.current);
      camera.lookAt(cameraTarget.current);
      return;
    }

    // === ON-FOOT MODE ===
    const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'];
    const speed = isSprinting ? SPRINT_SPEED : PLAYER_SPEED;

    const yaw = yawRef.current;
    let moveX = 0;
    let moveZ = 0;

    if (keys['KeyW']) { moveX -= Math.sin(yaw); moveZ -= Math.cos(yaw); }
    if (keys['KeyS']) { moveX += Math.sin(yaw); moveZ += Math.cos(yaw); }
    if (keys['KeyA']) { moveX -= Math.cos(yaw); moveZ += Math.sin(yaw); }
    if (keys['KeyD']) { moveX += Math.cos(yaw); moveZ -= Math.sin(yaw); }

    const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (moveLen > 0) {
      moveX = (moveX / moveLen) * speed;
      moveZ = (moveZ / moveLen) * speed;
    }

    let newX = player.position.x + moveX * dt;
    let newZ = player.position.z + moveZ * dt;

    // Building collision
    const collision = checkBuildingCollision(newX, newZ);
    newX = collision.pushX;
    newZ = collision.pushZ;

    // Map boundaries
    newX = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newX));
    newZ = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newZ));

    // Gravity & Jump
    let newY = player.position.y;
    let newVelY = player.velocity.y;
    let isGrounded = player.isGrounded;

    newVelY -= GRAVITY * dt;

    if (keys['Space'] && isGrounded) {
      newVelY = JUMP_FORCE;
      isGrounded = false;
    }

    newY += newVelY * dt;

    // Ground check
    const groundY = getTerrainHeight(newX, newZ);
    if (newY <= groundY) {
      newY = groundY;
      newVelY = 0;
      isGrounded = true;
    }

    const newRotation = yaw;

    updatePlayer({
      position: { x: newX, y: newY, z: newZ },
      velocity: { x: moveX, y: newVelY, z: moveZ },
      rotation: newRotation,
      isGrounded,
      isSprinting: isSprinting && moveLen > 0,
    });

    // Continuous shooting for automatic weapons
    if (mouseDown.current && isPointerLocked.current) {
      const weaponSlot = player.weapons[player.activeWeaponIndex];
      if (weaponSlot) {
        const weaponDef = WEAPONS[weaponSlot.type];
        if (weaponDef?.automatic) {
          const now = Date.now();
          const timeBetweenShots = 1000 / weaponDef.fireRate;
          if (now - lastShootTime.current >= timeBetweenShots) {
            playerShoot();
            lastShootTime.current = now;
          }
        }
      }
    }

    // Camera update
    const pitch = pitchRef.current;
    const horizontalDistance = CAMERA_DISTANCE * Math.cos(pitch);
    const verticalDistance = CAMERA_DISTANCE * Math.sin(pitch) + CAMERA_HEIGHT;

    const camOffsetX = Math.sin(yaw) * horizontalDistance;
    const camOffsetZ = Math.cos(yaw) * horizontalDistance;

    const desiredCameraPos = new THREE.Vector3(
      newX + camOffsetX,
      newY + verticalDistance,
      newZ + camOffsetZ
    );

    const lookTarget = new THREE.Vector3(newX, newY + 1.5, newZ);

    const lerpFactor = 1 - Math.pow(0.001, dt);
    cameraPosition.current.lerp(desiredCameraPos, lerpFactor);
    cameraTarget.current.lerp(lookTarget, lerpFactor);

    camera.position.copy(cameraPosition.current);
    camera.lookAt(cameraTarget.current);
  });

  return null;
}
