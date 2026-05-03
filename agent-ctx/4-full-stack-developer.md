# Task 4 - Player Controller & Third-Person Camera

## Agent: full-stack-developer

## Task Summary
Create the player controller and third-person camera system for a 3D Battle Royale game using React Three Fiber.

## Files Created

### 1. `/home/z/my-project/src/components/game/PlayerController.tsx`
Core player movement and camera controller component with:
- **Third-person camera**: Follows player from behind/above with smooth lerp interpolation
- **WASD movement**: Relative to camera direction with diagonal normalization
- **Mouse look**: Pointer lock API with sensitivity config and pitch clamping (CAMERA_MIN_ANGLE to CAMERA_MAX_ANGLE)
- **Sprint**: Shift key toggles between PLAYER_SPEED and SPRINT_SPEED
- **Jump**: Space key with gravity (GRAVITY constant) and ground detection
- **Shoot**: Left click calls playerShoot(); auto-shoot for automatic weapons when held
- **Reload**: R key calls playerReload()
- **Weapon switch**: 1/2 keys call playerSwitchWeapon()
- **Loot pickup**: E key calls playerPickupLoot()
- **Collision detection**: AABB check against all buildings with push-back to nearest edge
- **Map boundaries**: Clamped to HALF_MAP
- **Pure logic**: Returns null (no visual rendering)

### 2. `/home/z/my-project/src/components/game/Crosshair.tsx`
Crosshair HUD overlay with:
- White cross with 4 directional lines and center dot
- Small gap between lines and center for precision
- Orange color + glow when reloading
- Dark shadow for visibility on bright backgrounds
- Hidden when not playing or player is dead
- Fixed positioning with pointer-events-none

## Key Design Decisions
- Used `useRef` for mutable camera state (yaw/pitch) to avoid React re-render overhead in the game loop
- Camera lerp factor: `1 - Math.pow(0.001, delta)` for frame-rate independent smooth interpolation
- Delta clamped to 0.05 max to prevent physics glitches on frame spikes
- Building collision uses expanded AABB (building size + PLAYER_RADIUS) with minimum overlap resolution

## Lint Status
Passes cleanly with no errors.

## Dependencies on Other Tasks
- Reads from store (Task 1): useGameStore, player state, camera state, buildings
- Reads constants (Task 1): PLAYER_SPEED, SPRINT_SPEED, GRAVITY, JUMP_FORCE, CAMERA_*, WEAPONS, etc.
- Will be used by game scene (future task) to provide player control
