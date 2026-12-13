"use client";

import { ChevronDown, Map as MapIcon } from "lucide-react";
import { memo, useState, type MouseEvent } from "react";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/lib/world/layout";

interface WorldMiniMapProps {
  playerPos: { x: number; y: number };
  hidden: boolean;
  onWalkToPoint: (wx: number, wy: number) => void;
}

function getDistrictLabel(x: number, y: number): string {
  if (x >= 380 && x <= 1420 && y >= 110 && y <= 594) return "OJT Studio";
  if (x < 380 && y >= 450 && y <= 635) return "Staff Parking";
  if (x > 1420 && y >= 450 && y <= 635) return "Security Gate";
  if (y >= 1110) return "Seaside Walk";
  if (x < 480 && y < 450) return "Moby Gym";
  if (x > 1320 && y < 450) return "Seven Evelyn";
  if (x < 480 && y >= 740) return "Jabili";
  if (x > 1320 && y >= 740) return "Starsbak";
  if (x >= 530 && x <= 710 && y >= 740 && y <= 985) return "Jeepney Stop";
  if (x >= 1080 && x <= 1290 && y >= 740 && y <= 985) return "Half-Court";
  if (x >= 770 && x <= 1030 && y >= 945 && y <= 1110) return "Campfire Park";
  if (x >= 760 && x <= 1040 && y >= 740 && y <= 945) return "Wishing Plaza";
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
    <div className="absolute bottom-12 left-3 z-20 hidden w-[212px] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)] md:block">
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
        className="block h-[142px] w-full cursor-crosshair bg-sky-500/15 select-none"
      >
        {/* Island Grass Footprint */}
        <rect x="44" y="54" width="1712" height="1142" rx="44" className="fill-emerald-600/25 stroke-emerald-700/40" strokeWidth="14" />

        {/* Paved Road & Plaza Network */}
        <rect x="160" y="654" width="1480" height="72" rx="8" className="fill-slate-500/45" />
        <rect x="160" y="1008" width="608" height="64" rx="8" className="fill-slate-500/45" />
        <rect x="1032" y="1008" width="608" height="64" rx="8" className="fill-slate-500/45" />
        <rect x="478" y="654" width="60" height="418" className="fill-slate-500/45" />
        <rect x="1262" y="654" width="60" height="418" className="fill-slate-500/45" />
        <rect x="780" y="726" width="240" height="224" rx="22" className="fill-amber-400/25" />

        {/* South Seaside Waterfront Boardwalks */}
        <rect x="160" y="1116" width="572" height="44" rx="8" className="fill-amber-600/45" />
        <rect x="1068" y="1116" width="572" height="44" rx="8" className="fill-amber-600/45" />

        {/* OJT Studio Cottage */}
        <rect x="380" y="110" width="1040" height="484" rx="24" className="fill-surface stroke-border" strokeWidth="18" />
        <text x="900" y="365" textAnchor="middle" className="fill-foreground font-mono text-[88px] font-bold">
          OJT STUDIO
        </text>

        {/* Staff Parking & NE Security Gate */}
        <rect x="256" y="476" width="108" height="156" rx="12" className="fill-slate-400/55" />
        <rect x="1446" y="504" width="88" height="88" rx="12" className="fill-blue-600/75" />

        {/* Four Town Shops */}
        <rect x="150" y="150" width="208" height="224" rx="18" className="fill-amber-500/80" />
        <text x="254" y="280" textAnchor="middle" className="fill-white font-mono text-[64px] font-bold">GYM</text>

        <rect x="1442" y="150" width="208" height="224" rx="18" className="fill-orange-500/85" />
        <text x="1546" y="280" textAnchor="middle" className="fill-white font-mono text-[64px] font-bold">7-EV</text>

        <rect x="150" y="760" width="224" height="214" rx="18" className="fill-red-600/85" />
        <text x="262" y="885" textAnchor="middle" className="fill-white font-mono text-[62px] font-bold">JAB</text>

        <rect x="1426" y="760" width="224" height="214" rx="18" className="fill-emerald-700/85" />
        <text x="1538" y="885" textAnchor="middle" className="fill-white font-mono text-[64px] font-bold">SBX</text>

        {/* West Transit Terminal & East Half-Court */}
        <rect x="556" y="756" width="132" height="162" rx="14" className="fill-blue-600/75" />
        <text x="622" y="852" textAnchor="middle" className="fill-white font-mono text-[54px] font-bold">JEEP</text>

        <rect x="1102" y="762" width="156" height="176" rx="14" className="fill-amber-700/75" />
        <text x="1180" y="864" textAnchor="middle" className="fill-white font-mono text-[50px] font-bold">COURT</text>

        {/* Wishing Pond & Campfire Park */}
        <circle cx="900" cy="836" r="56" className="fill-sky-500/85" />
        <circle cx="900" cy="1050" r="40" className="fill-orange-500/90" />

        {/* Live Self Position Marker */}
        <circle cx={playerPos.x} cy={playerPos.y} r="54" className="fill-primary/25" />
        <circle cx={playerPos.x} cy={playerPos.y} r="28" className="fill-primary stroke-white" strokeWidth="12" />
      </svg>
    </div>
  );
});
