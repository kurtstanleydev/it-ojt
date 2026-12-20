"use client";

import { FPS_MAPS } from "@/lib/world/fps/fps-maps";
import type { FpsMapId } from "@/lib/world/fps/fps-types";

interface FpsMapBlueprintProps {
  mapId: FpsMapId;
  active?: boolean;
}

/**
 * Data-driven overhead tactical minimap blueprint rendered directly from
 * each map's single-source boxes, ramps, Buy Zones, and pickup anchors.
 */
export function FpsMapBlueprint({ mapId, active = false }: FpsMapBlueprintProps) {
  const map = FPS_MAPS[mapId];
  const pad = 4;
  const vbX = -map.halfX - pad;
  const vbY = -map.halfZ - pad;
  const vbW = (map.halfX + pad) * 2;
  const vbH = (map.halfZ + pad) * 2;
  const isCanyon = map.theme === "canyon";

  return (
    <div
      className={`relative h-28 w-full overflow-hidden rounded-lg border transition sm:h-32 ${
        active
          ? "border-amber-400/70 bg-[#111713]"
          : "border-white/10 bg-[#0d1110]"
      }`}
    >
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        aria-hidden="true"
      >
        {/* Base arena floor tint */}
        <rect
          x={-map.halfX}
          y={-map.halfZ}
          width={map.halfX * 2}
          height={map.halfZ * 2}
          fill={isCanyon ? "#1c2b1e" : "#262119"}
          stroke={active ? "rgba(251,191,36,0.55)" : "rgba(255,255,255,0.18)"}
          strokeWidth="0.9"
        />

        {/* Subtle tactical grid */}
        <line x1="0" y1={-map.halfZ} x2="0" y2={map.halfZ} stroke="rgba(255,255,255,0.06)" strokeWidth="0.6" strokeDasharray="2 2" />
        <line x1={-map.halfX} y1="0" x2={map.halfX} y2="0" stroke="rgba(255,255,255,0.06)" strokeWidth="0.6" strokeDasharray="2 2" />

        {/* Classic CS Buy Zones */}
        {map.buyZones.map((bz) => (
          <rect
            key={bz.id}
            x={bz.minX}
            y={bz.minZ}
            width={bz.maxX - bz.minX}
            height={bz.maxZ - bz.minZ}
            fill="rgba(16,185,129,0.16)"
            stroke="rgba(52,211,153,0.45)"
            strokeWidth="0.65"
            strokeDasharray="2 1.5"
          />
        ))}

        {/* Walkable Ramps */}
        {map.ramps.map((r) => (
          <rect
            key={r.id}
            x={r.minX}
            y={r.minZ}
            width={r.maxX - r.minX}
            height={r.maxZ - r.minZ}
            fill="rgba(56,189,248,0.28)"
            stroke="rgba(125,211,252,0.55)"
            strokeWidth="0.5"
          />
        ))}

        {/* Solid Obstacles (Walls, Bunkers, Catwalks, Crates) */}
        {map.boxes.map((b) => {
          if (b.kind === "perimeter" || b.kind === "tunnel_roof") return null;
          const fill =
            b.kind === "crate"
              ? "#a16207"
              : b.kind === "catwalk"
                ? "#475569"
                : b.kind === "sandstone"
                  ? isCanyon
                    ? "#4b6473"
                    : "#92764c"
                  : "#64748b";
          return (
            <rect
              key={b.id}
              x={b.minX}
              y={b.minZ}
              width={b.maxX - b.minX}
              height={b.maxZ - b.minZ}
              fill={fill}
              opacity={b.kind === "catwalk" ? 0.65 : 0.92}
            />
          );
        })}

        {/* Power Pickups (AWP / Medkit / Armor) */}
        {map.pickups.map((pk) => {
          const fill =
            pk.kind === "awp"
              ? "#10b981"
              : pk.kind === "medkit"
                ? "#f43f5e"
                : pk.kind === "armor"
                  ? "#38bdf8"
                  : "#f59e0b";
          return (
            <circle
              key={pk.id}
              cx={pk.x}
              cy={pk.z}
              r={pk.kind === "awp" ? 1.8 : 1.25}
              fill={fill}
            />
          );
        })}
      </svg>

      {/* Corner Map Code Pill */}
      <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
        {map.code}
      </span>
      <span className="absolute bottom-1.5 right-2 rounded bg-emerald-950/80 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
        {map.buyZones.length} BUY ZONES
      </span>
    </div>
  );
}
