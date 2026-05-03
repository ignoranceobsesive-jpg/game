# Task 5 - Bot AI System

## Agent: full-stack-developer

## Task: Create bot AI system for 3D Battle Royale game

## Work Summary

Created `/home/z/my-project/src/components/game/BotAI.tsx` - a comprehensive AI system for all 29 bots with 5 behavior states.

## Key Decisions

1. **processBot moved outside component**: React hooks linter doesn't allow calling functions declared below the call site inside hooks. Moved `processBot` to module scope, passing refs as parameters.

2. **Hitscan shooting**: Instead of projectile-based combat, bots use hitscan (instant hit check). Damage is applied immediately based on accuracy roll. Visual bullets are created separately for feedback only (with `damage: 0`).

3. **Performance rotation**: Only 6 bots processed per frame (`BOTS_PER_FRAME`), cycling through all bots over multiple frames. This keeps frame rate stable with 29 bots.

4. **Line of sight**: Ray-marching approach checking every 3 units along the line between bot and target against building AABBs.

5. **Bot-vs-bot combat**: Bots can detect and fight each other (not just the player), creating realistic battle royale dynamics.

6. **Zone override**: Being outside the zone overrides all other states except shooting (so a bot can still shoot while running toward zone center).

## Files Created/Modified

- Created: `src/components/game/BotAI.tsx`
- Modified: `worklog.md` (appended task 5 log)

## Lint Status

Passes cleanly with no errors.
