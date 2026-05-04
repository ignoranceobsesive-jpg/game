'use client';

import { useGameStore } from '@/game/store';
import { HALF_MAP } from '@/game/constants';

const MINIMAP_SIZE = 180;
const VIEW_RANGE = 120; // units of game world visible on minimap

export default function Minimap() {
  const player = useGameStore((s) => s.player);
  const bots = useGameStore((s) => s.bots);
  const buildings = useGameStore((s) => s.buildings);
  const zone = useGameStore((s) => s.zone);
  const cameraYaw = useGameStore((s) => s.cameraYaw);

  if (!player.isAlive) return null;

  // Scale factor: game units to minimap pixels
  const scale = MINIMAP_SIZE / (VIEW_RANGE * 2);
  const center = MINIMAP_SIZE / 2;

  // Player position
  const px = player.position.x;
  const pz = player.position.z;

  // Helper: convert game world coords to minimap coords (relative to player, rotated by yaw)
  const worldToMinimap = (wx: number, wz: number) => {
    const dx = wx - px;
    const dz = wz - pz;

    // Rotate by negative camera yaw so "forward" is always up
    const cos = Math.cos(-cameraYaw);
    const sin = Math.sin(-cameraYaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;

    return {
      x: center + rx * scale,
      y: center - rz * scale, // Negative because SVG y goes down but "forward" is up
    };
  };

  // Check if a point is within the square minimap (with padding)
  const isWithinMinimap = (x: number, y: number) => {
    return x >= -5 && x <= MINIMAP_SIZE + 5 && y >= -5 && y <= MINIMAP_SIZE + 5;
  };

  // Render grid lines
  const renderGrid = () => {
    const gridSpacing = 25; // game units between grid lines
    const lines = [];
    for (let offset = -VIEW_RANGE; offset <= VIEW_RANGE; offset += gridSpacing) {
      // Vertical line
      const hStart = worldToMinimap(px + offset, pz - VIEW_RANGE);
      const hEnd = worldToMinimap(px + offset, pz + VIEW_RANGE);
      lines.push(
        <line
          key={`v-${offset}`}
          x1={hStart.x}
          y1={hStart.y}
          x2={hEnd.x}
          y2={hEnd.y}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="0.5"
        />
      );
      // Horizontal line
      const vStart = worldToMinimap(px - VIEW_RANGE, pz + offset);
      const vEnd = worldToMinimap(px + VIEW_RANGE, pz + offset);
      lines.push(
        <line
          key={`h-${offset}`}
          x1={vStart.x}
          y1={vStart.y}
          x2={vEnd.x}
          y2={vEnd.y}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="0.5"
        />
      );
    }
    return lines;
  };

  // Draw zone circle
  const renderZoneCircle = () => {
    const zoneCenter = worldToMinimap(zone.center.x, zone.center.z);
    const zoneRadiusPx = zone.currentRadius * scale;

    return (
      <circle
        cx={zoneCenter.x}
        cy={zoneCenter.y}
        r={zoneRadiusPx}
        fill="none"
        stroke="rgba(59, 130, 246, 0.7)"
        strokeWidth="2"
        strokeDasharray={zone.isShrinking ? '6 4' : 'none'}
        opacity={0.9}
        style={{
          filter: 'drop-shadow(0 0 3px rgba(59, 130, 246, 0.4))',
        }}
      />
    );
  };

  // Draw buildings
  const renderBuildings = () => {
    return buildings.map((building) => {
      const dx = building.position.x - px;
      const dz = building.position.z - pz;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > VIEW_RANGE + Math.max(building.width, building.depth)) return null;

      const bCenter = worldToMinimap(building.position.x, building.position.z);
      const halfW = (building.width / 2) * scale;
      const halfD = (building.depth / 2) * scale;

      if (!isWithinMinimap(bCenter.x, bCenter.y)) return null;

      // Rotate building rect to match player rotation
      return (
        <rect
          key={building.id}
          x={bCenter.x - halfW}
          y={bCenter.y - halfD}
          width={halfW * 2}
          height={halfD * 2}
          fill="rgba(140, 130, 120, 0.5)"
          stroke="rgba(168, 162, 158, 0.3)"
          strokeWidth="0.5"
          rx="1"
        />
      );
    });
  };

  // Draw bots (red dots)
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
            r={3.5}
            fill="#ef4444"
            stroke="rgba(239, 68, 68, 0.7)"
            strokeWidth="1"
            style={{ filter: 'drop-shadow(0 0 2px rgba(239, 68, 68, 0.6))' }}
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
        borderRadius: 6,
        overflow: 'hidden',
        border: '2px solid rgba(255,255,255,0.25)',
        boxShadow: '0 0 16px rgba(0,0,0,0.6), 0 0 4px rgba(255,255,255,0.05)',
        background: 'rgba(20, 25, 20, 0.85)',
      }}
    >
      <svg
        width={MINIMAP_SIZE}
        height={MINIMAP_SIZE}
        viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
      >
        {/* Clip to rounded rect */}
        <defs>
          <clipPath id="minimap-clip">
            <rect x="0" y="0" width={MINIMAP_SIZE} height={MINIMAP_SIZE} rx="4" />
          </clipPath>
        </defs>

        <g clipPath="url(#minimap-clip)">
          {/* Background */}
          <rect
            x="0"
            y="0"
            width={MINIMAP_SIZE}
            height={MINIMAP_SIZE}
            fill="rgba(20, 25, 20, 0.9)"
          />

          {/* Grid lines */}
          {renderGrid()}

          {/* Zone circle */}
          {renderZoneCircle()}

          {/* Buildings */}
          {renderBuildings()}

          {/* Bots */}
          {renderBots()}

          {/* Player (always center, pointing up) - White/green triangle */}
          <g>
            <polygon
              points={`${center},${center - 8} ${center - 5},${center + 4} ${center + 5},${center + 4}`}
              fill="#ffffff"
              stroke="rgba(34, 197, 94, 0.8)"
              strokeWidth="1.5"
              style={{ filter: 'drop-shadow(0 0 3px rgba(34, 197, 94, 0.6))' }}
            />
            {/* Player center dot */}
            <circle
              cx={center}
              cy={center}
              r={2}
              fill="#4ade80"
              stroke="#22c55e"
              strokeWidth="1"
            />
          </g>
        </g>
      </svg>

      {/* Compass "N" indicator */}
      <div
        className="absolute font-black"
        style={{
          top: 3,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 10,
          color: 'rgba(255,255,255,0.6)',
          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
          letterSpacing: '0.05em',
        }}
      >
        N
      </div>
    </div>
  );
}
