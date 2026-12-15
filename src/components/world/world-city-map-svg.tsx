"use client";

import type { MouseEvent } from "react";
import {
  WorldCityMapAvatarPins,
  type MinimapAvatarMarker,
} from "@/components/world/world-minimap-avatars";
import {
  BASKETBALL_COURT_POS,
  BIKER_TAMBAYAN_POS,
  CAMPFIRE_POS,
  EXPRESS_LANES,
  JEEPNEY_TERMINAL_POS,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  PETRO_STATION_POS,
  PLAYROOM_BOTTOM,
  PLAYROOM_LEFT,
  PLAYROOM_RIGHT,
  PLAYROOM_TOP,
  ROAD_LANES,
  SHOP_CENTERS,
  TOWN_CENTER_X,
  WISHING_POND_POS,
  WORLD_HEIGHT,
  WORLD_MIN_X,
  WORLD_MIN_Y,
  WORLD_WIDTH,
} from "@/lib/world/layout";
import { KARTING_TRACK_POS } from "@/lib/world/outdoors/karting-track";
import {
  BADMINTON_COURT_POS,
  PICKLEBALL_COURT_POS,
} from "@/lib/world/outdoors/sports-courts";
import { cn } from "@/lib/utils";

interface WorldCityMapSvgProps {
  playerPos: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
  onSelectPoint: (wx: number, wy: number) => void;
  detailed?: boolean;
  className?: string;
}

