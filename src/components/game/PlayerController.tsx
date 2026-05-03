'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/game/store';
import { getTerrainHeight } from '@/game/terrain';
import {
  PLAYER_SPEED,
  SPRINT_SPEED,
  PLAYER_HEIGHT,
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
  const buildings = useGameStore((s) => s.buildings);

  // Mutable refs for smooth camera state (avoid re-renders from store)
  const yawRef = useRef(cameraYaw);
  const pitchRef = useRef(cameraPitch);

  // Keep refs in sync with store
  useEffect(() => {
    yawRef.current = cameraYaw;
  }, [cameraYaw]);

  useEffect(() => {
    pitchRef.current = cameraPitch;
  }, [cameraPitch]);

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

  // Mouse move handler for camera rotation
  const onMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isPointerLocked.current) return;
      if (gameState !== 'playing') return;

      const deltaX = e.movementX * CAMERA_SENSITIVITY;
      const deltaY = e.movementY * CAMERA_SENSITIVITY;

      yawRef.current -= deltaX;
      pitchRef.current = Math.max(
        CAMERA_MIN_ANGLE,
        Math.min(CAMERA_MAX_ANGLE, pitchRef.current + deltaY)
      );

      // Update store (batched by React)
      setCameraYaw(yawRef.current);
      setCameraPitch(pitchRef.current);
    },
    [gameState, setCameraYaw, setCameraPitch]
  );

  // Mouse down/up for shooting
  const onMouseDown = useCallback(
    (e: MouseEvent) => {
      if (e.button === 0) {
        mouseDown.current = true;
        // Request pointer lock on click if not locked
        if (!isPointerLocked.current && gameState === 'playing') {
          requestPointerLock();
          return;
        }
        if (gameState === 'playing' && player.isAlive) {
          playerShoot();
          lastShootTime.current = Date.now();
        }
      }
    },
    [gameState, player.isAlive, playerShoot, requestPointerLock]
  );

  const onMouseUp = useCallback((e: MouseEvent) => {
    if (e.button === 0) {
      mouseDown.current = false;
    }
  }, []);

  // Keyboard handlers
  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      keys[e.code] = true;

      if (gameState !== 'playing' || !player.isAlive) return;

      switch (e.code) {
        case 'KeyR':
          playerReload();
          break;
        case 'Digit1':
          playerSwitchWeapon(0);
          break;
        case 'Digit2':
          playerSwitchWeapon(1);
          break;
        case 'KeyE':
          playerPickupLoot();
          break;
      }
    },
    [gameState, player.isAlive, playerReload, playerSwitchWeapon, playerPickupLoot]
  );

  const onKeyUp = useCallback((e: KeyboardEvent) => {
    keys[e.code] = false;
  }, []);

  // Setup event listeners
  useEffect(() => {
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
    };
  }, [onMouseMove, onMouseDown, onMouseUp, onKeyDown, onKeyUp, onPointerLockChange]);

  // Click on canvas to start pointer lock
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('click', requestPointerLock);
    return () => {
      canvas.removeEventListener('click', requestPointerLock);
    };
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

        // Check if point is inside expanded AABB
        if (pushX > bx - halfW && pushX < bx + halfW && pushZ > bz - halfD && pushZ < bz + halfD) {
          collided = true;

          // Find nearest edge and push out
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

      return { collided, pushX, pushZ };
    },
    [buildings]
  );

  // Main game loop
  useFrame((_, delta) => {
    if (gameState !== 'playing' || !player.isAlive) return;

    // Clamp delta to avoid huge jumps
    const dt = Math.min(delta, 0.05);

    // === MOVEMENT ===
    const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'];
    const speed = isSprinting ? SPRINT_SPEED : PLAYER_SPEED;

    // Calculate movement direction based on camera yaw
    const yaw = yawRef.current;
    let moveX = 0;
    let moveZ = 0;

    // Forward/backward relative to camera
    if (keys['KeyW']) {
      moveX -= Math.sin(yaw);
      moveZ -= Math.cos(yaw);
    }
    if (keys['KeyS']) {
      moveX += Math.sin(yaw);
      moveZ += Math.cos(yaw);
    }
    // Left/right relative to camera
    if (keys['KeyA']) {
      moveX -= Math.cos(yaw);
      moveZ += Math.sin(yaw);
    }
    if (keys['KeyD']) {
      moveX += Math.cos(yaw);
      moveZ -= Math.sin(yaw);
    }

    // Normalize diagonal movement
    const moveLen = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (moveLen > 0) {
      moveX = (moveX / moveLen) * speed;
      moveZ = (moveZ / moveLen) * speed;
    }

    // Calculate new position
    let newX = player.position.x + moveX * dt;
    let newZ = player.position.z + moveZ * dt;

    // === BUILDING COLLISION ===
    const collision = checkBuildingCollision(newX, newZ);
    newX = collision.pushX;
    newZ = collision.pushZ;

    // === MAP BOUNDARIES ===
    newX = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newX));
    newZ = Math.max(-HALF_MAP + 1, Math.min(HALF_MAP - 1, newZ));

    // === GRAVITY & JUMP ===
    let newY = player.position.y;
    let newVelY = player.velocity.y;
    let isGrounded = player.isGrounded;

    // Apply gravity
    newVelY -= GRAVITY * dt;

    // Jump
    if (keys['Space'] && isGrounded) {
      newVelY = JUMP_FORCE;
      isGrounded = false;
    }

    newY += newVelY * dt;

    // Ground check - use terrain heightmap
    const groundY = getTerrainHeight(newX, newZ);
    if (newY <= groundY) {
      newY = groundY;
      newVelY = 0;
      isGrounded = true;
    }

    // === PLAYER ROTATION ===
    // Player faces the direction the camera is looking (yaw)
    const newRotation = yaw;

    // === UPDATE PLAYER STATE ===
    updatePlayer({
      position: { x: newX, y: newY, z: newZ },
      velocity: { x: moveX, y: newVelY, z: moveZ },
      rotation: newRotation,
      isGrounded,
      isSprinting: isSprinting && moveLen > 0,
    });

    // === CONTINUOUS SHOOTING FOR AUTOMATIC WEAPONS ===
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

    // === CAMERA UPDATE ===
    // Calculate desired camera position: behind and above the player
    const pitch = pitchRef.current;

    // Camera offset based on yaw and pitch
    const horizontalDistance = CAMERA_DISTANCE * Math.cos(pitch);
    const verticalDistance = CAMERA_DISTANCE * Math.sin(pitch) + CAMERA_HEIGHT;

    const camOffsetX = Math.sin(yaw) * horizontalDistance;
    const camOffsetZ = Math.cos(yaw) * horizontalDistance;

    const desiredCameraPos = new THREE.Vector3(
      newX + camOffsetX,
      newY + verticalDistance,
      newZ + camOffsetZ
    );

    // Look-at target: player head position
    const lookTarget = new THREE.Vector3(newX, newY + 1.5, newZ);

    // Smooth interpolation for camera
    const lerpFactor = 1 - Math.pow(0.001, dt); // Smooth but responsive
    cameraPosition.current.lerp(desiredCameraPos, lerpFactor);
    cameraTarget.current.lerp(lookTarget, lerpFactor);

    camera.position.copy(cameraPosition.current);
    camera.lookAt(cameraTarget.current);
  });

  // This component renders nothing visually
  return null;
}
