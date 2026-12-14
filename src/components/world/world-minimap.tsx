"use client";

import { ChevronDown, Map as MapIcon } from "lucide-react";
import { memo, useState, type MouseEvent } from "react";
import {
  BASKETBALL_COURT_POS,
  BIKER_TAMBAYAN_POS,
  CAMPFIRE_POS,
  DRIFT_ARENA_POS,
  EXPRESS_LANES,
  getWorldDistrictName,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  PETRO_STATION_POS,
  ROAD_LANES,
  SHOP_CENTERS,
  TOWN_CENTER_X,
  WISHING_POND_POS,
  WORLD_HEIGHT,
  WORLD_MIN_X,
  WORLD_MIN_Y,
  WORLD_WIDTH,
} from "@/lib/world/layout";

interface WorldMiniMapProps {
  playerPos: { x: number; y: number };
  hidden: boolean;
  onWalkToPoint: (wx: number, wy: number) => void;
}

export const WorldMiniMap = memo(function WorldMiniMap({
  playerPos,
  hidden,
  onWalkToPoint,
}: WorldMiniMapProps) {
  const [expanded, setExpanded] = useState(true);

  if (hidden) return null;

  const district = getWorldDistrictName(playerPos.x, playerPos.y);
  const gym = SHOP_CENTERS.gym;
  const sev = SHOP_CENTERS["seven-evelyn"];
  const jab = SHOP_CENTERS.jabili;
  const sb = SHOP_CENTERS.starsbak;
  const ex = EXPRESS_LANES;

  function handleMapClick(e: MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = WORLD_MIN_X + ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = WORLD_MIN_Y + ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
    onWalkToPoint(wx, wy);
  }

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="Open town mini-map"
        className="absolute bottom-12 left-3 z-20 hidden items-center gap-1.5 rounded-full border border-border/90 bg-surface/95 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle md:inline-flex"
      >
        <MapIcon className="h-3 w-3 text-primary" aria-hidden="true" />
        <span>{district}</span>
      </button>
    );
  }

  return (
    <div className="absolute bottom-12 left-3 z-20 hidden w-[224px] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)] md:block">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-2.5 py-1">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] font-semibold tracking-tight text-foreground">
          <MapIcon className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">{district}</span>
        </span>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Collapse mini-map"
          className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      <svg
        viewBox={`${WORLD_MIN_X} ${WORLD_MIN_Y} ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
        onClick={handleMapClick}
        aria-label="Interactive OJT Island map. Click anywhere to walk there."
        className="block h-[156px] w-full cursor-crosshair bg-sky-500/15 select-none"
      >
        {/* Expanded 150m x 100m Island Grass Footprint */}
        <rect x={WORLD_MIN_X + 70} y={WORLD_MIN_Y + 70} width={WORLD_WIDTH - 140} height={WORLD_HEIGHT - 140} rx="110" className="fill-emerald-600/25 stroke-emerald-700/40" strokeWidth="34" />

        {/* Outer Coastal Expressway Loop + 7 Feeder Connectors */}
        <rect x={ex.westLeft} y={ex.northTop} width={ex.eastRight - ex.westLeft} height="160" rx="20" className="fill-slate-700/80" />
        <rect x={ex.westLeft} y={ex.southTop} width={ex.eastRight - ex.westLeft} height="160" rx="20" className="fill-slate-700/80" />
        <rect x={ex.westLeft} y={ex.northBottom} width="160" height={ex.southTop - ex.northBottom} className="fill-slate-700/80" />
        <rect x={ex.eastLeft} y={ex.northBottom} width="160" height={ex.southTop - ex.northBottom} className="fill-slate-700/80" />
        <rect x={ex.westRight} y={ROAD_LANES.northRingTop} width={ex.eastLeft - ex.westRight} height="160" className="fill-slate-700/75" />
        <rect x={ex.westRight} y={ROAD_LANES.southRingTop} width={ex.eastLeft - ex.westRight} height="160" className="fill-slate-700/75" />
        <rect x={ex.nwLinkLeft} y={ex.northBottom} width="160" height={ROAD_LANES.northRingTop - ex.northBottom} className="fill-slate-700/75" />
        <rect x={ex.neLinkLeft} y={ex.northBottom} width="160" height={ROAD_LANES.northRingTop - ex.northBottom} className="fill-slate-700/75" />
        <rect x={ex.southBridgeLeft} y={ROAD_LANES.southRingBottom} width="160" height={ex.southTop - ROAD_LANES.southRingBottom} className="fill-slate-700/75" />

        {/* Downtown Ring Connectors */}
        <rect x={ROAD_LANES.westPerimLeft} y={ROAD_LANES.northRingBottom} width="160" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/75" />
        <rect x={ROAD_LANES.eastPerimLeft} y={ROAD_LANES.northRingBottom} width="160" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/75" />
        <rect x={ROAD_LANES.westInnerLeft} y={ROAD_LANES.northRingBottom} width="140" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/70" />
        <rect x={ROAD_LANES.eastInnerLeft} y={ROAD_LANES.northRingBottom} width="140" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/70" />
        {/* Yellow Expressway Centerlines */}
        <line x1={ex.westCenter} y1={ex.northCenter} x2={ex.eastCenter} y2={ex.northCenter} className="stroke-amber-400/80" strokeWidth="20" strokeDasharray="90 60" />
        <line x1={ex.westCenter} y1={ex.southCenter} x2={ex.eastCenter} y2={ex.southCenter} className="stroke-amber-400/80" strokeWidth="20" strokeDasharray="90 60" />

        {/* Outer Expansion Landmarks: Petro-OJT, Drift Park, Biker Tambayan */}
        <rect x={PETRO_STATION_POS.x - 240} y={PETRO_STATION_POS.y - 140} width="480" height="290" rx="30" className="fill-blue-700/85" />
        <text x={PETRO_STATION_POS.x} y={PETRO_STATION_POS.y + 30} textAnchor="middle" className="fill-amber-300 font-mono text-[115px] font-bold">PETRO</text>

        <rect x={DRIFT_ARENA_POS.x - 350} y={DRIFT_ARENA_POS.y - 280} width="700" height="560" rx="34" className="fill-slate-600/80 stroke-orange-500/80" strokeWidth="24" />
        <text x={DRIFT_ARENA_POS.x} y={DRIFT_ARENA_POS.y + 42} textAnchor="middle" className="fill-orange-300 font-mono text-[130px] font-bold">DRIFT</text>

        <rect x={BIKER_TAMBAYAN_POS.x - 260} y={BIKER_TAMBAYAN_POS.y - 210} width="520" height="420" rx="34" className="fill-emerald-700/75" />
        <text x={BIKER_TAMBAYAN_POS.x} y={BIKER_TAMBAYAN_POS.y + 40} textAnchor="middle" className="fill-amber-200 font-mono text-[108px] font-bold">TAMBAYAN</text>

        {/* OJT Studio Cottage */}
        <rect
          x={OFFICE_LEFT}
          y={OFFICE_TOP}
          width={OFFICE_RIGHT - OFFICE_LEFT}
          height={OFFICE_BOTTOM - OFFICE_TOP}
          rx="28"
          className="fill-surface stroke-border"
          strokeWidth="28"
        />
        <text x={TOWN_CENTER_X} y="435" textAnchor="middle" className="fill-foreground font-mono text-[135px] font-bold">
          STUDIO
        </text>

        {/* Four Flagship Town Shops */}
        <rect x={gym.x - 161} y={gym.y - 125} width="322" height="251" rx="26" className="fill-amber-500/85" />
        <rect x={sev.x - 161} y={sev.y - 125} width="322" height="251" rx="26" className="fill-orange-500/85" />
        <rect x={jab.x - 164} y={jab.y - 129} width="328" height="258" rx="26" className="fill-red-600/85" />
        <rect x={sb.x - 166} y={sb.y - 132} width="332" height="263" rx="26" className="fill-emerald-700/85" />

        {/* Bayan Terminal, Half-Court, Wishing Pond & Campfire */}
        <rect x="1015" y="1030" width="330" height="510" rx="24" className="fill-blue-600/75" />
        <rect x={BASKETBALL_COURT_POS.x - 156} y={BASKETBALL_COURT_POS.y - 148} width="312" height="296" rx="24" className="fill-amber-700/75" />
        <circle cx={WISHING_POND_POS.x} cy={WISHING_POND_POS.y} r="74" className="fill-sky-500/85" />
        <circle cx={CAMPFIRE_POS.x} cy={CAMPFIRE_POS.y} r="54" className="fill-orange-500/90" />

        {/* Live Self Position Marker */}
        <circle cx={playerPos.x} cy={playerPos.y} r="145" className="fill-primary/25" />
        <circle cx={playerPos.x} cy={playerPos.y} r="72" className="fill-primary stroke-white" strokeWidth="26" />
      </svg>
    </div>
  );
});