export function WorldCityMapSvg({
  playerPos,
  avatarMarkers,
  onSelectPoint,
  detailed = false,
  className,
}: WorldCityMapSvgProps) {
  const gym = SHOP_CENTERS.gym;
  const sev = SHOP_CENTERS["seven-evelyn"];
  const jab = SHOP_CENTERS.jabili;
  const sb = SHOP_CENTERS.starsbak;
  const ex = EXPRESS_LANES;
  const rl = ROAD_LANES;
  const expressW = ex.northBottom - ex.northTop;
  const blvdW = rl.northRingBottom - rl.northRingTop;
  const innerW = rl.westInnerRight - rl.westInnerLeft;

  function handleClick(e: MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = WORLD_MIN_X + ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = WORLD_MIN_Y + ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
    onSelectPoint(wx, wy);
  }

  return (
    <svg
      viewBox={`${WORLD_MIN_X} ${WORLD_MIN_Y} ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
      onClick={handleClick}
      aria-label="Interactive OJT City map. Click anywhere to walk there."
      className={cn(
        "block w-full cursor-crosshair bg-sky-500/15 select-none",
        className,
      )}
    >
      {/* Expanded 210m x 145m Island Grass Footprint */}
      <rect
        x={WORLD_MIN_X + 90}
        y={WORLD_MIN_Y + 90}
        width={WORLD_WIDTH - 180}
        height={WORLD_HEIGHT - 180}
        rx="160"
        className="fill-emerald-600/25 stroke-emerald-700/40"
        strokeWidth="44"
      />

      {/* Wide Outer Coastal Expressway Loop (7.5m) + Feeder Connectors (6.5m) */}
      <rect x={ex.westLeft} y={ex.northTop} width={ex.eastRight - ex.westLeft} height={expressW} rx="28" className="fill-slate-700/82" />
      <rect x={ex.westLeft} y={ex.southTop} width={ex.eastRight - ex.westLeft} height={expressW} rx="28" className="fill-slate-700/82" />
      <rect x={ex.westLeft} y={ex.northBottom} width={expressW} height={ex.southTop - ex.northBottom} className="fill-slate-700/82" />
      <rect x={ex.eastLeft} y={ex.northBottom} width={expressW} height={ex.southTop - ex.northBottom} className="fill-slate-700/82" />
      <rect x={ex.westRight} y={rl.northRingTop} width={ex.eastLeft - ex.westRight} height={blvdW} className="fill-slate-700/78" />
      <rect x={ex.westRight} y={rl.southRingTop} width={ex.eastLeft - ex.westRight} height={blvdW} className="fill-slate-700/78" />
      <rect x={ex.nwLinkLeft} y={ex.northBottom} width={ex.nwLinkRight - ex.nwLinkLeft} height={rl.northRingTop - ex.northBottom} className="fill-slate-700/78" />
      <rect x={ex.neLinkLeft} y={ex.northBottom} width={ex.neLinkRight - ex.neLinkLeft} height={rl.northRingTop - ex.northBottom} className="fill-slate-700/78" />
      <rect x={ex.southBridgeLeft} y={rl.southRingBottom} width={ex.southBridgeRight - ex.southBridgeLeft} height={ex.southTop - rl.southRingBottom} className="fill-slate-700/78" />

      {/* Downtown Boulevards (6.5m) & Inner Cross-Avenues (5.5m) */}
      <rect x={rl.westPerimLeft} y={rl.northRingBottom} width={blvdW} height={rl.southRingTop - rl.northRingBottom} className="fill-slate-700/78" />
      <rect x={rl.eastPerimLeft} y={rl.northRingBottom} width={blvdW} height={rl.southRingTop - rl.northRingBottom} className="fill-slate-700/78" />
      <rect x={rl.westInnerLeft} y={rl.northRingBottom} width={innerW} height={rl.southRingTop - rl.northRingBottom} className="fill-slate-700/74" />
      <rect x={rl.eastInnerLeft} y={rl.northRingBottom} width={innerW} height={rl.southRingTop - rl.northRingBottom} className="fill-slate-700/74" />

      {/* Yellow Expressway & Boulevard Centerlines */}
      <line x1={ex.westCenter} y1={ex.northCenter} x2={ex.eastCenter} y2={ex.northCenter} className="stroke-amber-400/80" strokeWidth="26" strokeDasharray="120 80" />
      <line x1={ex.westCenter} y1={ex.southCenter} x2={ex.eastCenter} y2={ex.southCenter} className="stroke-amber-400/80" strokeWidth="26" strokeDasharray="120 80" />
      <line x1={rl.westPerimCenter} y1={rl.northRingCenter} x2={rl.eastPerimCenter} y2={rl.northRingCenter} className="stroke-amber-300/70" strokeWidth="20" />
      <line x1={rl.westPerimCenter} y1={rl.southRingCenter} x2={rl.eastPerimCenter} y2={rl.southRingCenter} className="stroke-amber-300/70" strokeWidth="20" />

      {/* Outer Expansion Landmarks */}
      <rect x={PETRO_STATION_POS.x - 280} y={PETRO_STATION_POS.y - 160} width="560" height="320" rx="38" className="fill-blue-700/85" />
      <text x={PETRO_STATION_POS.x} y={PETRO_STATION_POS.y + 42} textAnchor="middle" className="fill-amber-300 font-mono text-[145px] font-bold">PETRO</text>

      <rect x={BIKER_TAMBAYAN_POS.x - 310} y={BIKER_TAMBAYAN_POS.y - 240} width="620" height="480" rx="44" className="fill-emerald-700/78" />
      <text x={BIKER_TAMBAYAN_POS.x} y={BIKER_TAMBAYAN_POS.y + 48} textAnchor="middle" className="fill-amber-200 font-mono text-[130px] font-bold">TAMBAYAN</text>

      {/* West Meadow Karting Circuit, NW Badminton Court & SE Pickleball Club */}
      <rect x={KARTING_TRACK_POS.x - 460} y={KARTING_TRACK_POS.y - 380} width="920" height="760" rx="90" className="fill-slate-800/85 stroke-red-500/85" strokeWidth="34" />
      <text x={KARTING_TRACK_POS.x} y={KARTING_TRACK_POS.y + 52} textAnchor="middle" className="fill-amber-300 font-mono text-[145px] font-bold">KARTING</text>

      <rect x={BADMINTON_COURT_POS.x - 210} y={BADMINTON_COURT_POS.y - 310} width="420" height="620" rx="34" className="fill-emerald-600/85 stroke-white/80" strokeWidth="22" />
      <text x={BADMINTON_COURT_POS.x} y={BADMINTON_COURT_POS.y + 42} textAnchor="middle" className="fill-white font-mono text-[105px] font-bold">BADMIN</text>

      <rect x={PICKLEBALL_COURT_POS.x - 205} y={PICKLEBALL_COURT_POS.y - 280} width="410" height="560" rx="34" className="fill-sky-600/85 stroke-pink-400/90" strokeWidth="24" />
      <text x={PICKLEBALL_COURT_POS.x} y={PICKLEBALL_COURT_POS.y + 42} textAnchor="middle" className="fill-pink-100 font-mono text-[102px] font-bold">PICKLE</text>

      {/* OJT Studio Cottage + Playroom Wing */}
      <rect
        x={OFFICE_LEFT}
        y={OFFICE_TOP}
        width={OFFICE_RIGHT - OFFICE_LEFT}
        height={OFFICE_BOTTOM - OFFICE_TOP}
        rx="34"
        className="fill-surface stroke-border"
        strokeWidth="34"
      />
      <rect
        x={PLAYROOM_LEFT}
        y={PLAYROOM_TOP}
        width={PLAYROOM_RIGHT - PLAYROOM_LEFT}
        height={PLAYROOM_BOTTOM - PLAYROOM_TOP}
        rx="28"
        className="fill-violet-500/25 stroke-violet-500/60"
        strokeWidth="26"
      />
      <text x={TOWN_CENTER_X} y="448" textAnchor="middle" className="fill-foreground font-mono text-[155px] font-bold">
        STUDIO
      </text>

      {/* Four Flagship Town Shops */}
      <rect x={gym.x - 165} y={gym.y - 128} width="330" height="256" rx="30" className="fill-amber-500/85" />
      <rect x={sev.x - 165} y={sev.y - 128} width="330" height="256" rx="30" className="fill-orange-500/85" />
      <rect x={jab.x - 170} y={jab.y - 134} width="340" height="268" rx="30" className="fill-red-600/85" />
      <rect x={sb.x - 170} y={sb.y - 134} width="340" height="268" rx="30" className="fill-emerald-700/85" />

      {/* Bayan Terminal, Full-Court Basketball, Wishing Pond & Campfire */}
      <rect x={JEEPNEY_TERMINAL_POS.x - 185} y="1320" width="370" height="860" rx="30" className="fill-blue-600/75" />
      <rect x={BASKETBALL_COURT_POS.x - 172} y={BASKETBALL_COURT_POS.y - 180} width="344" height="480" rx="30" className="fill-amber-700/78" />
      <circle cx={WISHING_POND_POS.x} cy={WISHING_POND_POS.y} r="96" className="fill-sky-500/88" />
      <circle cx={CAMPFIRE_POS.x} cy={CAMPFIRE_POS.y} r="72" className="fill-orange-500/90" />

      {detailed ? (
        <g className="pointer-events-none font-mono font-bold">
          <text x={gym.x} y={gym.y + 42} textAnchor="middle" className="fill-white text-[115px]">GYM</text>
          <text x={sev.x} y={sev.y + 42} textAnchor="middle" className="fill-white text-[105px]">7-EV</text>
          <text x={jab.x} y={jab.y + 44} textAnchor="middle" className="fill-white text-[115px]">JABILI</text>
          <text x={sb.x} y={sb.y + 44} textAnchor="middle" className="fill-white text-[98px]">STARSBAK</text>
          <text x={JEEPNEY_TERMINAL_POS.x} y="1780" textAnchor="middle" className="fill-white text-[95px]">BAYAN</text>
          <text x={BASKETBALL_COURT_POS.x} y={BASKETBALL_COURT_POS.y + 92} textAnchor="middle" className="fill-white text-[95px]">COURT</text>
        </g>
      ) : null}

      {/* Live Avatar Icon Pins (self + online teammates) */}
      {avatarMarkers && avatarMarkers.length > 0 ? (
        <WorldCityMapAvatarPins
          markers={avatarMarkers}
          detailed={detailed}
          onSelectMember={onSelectPoint}
        />
      ) : (
        <>
          <circle cx={playerPos.x} cy={playerPos.y} r="195" className="fill-primary/25" />
          <circle cx={playerPos.x} cy={playerPos.y} r="96" className="fill-primary stroke-white" strokeWidth="34" />
        </>
      )}
    </svg>
  );
}
