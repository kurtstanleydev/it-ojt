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
  SHOP_CENTERS,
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
  if (x >= 470 && x <= 740 && y >= 430 && y <= 670) return "Staff Parking";
  if (x >= 2110 && x <= 2285 && y >= 480 && y <= 660) return "Security Gate";
  if (y >= 1560) return "Seaside Walk";
  if (x < 480 && y < 650) return "Moby Gym";
  if (x > 2120 && y < 650) return "Seven Evelyn";
  if (x < 560 && y >= 840 && y <= 1380) return "Jabili";
  if (x > 2040 && y >= 840 && y <= 1380) return "Starsbak";
  if (x >= 650 && x <= 1040 && y >= 840 && y <= 1360) return "Jeepney Stop";
  if (x >= 1560 && x <= 1950 && y >= 840 && y <= 1360) return "Half-Court";
  if (x >= 1090 && x <= 1510 && y >= 1330 && y <= 1580) return "Campfire Park";
  if (x >= 1040 && x <= 1560 && y >= 840 && y <= 1330) return "Wishing Plaza";
  return "Town Avenue";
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
    <div className="absolute bottom-12 left-3 z-20 hidden w-[218px] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)] md:block">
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
        className="block h-[152px] w-full cursor-crosshair bg-sky-500/15 select-none"
      >
        {/* Island Grass Footprint */}
        <rect x="44" y="54" width="2512" height="1732" rx="64" className="fill-emerald-600/25 stroke-emerald-700/40" strokeWidth="18" />

        {/* Paved Road & Grand Plaza Network */}
        <rect x="210" y="440" width="100" height="300" className="fill-slate-500/45" />
        <rect x="2290" y="440" width="100" height="300" className="fill-slate-500/45" />
        <rect x="200" y="740" width="2200" height="100" rx="10" className="fill-slate-500/45" />
        <rect x="200" y="1380" width="890" height="100" rx="10" className="fill-slate-500/45" />
        <rect x="1510" y="1380" width="890" height="100" rx="10" className="fill-slate-500/45" />
        <rect x="560" y="840" width="90" height="540" className="fill-slate-500/45" />
        <rect x="1950" y="840" width="90" height="540" className="fill-slate-500/45" />
        <rect x="1080" y="840" width="440" height="400" rx="34" className="fill-amber-400/25" />

        {/* South Seaside Waterfront Boardwalks */}
        <rect x="200" y="1612" width="860" height="88" rx="12" className="fill-amber-600/45" />
        <rect x="1540" y="1612" width="860" height="88" rx="12" className="fill-amber-600/45" />

        {/* OJT Studio Cottage */}
        <rect
          x={OFFICE_LEFT}
          y={OFFICE_TOP}
          width={OFFICE_RIGHT - OFFICE_LEFT}
          height={OFFICE_BOTTOM - OFFICE_TOP}
          rx="28"
          className="fill-surface stroke-border"
          strokeWidth="22"
        />
        <text x="1300" y="420" textAnchor="middle" className="fill-foreground font-mono text-[105px] font-bold">
          OJT STUDIO
        </text>

        {/* Staff Parking & NE Security Gate */}
        <rect x="500" y="460" width="190" height="180" rx="16" className="fill-slate-400/55" />
        <rect x="2182" y="534" width="68" height="68" rx="12" className="fill-blue-600/80" />

        {/* Four Town Shops */}
        <rect x={gym.x - 122} y={gym.y - 98} width="244" height="196" rx="22" className="fill-amber-500/85" />
        <text x={gym.x} y={gym.y + 26} textAnchor="middle" className="fill-white font-mono text-[76px] font-bold">GYM</text>

        <rect x={sev.x - 122} y={sev.y - 98} width="244" height="196" rx="22" className="fill-orange-500/85" />
        <text x={sev.x} y={sev.y + 26} textAnchor="middle" className="fill-white font-mono text-[76px] font-bold">7-EV</text>

        <rect x={jab.x - 132} y={jab.y - 104} width="264" height="208" rx="22" className="fill-red-600/85" />
        <text x={jab.x} y={jab.y + 26} textAnchor="middle" className="fill-white font-mono text-[76px] font-bold">JAB</text>

        <rect x={sb.x - 134} y={sb.y - 106} width="268" height="212" rx="22" className="fill-emerald-700/85" />
        <text x={sb.x} y={sb.y + 26} textAnchor="middle" className="fill-white font-mono text-[76px] font-bold">SBX</text>

        {/* West Transit Terminal & East Half-Court */}
        <rect x="710" y="925" width="270" height="350" rx="20" className="fill-blue-600/75" />
        <text x={JEEPNEY_TERMINAL_POS.x} y="1125" textAnchor="middle" className="fill-white font-mono text-[68px] font-bold">JEEP</text>

        <rect x="1645" y="961" width="220" height="250" rx="20" className="fill-amber-700/75" />
        <text x={BASKETBALL_COURT_POS.x} y="1110" textAnchor="middle" className="fill-white font-mono text-[62px] font-bold">COURT</text>

        {/* Wishing Pond & Campfire Park */}
        <circle cx={WISHING_POND_POS.x} cy={WISHING_POND_POS.y} r="74" className="fill-sky-500/85" />
        <circle cx={CAMPFIRE_POS.x} cy={CAMPFIRE_POS.y} r="54" className="fill-orange-500/90" />

        {/* Live Self Position Marker */}
        <circle cx={playerPos.x} cy={playerPos.y} r="76" className="fill-primary/25" />
        <circle cx={playerPos.x} cy={playerPos.y} r="38" className="fill-primary stroke-white" strokeWidth="16" />
      </svg>
    </div>
  );
});
