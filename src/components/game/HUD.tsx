'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useGameStore } from '@/game/store';
import { WEAPONS, RARITY_COLORS, KILL_FEED_DURATION } from '@/game/constants';
import Minimap from './Minimap';

// ============================================
// HEALTH & SHIELD BARS (Bottom Left)
// ============================================
function HealthShieldBars() {
  const player = useGameStore((s) => s.player);

  const healthPercent = Math.max(0, Math.min(100, player.health));
  const shieldPercent = Math.max(0, Math.min(100, player.shield));

  const healthColor =
    healthPercent > 60 ? '#22c55e' : healthPercent > 30 ? '#eab308' : '#ef4444';

  return (
    <div className="flex flex-col gap-1.5" style={{ width: 220 }}>
      {/* Health bar */}
      <div className="flex items-center gap-2">
        <svg width="16" height="16" viewBox="0 0 24 24" fill={healthColor} stroke="none">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <div
          className="relative h-5 flex-1 rounded-sm overflow-hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.15)' }}
        >
          <div
            className="absolute inset-y-0 left-0 transition-all duration-300 rounded-sm"
            style={{
              width: `${healthPercent}%`,
              backgroundColor: healthColor,
              boxShadow: `0 0 8px ${healthColor}40`,
            }}
          />
          <span
            className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white"
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}
          >
            {Math.ceil(player.health)}
          </span>
        </div>
      </div>

      {/* Shield bar */}
      <div className="flex items-center gap-2">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#3b82f6" stroke="none">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <div
          className="relative h-4 flex-1 rounded-sm overflow-hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.15)' }}
        >
          <div
            className="absolute inset-y-0 left-0 transition-all duration-300 rounded-sm"
            style={{
              width: `${shieldPercent}%`,
              backgroundColor: '#3b82f6',
              boxShadow: '0 0 8px rgba(59,130,246,0.4)',
            }}
          />
          <span
            className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white"
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}
          >
            {Math.ceil(player.shield)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// WEAPON INFO BAR (Bottom Center)
// ============================================
function WeaponInfoBar() {
  const player = useGameStore((s) => s.player);
  const weaponSlot = player.weapons[player.activeWeaponIndex];

  if (!weaponSlot) {
    return (
      <div
        className="px-6 py-3 rounded-lg"
        style={{
          backgroundColor: 'rgba(0,0,0,0.6)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <span className="text-sm text-gray-400">No Weapon</span>
      </div>
    );
  }

  const weaponDef = WEAPONS[weaponSlot.type];
  if (!weaponDef) return null;

  const rarityColor = RARITY_COLORS[weaponDef.rarity] || '#9ca3af';
  const currentAmmo = player.currentAmmo[player.activeWeaponIndex];
  const isReloading = player.isReloading;

  return (
    <div
      className="flex items-center gap-4 px-5 py-3 rounded-lg"
      style={{
        backgroundColor: 'rgba(0,0,0,0.65)',
        border: `1px solid ${rarityColor}40`,
        boxShadow: `0 0 12px ${rarityColor}15`,
      }}
    >
      {/* Weapon slots indicator */}
      <div className="flex gap-1">
        {player.weapons.map((slot, i) => (
          <div
            key={i}
            className="flex items-center justify-center w-7 h-7 rounded text-xs font-bold"
            style={{
              backgroundColor:
                i === player.activeWeaponIndex
                  ? 'rgba(255,255,255,0.15)'
                  : 'rgba(255,255,255,0.05)',
              border: `1px solid ${
                i === player.activeWeaponIndex
                  ? slot
                    ? RARITY_COLORS[WEAPONS[slot.type]?.rarity || 'common']
                    : 'rgba(255,255,255,0.3)'
                  : 'rgba(255,255,255,0.1)'
              }`,
              color: i === player.activeWeaponIndex ? '#fff' : 'rgba(255,255,255,0.4)',
            }}
          >
            {i + 1}
          </div>
        ))}
      </div>

      {/* Separator */}
      <div className="w-px h-8" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }} />

      {/* Weapon name */}
      <div className="flex flex-col">
        <span
          className="text-sm font-bold"
          style={{ color: rarityColor, textShadow: `0 0 8px ${rarityColor}40` }}
        >
          {weaponDef.name}
        </span>
        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          {weaponDef.rarity.toUpperCase()}
        </span>
      </div>

      {/* Separator */}
      <div className="w-px h-8" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }} />

      {/* Ammo */}
      <div className="flex items-baseline gap-1">
        <span
          className="text-2xl font-bold"
          style={{
            color: isReloading ? '#f59e0b' : currentAmmo <= 5 ? '#ef4444' : '#ffffff',
            textShadow: isReloading
              ? '0 0 10px rgba(245,158,11,0.5)'
              : currentAmmo <= 5
                ? '0 0 10px rgba(239,68,68,0.5)'
                : 'none',
          }}
        >
          {isReloading ? '⟳' : currentAmmo}
        </span>
        <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
          / {weaponDef.magSize}
        </span>
      </div>

      {/* Reload indicator */}
      {isReloading && (
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-xs font-bold" style={{ color: '#f59e0b' }}>
            RELOADING
          </span>
          <div
            className="h-1 w-16 rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                backgroundColor: '#f59e0b',
                animation: 'reload-progress 2s linear',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// KILL FEED (Top Right)
// ============================================
function KillFeed() {
  const killFeed = useGameStore((s) => s.killFeed);
  // Use a tick counter to force re-renders for fading
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const now = Date.now();
  const visibleEntries = killFeed
    .map((entry) => {
      const age = now - entry.timestamp;
      const opacity = Math.max(0, 1 - age / KILL_FEED_DURATION);
      return { ...entry, opacity };
    })
    .filter((entry) => entry.opacity > 0);

  if (visibleEntries.length === 0) return null;

  return (
    <div className="flex flex-col gap-1 items-end">
      {visibleEntries.map((entry) => (
        <div
          key={entry.id}
          className="flex items-center gap-2 px-3 py-1.5 rounded text-xs"
          style={{
            backgroundColor: `rgba(0,0,0,${0.6 * entry.opacity})`,
            opacity: entry.opacity,
            transition: 'opacity 0.1s linear',
          }}
        >
          <span
            className="font-bold"
            style={{
              color: entry.killer === 'You' ? '#f59e0b' : '#e2e8f0',
              textShadow: entry.killer === 'You' ? '0 0 6px rgba(245,158,11,0.4)' : 'none',
            }}
          >
            {entry.killer}
          </span>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>
            [{entry.weapon}]
          </span>
          <span
            className="font-bold"
            style={{
              color: entry.victim === 'You' ? '#ef4444' : '#e2e8f0',
              textShadow: entry.victim === 'You' ? '0 0 6px rgba(239,68,68,0.4)' : 'none',
            }}
          >
            {entry.victim}
          </span>
        </div>
      ))}
    </div>
  );
}

// ============================================
// ALIVE COUNT (Top Center)
// ============================================
function AliveCount() {
  const aliveCount = useGameStore((s) => s.aliveCount);

  return (
    <div
      className="flex items-center gap-2 px-4 py-2 rounded-lg"
      style={{
        backgroundColor: 'rgba(0,0,0,0.55)',
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
      <span className="text-sm font-bold text-white" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
        {aliveCount} ALIVE
      </span>
    </div>
  );
}

// ============================================
// KILL COUNT (Top Left)
// ============================================
function KillCount() {
  const kills = useGameStore((s) => s.player.kills);

  return (
    <div
      className="flex items-center gap-2 px-4 py-2 rounded-lg"
      style={{
        backgroundColor: 'rgba(0,0,0,0.55)',
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </svg>
      <span className="text-sm font-bold text-white" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
        Kills: {kills}
      </span>
    </div>
  );
}

// ============================================
// DAMAGE INDICATORS (Center Screen)
// ============================================
function DamageIndicators() {
  const damageIndicators = useGameStore((s) => s.damageIndicators);
  const cameraYaw = useGameStore((s) => s.cameraYaw);
  // Use a tick counter to drive fade animations
  const [tick, setTick] = useState(0);

  const DAMAGE_INDICATOR_DURATION = 1500;

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const now = Date.now();
  const visible = damageIndicators.filter(
    (ind) => now - ind.timestamp < DAMAGE_INDICATOR_DURATION
  );

  if (visible.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {visible.map((indicator) => {
        const age = now - indicator.timestamp;
        const opacity = Math.max(0, 1 - age / DAMAGE_INDICATOR_DURATION);
        const screenAngle = indicator.direction - cameraYaw;

        return (
          <div
            key={indicator.id}
            className="absolute"
            style={{
              transform: `rotate(${screenAngle}rad)`,
              opacity,
              transition: 'opacity 0.05s linear',
            }}
          >
            <svg
              width="200"
              height="200"
              viewBox="0 0 200 200"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              <path
                d="M 70 10 A 60 60 0 0 1 130 10"
                fill="none"
                stroke="#ef4444"
                strokeWidth="8"
                strokeLinecap="round"
                opacity={0.8}
                style={{ filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.6))' }}
              />
              <path
                d="M 80 20 A 50 50 0 0 1 120 20"
                fill="none"
                stroke="#ef4444"
                strokeWidth="4"
                strokeLinecap="round"
                opacity={0.5}
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

// ============================================
// HIT MARKER (Center Screen)
// ============================================
function HitMarker() {
  const hitMarker = useGameStore((s) => s.hitMarker);
  const [displayMarker, setDisplayMarker] = useState<{
    isKill: boolean;
    endTime: number;
  } | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const HIT_MARKER_DURATION = 300;

  // When hitMarker changes, schedule the display
  const handleNewHitMarker = useCallback((hm: NonNullable<typeof hitMarker>) => {
    const age = Date.now() - hm.timestamp;
    if (age >= HIT_MARKER_DURATION) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    setDisplayMarker({ isKill: hm.isKill, endTime: hm.timestamp + HIT_MARKER_DURATION });

    timeoutRef.current = setTimeout(() => {
      setDisplayMarker(null);
    }, HIT_MARKER_DURATION - age);
  }, []);

  useEffect(() => {
    if (hitMarker) {
      handleNewHitMarker(hitMarker);
    }
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [hitMarker, handleNewHitMarker]);

  if (!displayMarker || Date.now() >= displayMarker.endTime) return null;

  const color = displayMarker.isKill ? '#ef4444' : '#ffffff';
  const size = displayMarker.isKill ? 14 : 10;
  const gap = displayMarker.isKill ? 4 : 6;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      <div
        style={{
          width: size * 2 + gap * 2,
          height: size * 2 + gap * 2,
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: 2,
            backgroundColor: color,
            transform: 'rotate(45deg)',
            transformOrigin: 'top left',
            boxShadow: `0 0 4px ${color}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: size,
            height: 2,
            backgroundColor: color,
            transform: 'rotate(-45deg)',
            transformOrigin: 'top right',
            boxShadow: `0 0 4px ${color}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: size,
            height: 2,
            backgroundColor: color,
            transform: 'rotate(-45deg)',
            transformOrigin: 'bottom left',
            boxShadow: `0 0 4px ${color}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: size,
            height: 2,
            backgroundColor: color,
            transform: 'rotate(45deg)',
            transformOrigin: 'bottom right',
            boxShadow: `0 0 4px ${color}`,
          }}
        />
      </div>
    </div>
  );
}

// ============================================
// ZONE WARNING
// ============================================
function ZoneWarning() {
  const player = useGameStore((s) => s.player);
  const zone = useGameStore((s) => s.zone);

  // Compute directly from store data - no useState needed
  if (!player.isAlive) return null;

  const dx = player.position.x - zone.center.x;
  const dz = player.position.z - zone.center.z;
  const distFromCenter = Math.sqrt(dx * dx + dz * dz);
  const outsideZone = distFromCenter > zone.currentRadius;
  const nearEdge = distFromCenter > zone.currentRadius * 0.85;
  const showWarning = outsideZone || (nearEdge && zone.isShrinking);

  if (!showWarning) return null;

  return (
    <div
      className="flex items-center gap-2 px-4 py-2 rounded-lg"
      style={{
        backgroundColor: outsideZone ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.2)',
        border: `1px solid ${outsideZone ? 'rgba(239,68,68,0.5)' : 'rgba(245,158,11,0.3)'}`,
        animation: outsideZone ? 'zone-pulse 1s infinite' : 'none',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={outsideZone ? '#ef4444' : '#f59e0b'} strokeWidth="2">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      <span
        className="text-xs font-bold"
        style={{ color: outsideZone ? '#ef4444' : '#f59e0b' }}
      >
        {outsideZone ? 'OUTSIDE ZONE - TAKING DAMAGE!' : 'ZONE SHRINKING - MOVE IN!'}
      </span>
    </div>
  );
}

// ============================================
// LOOT PICKUP PROMPT (Bottom Center)
// ============================================
function LootPickupPrompt() {
  const player = useGameStore((s) => s.player);
  const loot = useGameStore((s) => s.loot);

  // Find nearest unpicked loot within pickup range
  const nearestLoot = useMemo(() => {
    if (!player.isAlive) return null;
    const pickupRange = 3;
    let closest: typeof loot[0] | null = null;
    let closestDist = Infinity;

    for (const item of loot) {
      if (item.isPicked) continue;
      const dx = player.position.x - item.position.x;
      const dz = player.position.z - item.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < pickupRange && dist < closestDist) {
        closest = item;
        closestDist = dist;
      }
    }
    return closest;
  }, [player.position.x, player.position.z, player.isAlive, loot]);

  if (!nearestLoot) return null;

  const label = nearestLoot.type === 'weapon'
    ? WEAPONS[nearestLoot.subType]?.name || nearestLoot.subType
    : nearestLoot.type === 'health'
      ? nearestLoot.subType === 'medkit' ? 'Med Kit' : 'Bandage'
      : nearestLoot.type === 'shield'
        ? nearestLoot.subType === 'shield50' ? 'Shield (+50)' : 'Shield (+25)'
        : 'Ammo';

  const rarityColor = RARITY_COLORS[nearestLoot.rarity] || '#9ca3af';

  return (
    <div
      className="flex items-center gap-3 px-4 py-2 rounded-lg"
      style={{
        backgroundColor: 'rgba(0,0,0,0.6)',
        border: `1px solid ${rarityColor}40`,
      }}
    >
      <span
        className="text-xs font-bold px-2 py-0.5 rounded"
        style={{
          backgroundColor: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff',
        }}
      >
        E
      </span>
      <span className="text-sm" style={{ color: rarityColor }}>
        {label}
      </span>
    </div>
  );
}

// ============================================
// MAIN HUD COMPONENT
// ============================================
export default function HUD() {
  const gameState = useGameStore((s) => s.gameState);
  const player = useGameStore((s) => s.player);

  if (gameState !== 'playing') return null;
  if (!player.isAlive) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-40">
      <style>{`
        @keyframes zone-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes reload-progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      {/* Top Left - Kill Count */}
      <div className="absolute top-4 left-4">
        <KillCount />
      </div>

      {/* Top Center - Alive Count & Zone Warning */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <AliveCount />
        <ZoneWarning />
      </div>

      {/* Top Right - Minimap & Kill Feed */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-3">
        <Minimap />
        <KillFeed />
      </div>

      {/* Bottom Left - Health & Shield */}
      <div className="absolute bottom-6 left-6">
        <HealthShieldBars />
      </div>

      {/* Bottom Center - Weapon Info */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <LootPickupPrompt />
        <WeaponInfoBar />
      </div>

      {/* Damage Indicators */}
      <DamageIndicators />

      {/* Hit Marker */}
      <HitMarker />
    </div>
  );
}
