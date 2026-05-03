'use client';

import { useGameStore } from '@/game/store';
import { HALF_MAP } from '@/game/constants';

const MINIMAP_SIZE = 150;
const MINIMAP_RADIUS = MINIMAP_SIZE / 2;
const VIEW_RANGE = 100; // units of game world visible on minimap

export default function Minimap() {
  const player = useGameStore((s) => s.player);
  const bots = useGameStore((s) => s.bots);
  const buildings = useGameStore((s) => s.buildings);
  const zone = useGameStore((s) => s.zone);
  const cameraYaw = useGameStore((s) => s.cameraYaw);

  if (!player.isAlive) return null;

  // Scale factor: game units to minimap pixels
  const scale = MINIMAP_RADIUS / VIEW_RANGE;

  // Player position (center of minimap)
  const px = player.position.x;
  const pz = player.position.z;

  // Helper: convert game world coords to minimap coords (relative to player, rotated by yaw)
  const worldToMinimap = (wx: number, wz: number) => {
    // Relative to player
    const dx = wx - px;
    const dz = wz - pz;

    // Rotate by negative camera yaw so "forward" is always up
    const cos = Math.cos(-cameraYaw);
    const sin = Math.sin(-cameraYaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;

    // Scale to minimap pixels
    return {
      x: MINIMAP_RADIUS + rx * scale,
      y: MINIMAP_RADIUS + rz * scale,
    };
  };

  // Check if a point is within the circular minimap
  const isWithinMinimap = (x: number, y: number) => {
    const dx = x - MINIMAP_RADIUS;
    const dy = y - MINIMAP_RADIUS;
    return Math.sqrt(dx * dx + dy * dy) <= MINIMAP_RADIUS - 2;
  };

  // Draw zone circle on minimap
  const renderZoneCircle = () => {
    const zoneCenter = worldToMinimap(zone.center.x, zone.center.z);
    const zoneRadiusPx = zone.currentRadius * scale;

    // If zone is too big to show the full circle, we still draw what's visible
    return (
      <circle
        cx={zoneCenter.x}
        cy={zoneCenter.y}
        r={zoneRadiusPx}
        fill="none"
        stroke="rgba(59, 130, 246, 0.6)"
        strokeWidth="2"
        strokeDasharray={zone.isShrinking ? '4 3' : 'none'}
        opacity={0.8}
      />
    );
  };

  // Draw buildings on minimap
  const renderBuildings = () => {
    return buildings.map((building) => {
      // Only render buildings within range
      const dx = building.position.x - px;
      const dz = building.position.z - pz;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > VIEW_RANGE + Math.max(building.width, building.depth)) return null;

      const center = worldToMinimap(building.position.x, building.position.z);
      const halfW = (building.width / 2) * scale;
      const halfD = (building.depth / 2) * scale;

      // Check if any corner is within minimap
      if (!isWithinMinimap(center.x, center.y) &&
          !isWithinMinimap(center.x - halfW, center.y - halfD) &&
          !isWithinMinimap(center.x + halfW, center.y + halfD)) {
        return null;
      }

      return (
        <rect
          key={building.id}
          x={center.x - halfW}
          y={center.y - halfD}
          width={halfW * 2}
          height={halfD * 2}
          fill="rgba(120, 113, 108, 0.6)"
          stroke="rgba(168, 162, 158, 0.4)"
          strokeWidth="0.5"
        />
      );
    });
  };

  // Draw bots on minimap
  const renderBots = () => {
    return bots
      .filter((bot) => bot.isAlive)
      .map((bot) => {
        const dx = bot.position.x - px;
        const dz = bot.position.z - pz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > VIEW_RANGE) return null;

        const pos = worldToMinimap(bot.position.x, bot.position.z);
        if (!isWithinMinimap(pos.x, pos.y)) return null;

        return (
          <circle
            key={bot.id}
            cx={pos.x}
            cy={pos.y}
            r={3}
            fill="#ef4444"
            stroke="rgba(239, 68, 68, 0.6)"
            strokeWidth="1"
          />
        );
      });
  };

  return (
    <div
      className="relative"
      style={{
        width: MINIMAP_SIZE,
        height: MINIMAP_SIZE,
        borderRadius: '50%',
        overflow: 'hidden',
        border: '2px solid rgba(255,255,255,0.2)',
        boxShadow: '0 0 12px rgba(0,0,0,0.5), inset 0 0 20px rgba(0,0,0,0.3)',
      }}
    >
      <svg
        width={MINIMAP_SIZE}
        height={MINIMAP_SIZE}
        viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
        style={{ background: 'rgba(30, 35, 30, 0.75)' }}
      >
        {/* Clip to circle */}
        <defs>
          <clipPath id="minimap-clip">
            <circle cx={MINIMAP_RADIUS} cy={MINIMAP_RADIUS} r={MINIMAP_RADIUS - 1} />
          </clipPath>
        </defs>

        <g clipPath="url(#minimap-clip)">
          {/* Grid lines for reference */}
          {[-75, -50, -25, 0, 25, 50, 75].map((offset) => {
            const hPos = worldToMinimap(px + offset, pz);
            const vPos = worldToMinimap(px, pz + offset);
            return (
              <g key={offset}>
                {/* Vertical grid line */}
                <line
                  x1={hPos.x}
                  y1={0}
                  x2={hPos.x}
                  y2={MINIMAP_SIZE}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.5"
                />
                {/* Horizontal grid line */}
                <line
                  x1={0}
                  y1={vPos.y}
                  x2={MINIMAP_SIZE}
                  y2={vPos.y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.5"
                />
              </g>
            );
          })}

          {/* Zone circle */}
          {renderZoneCircle()}

          {/* Buildings */}
          {renderBuildings()}

          {/* Bots */}
          {renderBots()}

          {/* Player (always center, pointing up) */}
          <g>
            {/* Player direction indicator */}
            <polygon
              points={`${MINIMAP_RADIUS},${MINIMAP_RADIUS - 7} ${MINIMAP_RADIUS - 4},${MINIMAP_RADIUS + 3} ${MINIMAP_RADIUS + 4},${MINIMAP_RADIUS + 3}`}
              fill="#22c55e"
              stroke="rgba(34, 197, 94, 0.6)"
              strokeWidth="1"
            />
            {/* Player center dot */}
            <circle
              cx={MINIMAP_RADIUS}
              cy={MINIMAP_RADIUS}
              r={2}
              fill="#4ade80"
              stroke="#22c55e"
              strokeWidth="1"
            />
          </g>
        </g>
      </svg>

      {/* Cardinal direction labels */}
      <div
        className="absolute font-bold"
        style={{
          top: 4,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 9,
          color: 'rgba(255,255,255,0.5)',
          textShadow: '0 1px 2px rgba(0,0,0,0.8)',
        }}
      >
        N
      </div>
    </div>
  );
}
