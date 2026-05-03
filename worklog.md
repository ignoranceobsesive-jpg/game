---
Task ID: 1-10
Agent: Main Agent
Task: Build complete 3D Battle Royale game

Work Log:
- Created game constants, types, and utility functions in src/game/
- Created Zustand game store with full state management
- Created 3D world components (terrain, buildings, trees, loot, zone, bullets)
- Created player controller with third-person camera and pointer lock
- Created bot AI system with 5 behavior states
- Created weapons and bullet system with hitscan and projectile rendering
- Created HUD with health/shield bars, weapon info, kill feed, damage indicators, hit markers
- Created minimap with rotating view
- Created lobby screen with animated background and controls guide
- Created game over screen with win/lose states and stats
- Created main Game component with Canvas and UI overlays
- Generated lobby background image using AI
- Added loot pickup prompt to HUD
- Added win condition check (all bots dead = player wins)
- Fixed import styles (default vs named exports)
- Removed duplicate Minimap rendering

Stage Summary:
- Complete 3D Battle Royale game built with React Three Fiber
- Features: 3D terrain, buildings, trees, 29 AI bots, 5 weapon types, shrinking zone, loot system, full HUD
- All lint checks pass, dev server compiles successfully
