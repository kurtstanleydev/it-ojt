"use client";

import type { FpsLiveFrame } from "@/lib/world/fps/fps-types";

interface FpsRadarMinimapProps {
  frame: FpsLiveFrame;
  compact?: boolean;
}

const RADAR_RADIUS_PX = 40;
const RADAR_RANGE_M = 46;

/**
 * Compact circular CS-style tactical radar rotating with player yaw.
 * Shows teammates, nearby/firing enemies (classic radar ping), and active pickups.
 */
export function FpsRadarMinimap({ frame, compact = false }: FpsRadarMinimapProps) {
  const { self, combatants, pickups } = frame;
  const sinY = Math.sin(self.yaw);
  const cosY = Math.cos(self.yaw);

  // Project world (wx, wz) into player-centered radar space (forward = -Y on SVG, right = +X)
  const project = (wx: number, wz: number) => {
    const dx = wx - self.x;
    const dz = wz - self.z;
    const fwd = dx * sinY + dz * cosY;
    const right = -dx * cosY + dz * sinY;
    const scale = RADAR_RADIUS_PX / RADAR_RANGE_M;
    let px = right * scale;
    let py = -fwd * scale;
    const dist = Math.hypot(px, py);
    if (dist > RADAR_RADIUS_PX - 3) {
      const clamp = (RADAR_RADIUS_PX - 3) / dist;
      px *= clamp;
      py *= clamp;
    }
    return { x: 46 + px, y: 46 + py };
  };

  return (
    <div
      aria-label="Tactical radar"
      className={`pointer-events-none absolute z-30 overflow-hidden rounded-full border border-white/12 ${
        compact
          ? "left-[max(0.5rem,env(safe-area-inset-left))] top-10 h-[50px] w-[50px] bg-[#0B0D10]/50"
          : "left-3 top-14 h-[88px] w-[88px] bg-[#0B0D10]/75"
      }`}
    >
      <svg viewBox="0 0 92 92" className="h-full w-full">
        {/* Range rings & crosshairs */}
        <circle cx="46" cy="46" r="40" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <circle cx="46" cy="46" r="22" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <line x1="46" y1="6" x2="46" y2="86" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <line x1="6" y1="46" x2="86" y2="46" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />

        {/* Player FOV cone */}
        <path d="M46,46 L26,12 A40,40 0 0,1 66,12 Z" fill="rgba(56,189,248,0.12)" />

        {/* Available pickups */}
        {pickups.map((pk) => {
          if (!pk.available) return null;
          const pt = project(pk.x, pk.z);
          const col =
            pk.kind === "awp"
              ? "#10B981"
              : pk.kind === "medkit"
                ? "#EF4444"
                : pk.kind === "ammo"
                  ? "#F59E0B"
                  : "#38BDF8";
          return (
            <rect
              key={pk.id}
              x={pt.x - 1.8}
              y={pt.y - 1.8}
              width="3.6"
              height="3.6"
              fill={col}
              opacity="0.85"
            />
          );
        })}

        {/* Teammates & revealed/close enemies */}
        {combatants.map((c) => {
          if (c.isSelf || !c.alive) return null;
          const isAlly = self.team !== "ffa" && c.team === self.team;
          const distSq = (c.x - self.x) ** 2 + (c.z - self.z) ** 2;
          const revealed = isAlly || c.radarPingTimer > 0 || distSq < 15 * 15;
          if (!revealed) return null;
          const pt = project(c.x, c.z);
          return (
            <circle
              key={c.id}
              cx={pt.x}
              cy={pt.y}
              r={isAlly ? 2.6 : 3.0}
              fill={isAlly ? "#38BDF8" : "#F43F5E"}
              stroke="#09090B"
              strokeWidth="0.9"
            />
          );
        })}

        {/* Self chevron at center */}
        <polygon points="46,41 42.5,49.5 46,47.5 49.5,49.5" fill="#FACC15" />
      </svg>
    </div>
  );
}
