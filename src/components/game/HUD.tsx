'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useGameStore } from '@/game/store';
import { WEAPONS, RARITY_COLORS, KILL_FEED_DURATION } from '@/game/constants';
import Minimap from './Minimap';

// ============================================
// WEAPON ICON SHAPES (SVG per weapon type)
// ============================================
function WeaponIcon({ type, size = 20 }: { type: string; size?: number }) {
  const s = size;
  switch (type) {
    case 'pistol':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="7" y="4" width="10" height="6" rx="1" />
          <rect x="10" y="10" width="4" height="7" rx="0.5" />
          <rect x="9" y="17" width="6" height="2" rx="0.5" />
        </svg>
      );
    case 'ar':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="8" width="20" height="5" rx="1" />
          <rect x="8" y="13" width="4" height="6" rx="0.5" />
          <rect x="17" y="13" width="3" height="4" rx="0.5" />
          <line x1="5" y1="8" x2="5" y2="5" />
          <line x1="19" y1="8" x2="19" y2="5" />
        </svg>
      );
    case 'shotgun':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="9" width="20" height="4" rx="1" />
          <rect x="2" y="8" width="5" height="6" rx="0.5" />
          <rect x="9" y="13" width="3" height="5" rx="0.5" />
          <rect x="17" y="13" width="3" height="3" rx="0.5" />
        </svg>
      );
    case 'sniper':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="1" y="9" width="22" height="3" rx="0.5" />
          <circle cx="8" cy="7" r="2.5" />
          <circle cx="8" cy="7" r="1" fill="currentColor" />
          <rect x="7" y="12" width="3" height="6" rx="0.5" />
          <rect x="16" y="12" width="3" height="4" rx="0.5" />
        </svg>
      );
    case 'smg':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="4" y="8" width="16" height="4" rx="1" />
          <rect x="8" y="12" width="3" height="5" rx="0.5" />
          <rect x="16" y="6" width="2" height="4" rx="0.5" />
          <rect x="18" y="12" width="2" height="3" rx="0.5" />
        </svg>
      );
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="6" y="6" width="12" height="12" rx="1" />
        </svg>
      );
  }
}

// ============================================
// WEAPON ICON FOR KILL FEED (emoji style)
// ============================================
function KillFeedWeaponIcon({ weapon }: { weapon: string }) {
  const weaponEmojis: Record<string, string> = {
    'Pistol': '🔫',
    'SMG': '⚡',
    'Assault Rifle': '🎯',
    'Shotgun': '💥',
    'Sniper Rifle': '🔭',
  };
  return <span className="text-xs">{weaponEmojis[weapon] || '⚔️'}</span>;
}

