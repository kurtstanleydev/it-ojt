"use client";

import { ChevronDown, Map as MapIcon } from "lucide-react";
import { memo, useState, type MouseEvent } from "react";
import {
  BASKETBALL_COURT_POS,
  CAMPFIRE_POS,
  JEEPNEY_TERMINAL_POS,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  ROAD_LANES,
  SHOP_CENTERS,
  TOWN_CENTER_X,
  WISHING_POND_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "@/lib/world/layout";

interface WorldMiniMapProps {
  playerPos: { x: number; y: number };
  hidden: boolean;
  onWalkToPoint: (wx: number, wy: number) => void;
}

function getDistrictLabel(x: number, y: number): string {
  if (x >= OFFICE_LEFT && x <= OFFICE_RIGHT && y >= OFFICE_TOP && y <= OFFICE_BOTTOM) return "OJT Studio";
  if (x >= 680 && x <= 920 && y >= 470 && y <= 710) return "Staff Parking";
  if (x >= 2420 && x <= 2580 && y >= 520 && y <= 680) return "Security Gate";
  if (y >= 1910) return "Seaside Walk";
  if (y >= ROAD_LANES.northRingTop && y <= ROAD_LANES.northRingBottom) return "North Ring Hwy";
  if (y >= ROAD_LANES.southRingTop && y <= ROAD_LANES.southRingBottom) return "South Ring Hwy";
  if (x < 620 && y < 740) return "Moby Gym";
  if (x > 2580 && y < 740) return "Seven Evelyn";
  if (x >= 360 && x <= 840 && y >= 960 && y <= 1680) return "Jabili";
  if (x >= 2360 && x <= 2840 && y >= 960 && y <= 1680) return "Starsbak";
  if (x >= 980 && x <= 1380 && y >= 960 && y <= 1680) return "Bayan Terminal";
  if (x >= 1820 && x <= 2220 && y >= 960 && y <= 1680) return "Half-Court";
  if (x >= 1380 && x <= 1820 && y >= 1380 && y <= 1680) return "Campfire Park";
  if (x >= 1380 && x <= 1820 && y >= 960 && y < 1380) return "Wishing Plaza";
  return "Ring Highway";
}

export const WorldMiniMap = memo(function WorldMiniMap({
  playerPos,
  hidden,
  onWalkToPoint,
}: WorldMiniMapProps) {
  const [expanded, setExpanded] = useState(true);

  if (hidden) return null;

  const district = getDistrictLabel(playerPos.x, playerPos.y);
  const gym = SHOP_CENTERS.gym;
  const sev = SHOP_CENTERS["seven-evelyn"];
  const jab = SHOP_CENTERS.jabili;
  const sb = SHOP_CENTERS.starsbak;

  function handleMapClick(e: MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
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
        viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
        onClick={handleMapClick}
        aria-label="Interactive OJT Island map. Click anywhere to walk there."
        className="block h-[154px] w-full cursor-crosshair bg-sky-500/15 select-none"
      >
        {/* Island Grass Footprint */}
        <rect x="44" y="54" width={WORLD_WIDTH - 88} height={WORLD_HEIGHT - 108} rx="72" className="fill-emerald-600/25 stroke-emerald-700/40" strokeWidth="22" />

        {/* 2-Lane Asphalt Ring Highway & Inner Connectors */}
        <rect x={ROAD_LANES.westPerimLeft} y={ROAD_LANES.northRingTop} width={ROAD_LANES.eastPerimRight - ROAD_LANES.westPerimLeft} height="160" rx="14" className="fill-slate-700/75" />
        <rect x={ROAD_LANES.westPerimLeft} y={ROAD_LANES.southRingTop} width={ROAD_LANES.eastPerimRight - ROAD_LANES.westPerimLeft} height="160" rx="14" className="fill-slate-700/75" />
        <rect x={ROAD_LANES.westPerimLeft} y={ROAD_LANES.northRingBottom} width="160" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/75" />
        <rect x={ROAD_LANES.eastPerimLeft} y={ROAD_LANES.northRingBottom} width="160" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/75" />
        <rect x={ROAD_LANES.westInnerLeft} y={ROAD_LANES.northRingBottom} width="140" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/70" />
        <rect x={ROAD_LANES.eastInnerLeft} y={ROAD_LANES.northRingBottom} width="140" height={ROAD_LANES.southRingTop - ROAD_LANES.northRingBottom} className="fill-slate-700/70" />
        {/* Yellow Road Centerline Hints */}
        <line x1="280" y1={ROAD_LANES.northRingCenter} x2="2920" y2={ROAD_LANES.northRingCenter} className="stroke-amber-400/80" strokeWidth="14" strokeDasharray="60 40" />
        <line x1="280" y1={ROAD_LANES.southRingCenter} x2="2920" y2={ROAD_LANES.southRingCenter} className="stroke-amber-400/80" strokeWidth="14" strokeDasharray="60 40" />

        {/* Cobblestone Shop Drives & Grand Plaza */}
        <rect x="310" y="480" width="120" height="320" className="fill-amber-400/35" />
        <rect x="2770" y="480" width="120" height="320" className="fill-amber-400/35" />
        <rect x="1380" y="960" width="440" height="400" rx="34" className="fill-amber-400/30" />

        {/* South Seaside Waterfront Boardwalks */}
        <rect x="240" y="1960" width="1200" height="104" rx="14" className="fill-amber-600/45" />
        <rect x="1760" y="1960" width="1200" height="104" rx="14" className="fill-amber-600/45" />

        {/* OJT Studio Cottage */}
        <rect
          x={OFFICE_LEFT}
          y={OFFICE_TOP}
          width={OFFICE_RIGHT - OFFICE_LEFT}
          height={OFFICE_BOTTOM - OFFICE_TOP}
          rx="28"
          className="fill-surface stroke-border"
          strokeWidth="24"
        />
        <text x={TOWN_CENTER_X} y="430" textAnchor="middle" className="fill-foreground font-mono text-[115px] font-bold">
          OJT STUDIO
        </text>

        {/* Staff Parking & NE Security Gate */}
        <rect x="700" y="490" width="200" height="200" rx="16" className="fill-slate-400/55" />
        <rect x="2466" y="561" width="68" height="68" rx="12" className="fill-blue-600/80" />

        {/* Four Widened Town Shops */}
        <rect x={gym.x - 161} y={gym.y - 125} width="322" height="251" rx="26" className="fill-amber-500/85" />
        <text x={gym.x} y={gym.y + 30} textAnchor="middle" className="fill-white font-mono text-[88px] font-bold">GYM</text>

        <rect x={sev.x - 161} y={sev.y - 125} width="322" height="251" rx="26" className="fill-orange-500/85" />
        <text x={sev.x} y={sev.y + 30} textAnchor="middle" className="fill-white font-mono text-[88px] font-bold">7-EV</text>

        <rect x={jab.x - 164} y={jab.y - 129} width="328" height="258" rx="26" className="fill-red-600/85" />
        <text x={jab.x} y={jab.y + 30} textAnchor="middle" className="fill-white font-mono text-[88px] font-bold">JAB</text>

        <rect x={sb.x - 166} y={sb.y - 132} width="332" height="263" rx="26" className="fill-emerald-700/85" />
        <text x={sb.x} y={sb.y + 30} textAnchor="middle" className="fill-white font-mono text-[88px] font-bold">SBX</text>

        {/* Bayan Terminal + Moto Bay & Widened East Half-Court */}
        <rect x="1015" y="1030" width="330" height="510" rx="24" className="fill-blue-600/75" />
        <text x={JEEPNEY_TERMINAL_POS.x} y="1285" textAnchor="middle" className="fill-white font-mono text-[76px] font-bold">BAYAN</text>

        <rect x={BASKETBALL_COURT_POS.x - 156} y={BASKETBALL_COURT_POS.y - 148} width="312" height="296" rx="24" className="fill-amber-700/75" />
        <text x={BASKETBALL_COURT_POS.x} y={BASKETBALL_COURT_POS.y + 24} textAnchor="middle" className="fill-white font-mono text-[74px] font-bold">COURT</text>

        {/* Wishing Pond & Campfire Park */}
        <circle cx={WISHING_POND_POS.x} cy={WISHING_POND_POS.y} r="74" className="fill-sky-500/85" />
        <circle cx={CAMPFIRE_POS.x} cy={CAMPFIRE_POS.y} r="54" className="fill-orange-500/90" />

        {/* Live Self Position Marker */}
        <circle cx={playerPos.x} cy={playerPos.y} r="88" className="fill-primary/25" />
        <circle cx={playerPos.x} cy={playerPos.y} r="44" className="fill-primary stroke-white" strokeWidth="18" />
      </svg>
    </div>
  );
});