// ============================================
// HEALTH & SHIELD BARS (PUBG style - Vertical)
// ============================================
function HealthShieldBars() {
  const player = useGameStore((s) => s.player);
  const [lowHealthPulse, setLowHealthPulse] = useState(false);

  const healthPercent = Math.max(0, Math.min(100, player.health));
  const shieldPercent = Math.max(0, Math.min(100, player.shield));

  // Pulse when health is low
  useEffect(() => {
    if (healthPercent <= 30) {
      const interval = setInterval(() => {
        setLowHealthPulse((p) => !p);
      }, 500);
      return () => clearInterval(interval);
    } else {
      // Use a micro-delay to avoid synchronous setState in effect
      const raf = requestAnimationFrame(() => setLowHealthPulse(false));
      return () => cancelAnimationFrame(raf);
    }
  }, [healthPercent]);

  const healthColor =
    healthPercent > 60 ? '#22c55e' : healthPercent > 30 ? '#eab308' : '#ef4444';

  return (
    <div
      className="flex items-end gap-2 px-3 py-3 rounded-lg"
      style={{
        backgroundColor: 'rgba(0,0,0,0.7)',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(4px)',
      }}
    >
      {/* Health - Vertical bar */}
      <div className="flex flex-col items-center gap-1">
        {/* Heart icon */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="none" opacity={0.9}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        {/* Vertical bar */}
        <div
          className="relative rounded-sm overflow-hidden"
          style={{
            width: 18,
            height: 100,
            backgroundColor: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div
            className="absolute bottom-0 left-0 right-0 transition-all duration-300 rounded-sm"
            style={{
              height: `${healthPercent}%`,
              backgroundColor: healthColor,
              boxShadow: `0 0 8px ${healthColor}60, inset 0 1px 0 rgba(255,255,255,0.2)`,
              animation: healthPercent <= 30 && lowHealthPulse ? 'health-pulse 0.5s ease-in-out' : 'none',
            }}
          />
          {/* Numeric value */}
          <span
            className="absolute inset-0 flex items-center justify-center text-[10px] font-black"
            style={{
              color: '#fff',
              textShadow: '0 1px 3px rgba(0,0,0,0.9)',
              writingMode: 'vertical-lr',
            }}
          >
            {Math.ceil(player.health)}
          </span>
        </div>
      </div>

      {/* Shield - Vertical bar */}
      <div className="flex flex-col items-center gap-1">
        {/* Shield icon */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="none" opacity={0.9}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        {/* Vertical bar */}
        <div
          className="relative rounded-sm overflow-hidden"
          style={{
            width: 18,
            height: 100,
            backgroundColor: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(59,130,246,0.2)',
          }}
        >
          <div
            className="absolute bottom-0 left-0 right-0 transition-all duration-300 rounded-sm"
            style={{
              height: `${shieldPercent}%`,
              backgroundColor: '#3b82f6',
              boxShadow: '0 0 8px rgba(59,130,246,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
          />
          {/* Numeric value */}
          <span
            className="absolute inset-0 flex items-center justify-center text-[10px] font-black"
            style={{
              color: '#fff',
              textShadow: '0 1px 3px rgba(0,0,0,0.9)',
              writingMode: 'vertical-lr',
            }}
          >
            {Math.ceil(player.shield)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// WEAPON SLOTS (PUBG style - Two box slots)
// ============================================
function WeaponSlots() {
  const player = useGameStore((s) => s.player);
  const [reloadProgress, setReloadProgress] = useState(0);
  const reloadStartRef = useRef<number>(0);
  const reloadDurationRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  // Animate reload progress
  useEffect(() => {
    if (player.isReloading) {
      const weaponSlot = player.weapons[player.activeWeaponIndex];
      if (weaponSlot) {
        const weaponDef = WEAPONS[weaponSlot.type];
        reloadDurationRef.current = weaponDef?.reloadTime ? weaponDef.reloadTime * 1000 : 2000;
        reloadStartRef.current = Date.now();

        const animate = () => {
          const elapsed = Date.now() - reloadStartRef.current;
          const progress = Math.min(1, elapsed / reloadDurationRef.current);
          setReloadProgress(progress);
          if (progress < 1) {
            rafRef.current = requestAnimationFrame(animate);
          }
        };
        rafRef.current = requestAnimationFrame(animate);
      }
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // Reset progress asynchronously
      const raf = requestAnimationFrame(() => setReloadProgress(0));
      return () => cancelAnimationFrame(raf);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [player.isReloading, player.activeWeaponIndex, player.weapons]);

  return (
    <div className="flex gap-1">
      {player.weapons.map((slot, i) => {
        const isActive = i === player.activeWeaponIndex;
        const weaponDef = slot ? WEAPONS[slot.type] : null;
        const rarityColor = weaponDef ? RARITY_COLORS[weaponDef.rarity] || '#9ca3af' : 'rgba(255,255,255,0.2)';
        const currentAmmo = player.currentAmmo[i];

        return (
          <div
            key={i}
            className="relative flex flex-col items-center"
            style={{
              width: 120,
              height: 56,
              backgroundColor: isActive ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.5)',
              border: isActive
                ? `2px solid ${rarityColor}`
                : '1px solid rgba(255,255,255,0.1)',
              borderRadius: 4,
              backdropFilter: 'blur(4px)',
              boxShadow: isActive
                ? `0 0 12px ${rarityColor}30, inset 0 0 20px rgba(0,0,0,0.3)`
                : 'none',
              transition: 'all 0.15s ease',
              overflow: 'hidden',
            }}
          >
            {/* Slot number label */}
            <div
              className="absolute top-0.5 left-1.5 text-[9px] font-bold"
              style={{
                color: isActive ? rarityColor : 'rgba(255,255,255,0.3)',
              }}
            >
              {i + 1}
            </div>

            {slot && weaponDef ? (
              <>
                {/* Weapon content */}
                <div className="flex items-center gap-1.5 mt-1.5 px-1.5 w-full">
                  {/* Weapon icon */}
                  <div style={{ color: rarityColor, opacity: isActive ? 1 : 0.4 }}>
                    <WeaponIcon type={slot.type} size={22} />
                  </div>
                  {/* Weapon name + ammo */}
                  <div className="flex flex-col min-w-0 flex-1">
                    <span
                      className="text-[10px] font-bold truncate"
                      style={{
                        color: isActive ? '#fff' : 'rgba(255,255,255,0.4)',
                        textShadow: isActive ? `0 0 6px ${rarityColor}40` : 'none',
                      }}
                    >
                      {weaponDef.name}
                    </span>
                    <div className="flex items-baseline gap-0.5">
                      <span
                        className="text-sm font-black tabular-nums"
                        style={{
                          color: player.isReloading && isActive
                            ? '#f59e0b'
                            : currentAmmo <= 5
                              ? '#ef4444'
                              : isActive ? '#fff' : 'rgba(255,255,255,0.4)',
                        }}
                      >
                        {player.isReloading && isActive ? '⟳' : currentAmmo}
                      </span>
                      <span
                        className="text-[9px]"
                        style={{ color: 'rgba(255,255,255,0.3)' }}
                      >
                        /{weaponDef.magSize}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Reload progress bar */}
                {player.isReloading && isActive && (
                  <div
                    className="absolute bottom-0 left-0 right-0"
                    style={{ height: 3, backgroundColor: 'rgba(255,255,255,0.1)' }}
                  >
                    <div
                      className="h-full transition-none"
                      style={{
                        width: `${reloadProgress * 100}%`,
                        backgroundColor: '#f59e0b',
                        boxShadow: '0 0 6px rgba(245,158,11,0.5)',
                      }}
                    />
                  </div>
                )}
              </>
            ) : (
              /* Empty slot */
              <div className="flex items-center justify-center h-full">
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.15)' }}>
                  EMPTY
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============================================
// ALIVE COUNT (Free Fire style - Circular)
// ============================================
function AliveCount() {
  const aliveCount = useGameStore((s) => s.aliveCount);

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div
        className="flex items-center justify-center rounded-full"
        style={{
          width: 52,
          height: 52,
          backgroundColor: 'rgba(0,0,0,0.6)',
          border: '2px solid rgba(255,255,255,0.2)',
          backdropFilter: 'blur(4px)',
          animation: 'alive-pulse 3s ease-in-out infinite',
        }}
      >
        <div className="flex flex-col items-center leading-none">
          <span
            className="text-lg font-black"
            style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}
          >
            {aliveCount}
          </span>
          <span
            className="text-[7px] font-bold tracking-wider"
            style={{ color: 'rgba(255,255,255,0.5)' }}
          >
            ALIVE
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// KILL COUNTER (Top Left - Skull + number)
// ============================================
function KillCount() {
  const kills = useGameStore((s) => s.player.kills);

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 rounded-md"
      style={{
        backgroundColor: 'rgba(0,0,0,0.6)',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(4px)',
      }}
    >
      {/* Skull icon */}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="12" cy="10" r="8" />
        <line x1="10" y1="10" x2="10" y2="10.01" strokeWidth="3" />
        <line x1="14" y1="10" x2="14" y2="10.01" strokeWidth="3" />
        <path d="M9 16 L12 18 L15 16" />
      </svg>
      <span
        className="text-lg font-black tabular-nums"
        style={{ color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}
      >
        {kills}
      </span>
    </div>
  );
}

// ============================================
// KILL FEED (PUBG style - slides in from right)
// ============================================
function KillFeed() {
  const killFeed = useGameStore((s) => s.killFeed);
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
      const slideIn = age < 300 ? Math.min(1, age / 300) : 1;
      return { ...entry, opacity, slideIn };
    })
    .filter((entry) => entry.opacity > 0);

  if (visibleEntries.length === 0) return null;

  return (
    <div className="flex flex-col gap-1 items-end">
      {visibleEntries.map((entry) => (
        <div
          key={entry.id}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-sm"
          style={{
            backgroundColor: `rgba(0,0,0,${0.65 * entry.opacity})`,
            opacity: entry.opacity,
            transform: `translateX(${(1 - entry.slideIn) * 50}px)`,
            transition: 'opacity 0.15s linear',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <span
            className="text-[11px] font-bold"
            style={{
              color: entry.killer === 'You' ? '#f59e0b' : '#e2e8f0',
              textShadow: entry.killer === 'You' ? '0 0 6px rgba(245,158,11,0.5)' : 'none',
            }}
          >
            {entry.killer}
          </span>
          <KillFeedWeaponIcon weapon={entry.weapon} />
          <span
            className="text-[11px] font-bold"
            style={{
              color: entry.victim === 'You' ? '#ef4444' : '#94a3b8',
              textShadow: entry.victim === 'You' ? '0 0 6px rgba(239,68,68,0.5)' : 'none',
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
// DAMAGE INDICATORS (Dramatic arc-based)
// ============================================
function DamageIndicators() {
  const damageIndicators = useGameStore((s) => s.damageIndicators);
  const cameraYaw = useGameStore((s) => s.cameraYaw);
  const [tick, setTick] = useState(0);
  const DAMAGE_INDICATOR_DURATION = 2000;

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
        const intensity = opacity * (1 + Math.sin(age * 0.01) * 0.3);
        const screenAngle = indicator.direction - cameraYaw;

        return (
          <div
            key={indicator.id}
            className="absolute"
            style={{
              transform: `rotate(${screenAngle}rad)`,
              opacity,
            }}
          >
            <svg
              width="300"
              height="300"
              viewBox="0 0 300 300"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              {/* Outer arc */}
              <path
                d="M 100 20 A 80 80 0 0 1 200 20"
                fill="none"
                stroke="#ef4444"
                strokeWidth="12"
                strokeLinecap="round"
                opacity={Math.min(1, intensity * 0.9)}
                style={{ filter: 'drop-shadow(0 0 10px rgba(239,68,68,0.8))' }}
              />
              {/* Inner arc */}
              <path
                d="M 115 35 A 55 55 0 0 1 185 35"
                fill="none"
                stroke="#ff6b6b"
                strokeWidth="6"
                strokeLinecap="round"
                opacity={Math.min(1, intensity * 0.6)}
                style={{ filter: 'drop-shadow(0 0 6px rgba(255,107,107,0.6))' }}
              />
              {/* Glow arc */}
              <path
                d="M 90 15 A 90 90 0 0 1 210 15"
                fill="none"
                stroke="#ef4444"
                strokeWidth="3"
                strokeLinecap="round"
                opacity={Math.min(1, intensity * 0.3)}
                style={{ filter: 'blur(3px)' }}
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

// ============================================
// RED DAMAGE VIGNETTE (Screen edge flash)
// ============================================
function DamageVignette() {
  const player = useGameStore((s) => s.player);
  const [showVignette, setShowVignette] = useState(false);
  const [opacity, setOpacity] = useState(0);
  const lastHealthRef = useRef(player.health);

  useEffect(() => {
    // Detect damage taken
    if (player.health < lastHealthRef.current && player.isAlive) {
      const damageAmount = lastHealthRef.current - player.health;
      const intensity = Math.min(0.7, damageAmount / 40);
      setOpacity(intensity);
      setShowVignette(true);

      // Fade out
      const fadeTimer = setTimeout(() => {
        setShowVignette(false);
      }, 400);
      return () => clearTimeout(fadeTimer);
    }
    lastHealthRef.current = player.health;
  }, [player.health, player.isAlive]);

  if (!showVignette) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-45"
      style={{
        background: `radial-gradient(ellipse at center, transparent 40%, rgba(239, 68, 68, ${opacity}) 100%)`,
        animation: 'vignette-fade 0.4s ease-out forwards',
      }}
    />
  );
}

// ============================================
// HIT MARKER + Damage Numbers + Kill Confirmation
// ============================================
function HitMarker() {
  const hitMarker = useGameStore((s) => s.hitMarker);
  const [displayMarker, setDisplayMarker] = useState<{
    isKill: boolean;
    endTime: number;
  } | null>(null);
  const [showEliminated, setShowEliminated] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eliminatedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const HIT_MARKER_DURATION = 400;

  const handleNewHitMarker = useCallback((hm: NonNullable<typeof hitMarker>) => {
    const age = Date.now() - hm.timestamp;
    if (age >= HIT_MARKER_DURATION) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    setDisplayMarker({ isKill: hm.isKill, endTime: hm.timestamp + HIT_MARKER_DURATION });

    if (hm.isKill) {
      setShowEliminated(true);
      if (eliminatedTimeoutRef.current) clearTimeout(eliminatedTimeoutRef.current);
      eliminatedTimeoutRef.current = setTimeout(() => {
        setShowEliminated(false);
      }, 1500);
    }

    timeoutRef.current = setTimeout(() => {
      setDisplayMarker(null);
    }, HIT_MARKER_DURATION - age);
  }, []);

  useEffect(() => {
    if (hitMarker) handleNewHitMarker(hitMarker);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (eliminatedTimeoutRef.current) clearTimeout(eliminatedTimeoutRef.current);
    };
  }, [hitMarker, handleNewHitMarker]);

  return (
    <>
      {/* Hit marker X */}
      {displayMarker && Date.now() < displayMarker.endTime && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div
            style={{
              width: displayMarker.isKill ? 36 : 28,
              height: displayMarker.isKill ? 36 : 28,
              position: 'relative',
              animation: 'hit-marker-pop 0.15s ease-out',
            }}
          >
            {[
              { rot: 45, origin: 'top left', pos: 'top-0 left-0' },
              { rot: -45, origin: 'top right', pos: 'top-0 right-0' },
              { rot: -45, origin: 'bottom left', pos: 'bottom-0 left-0' },
              { rot: 45, origin: 'bottom right', pos: 'bottom-0 right-0' },
            ].map((line, idx) => (
              <div
                key={idx}
                className={`absolute ${line.pos}`}
                style={{
                  width: displayMarker.isKill ? 12 : 9,
                  height: 2.5,
                  backgroundColor: displayMarker.isKill ? '#ef4444' : '#ffffff',
                  transform: `rotate(${line.rot}deg)`,
                  transformOrigin: line.origin,
                  boxShadow: `0 0 6px ${displayMarker.isKill ? 'rgba(239,68,68,0.8)' : 'rgba(255,255,255,0.5)'}`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ELIMINATED text */}
      {showEliminated && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div
            className="absolute font-black text-2xl tracking-widest"
            style={{
              top: '40%',
              color: '#ef4444',
              textShadow: '0 0 20px rgba(239,68,68,0.8), 0 2px 8px rgba(0,0,0,0.9)',
              animation: 'eliminated-pop 0.4s ease-out',
            }}
          >
            ELIMINATED
          </div>
        </div>
      )}
    </>
  );
}

// ============================================
// ZONE WARNING
// ============================================
function ZoneWarning() {
  const player = useGameStore((s) => s.player);
  const zone = useGameStore((s) => s.zone);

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
      className="flex items-center gap-2 px-3 py-1.5 rounded-md"
      style={{
        backgroundColor: outsideZone ? 'rgba(239,68,68,0.25)' : 'rgba(245,158,11,0.15)',
        border: `1px solid ${outsideZone ? 'rgba(239,68,68,0.4)' : 'rgba(245,158,11,0.25)'}`,
        animation: outsideZone ? 'zone-pulse 1s infinite' : 'none',
        backdropFilter: 'blur(4px)',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={outsideZone ? '#ef4444' : '#f59e0b'} strokeWidth="2.5" strokeLinecap="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
      <span
        className="text-[11px] font-bold tracking-wider"
        style={{ color: outsideZone ? '#ef4444' : '#f59e0b' }}
      >
        {outsideZone ? 'OUTSIDE ZONE!' : 'ZONE CLOSING!'}
      </span>
    </div>
  );
}

// ============================================
// LOOT PICKUP PROMPT (Animated)
// ============================================
function LootPickupPrompt() {
  const player = useGameStore((s) => s.player);
  const loot = useGameStore((s) => s.loot);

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
      className="flex items-center gap-2.5 px-3 py-1.5 rounded-md"
      style={{
        backgroundColor: 'rgba(0,0,0,0.65)',
        border: `1px solid ${rarityColor}50`,
        backdropFilter: 'blur(4px)',
        animation: 'pickup-pop 0.2s ease-out',
      }}
    >
      <span
        className="text-[10px] font-black px-1.5 py-0.5 rounded-sm"
        style={{
          backgroundColor: 'rgba(255,255,255,0.1)',
          border: '1px solid rgba(255,255,255,0.25)',
          color: '#fff',
        }}
      >
        E
      </span>
      <span className="text-xs font-bold" style={{ color: rarityColor }}>
        {label}
      </span>
      <span
        className="text-[9px] px-1 rounded-sm font-bold uppercase"
        style={{
          color: rarityColor,
          backgroundColor: `${rarityColor}15`,
          border: `1px solid ${rarityColor}30`,
        }}
      >
        {nearestLoot.rarity}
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
        @keyframes health-pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        @keyframes alive-pulse {
          0%, 100% { box-shadow: 0 0 8px rgba(255,255,255,0.1); }
          50% { box-shadow: 0 0 16px rgba(255,255,255,0.2); }
        }
        @keyframes vignette-fade {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes hit-marker-pop {
          0% { transform: scale(0.5); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes eliminated-pop {
          0% { transform: translateY(10px) scale(0.8); opacity: 0; }
          40% { transform: translateY(-5px) scale(1.1); opacity: 1; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes pickup-pop {
          0% { transform: translateY(8px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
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

      {/* Bottom Left - Health & Shield (PUBG vertical bars) */}
      <div className="absolute bottom-6 left-6">
        <HealthShieldBars />
      </div>

      {/* Bottom Center - Weapon Slots & Loot Pickup */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <LootPickupPrompt />
        <WeaponSlots />
      </div>

      {/* Damage Indicators */}
      <DamageIndicators />

      {/* Red Damage Vignette */}
      <DamageVignette />

      {/* Hit Marker */}
      <HitMarker />
    </div>
  );
}
