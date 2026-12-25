"use client";

import { useSyncExternalStore, type MouseEvent } from "react";
import {
  WorldCityMapAvatarPins,
  type MinimapAvatarMarker,
} from "@/components/world/world-minimap-avatars";
import {
  getWorldGrindVisualState,
  subscribeDeliveryWaypointVisual,
} from "@/lib/world/progression/world-grind-visual-bridge";
import { PERYA_CORNER_POS } from "@/lib/world/progression/world-perya";
import {
  BASKETBALL_COURT_POS,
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
import { KARTING_SPLINE_WAYPOINTS, KARTING_TRACK_POS } from "@/lib/world/outdoors/karting-track";
import { FPS_COMPOUND_POS } from "@/lib/world/outdoors/fps-compound";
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

const KART_MAP_PATH = `${KARTING_SPLINE_WAYPOINTS.map((p, i) => `${i === 0 ? "M" : "L"}${p.wx.toFixed(0)},${p.wy.toFixed(0)}`).join(" ")} Z`;
const getWaypointSnapshot = () => getWorldGrindVisualState().deliveryWaypoint;
const getServerWaypointSnapshot = () => null;

export function WorldCityMapSvg({
  playerPos,
  avatarMarkers,
  onSelectPoint,
  detailed = false,
  className,
}: WorldCityMapSvgProps) {
  const deliveryWp = useSyncExternalStore(
    subscribeDeliveryWaypointVisual,
    getWaypointSnapshot,
    getServerWaypointSnapshot,
  );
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
        "block w-full cursor-crosshair bg-[#E4EDF2] select-none dark:bg-[#10161D]",
        className,
      )}
    >
      {/* Muted Architectural Island Landmass */}
      <rect
        x={WORLD_MIN_X + 110}
        y={WORLD_MIN_Y + 110}
        width={WORLD_WIDTH - 220}
        height={WORLD_HEIGHT - 220}
        rx="180"
        className="fill-[#ECF1EC] stroke-[#CFD9D2] dark:fill-[#171E1C] dark:stroke-[#24302C]"
        strokeWidth="36"
      />

      {/* Quiet SE Palm Park Coastal Meadow Tint */}
      <rect
        x="3780"
        y="2720"
        width="1120"
        height="720"
        rx="60"
        className="fill-[#DCE7DD] dark:fill-[#1D2923]"
      />

      {/* Road Network (Outer Coastal Loop + Downtown Boulevards + Inner Avenues) */}
      <g className="fill-[#D5DCE3] dark:fill-[#262C34]">
        <rect x={ex.westLeft} y={ex.northTop} width={ex.eastRight - ex.westLeft} height={expressW} rx="24" />
        <rect x={ex.westLeft} y={ex.southTop} width={ex.eastRight - ex.westLeft} height={expressW} rx="24" />
        <rect x={ex.westLeft} y={ex.northBottom} width={expressW} height={ex.southTop - ex.northBottom} />
        <rect x={ex.eastLeft} y={ex.northBottom} width={expressW} height={ex.southTop - ex.northBottom} />
        <rect x={ex.westRight} y={rl.northRingTop} width={ex.eastLeft - ex.westRight} height={blvdW} />
        <rect x={ex.westRight} y={rl.southRingTop} width={ex.eastLeft - ex.westRight} height={blvdW} />
        <rect x={ex.nwLinkLeft} y={ex.northBottom} width={ex.nwLinkRight - ex.nwLinkLeft} height={rl.northRingTop - ex.northBottom} />
        <rect x={ex.neLinkLeft} y={ex.northBottom} width={ex.neLinkRight - ex.neLinkLeft} height={rl.northRingTop - ex.northBottom} />
        <rect x={ex.southBridgeLeft} y={rl.southRingBottom} width={ex.southBridgeRight - ex.southBridgeLeft} height={ex.southTop - rl.southRingBottom} />
        <rect x={rl.westPerimLeft} y={rl.northRingBottom} width={blvdW} height={rl.southRingTop - rl.northRingBottom} />
        <rect x={rl.eastPerimLeft} y={rl.northRingBottom} width={blvdW} height={rl.southRingTop - rl.northRingBottom} />
        <rect x={rl.westInnerLeft} y={rl.northRingBottom} width={innerW} height={rl.southRingTop - rl.northRingBottom} />
        <rect x={rl.eastInnerLeft} y={rl.northRingBottom} width={innerW} height={rl.southRingTop - rl.northRingBottom} />
      </g>

      {/* Hairline Road Centerlines */}
      <g className="stroke-white/65 dark:stroke-white/12" strokeWidth="14">
        <line x1={ex.westCenter} y1={ex.northCenter} x2={ex.eastCenter} y2={ex.northCenter} />
        <line x1={ex.westCenter} y1={ex.southCenter} x2={ex.eastCenter} y2={ex.southCenter} />
        <line x1={rl.westPerimCenter} y1={rl.northRingCenter} x2={rl.eastPerimCenter} y2={rl.northRingCenter} />
        <line x1={rl.westPerimCenter} y1={rl.southRingCenter} x2={rl.eastPerimCenter} y2={rl.southRingCenter} />
      </g>

      {/* Outer Circuit & Widened Sports Footprints (1:1 Matched to 3D Arenas!) */}
      <path
        d={KART_MAP_PATH}
        fill="none"
        className="stroke-[#B7C2CE] dark:stroke-[#2F3744]"
        strokeWidth="248"
        strokeLinejoin="round"
      />
      <path
        d={KART_MAP_PATH}
        fill="none"
        className="stroke-white/55 dark:stroke-white/12"
        strokeWidth="18"
        strokeLinejoin="round"
      />

      {/* Full-Slot Sports Complex Decks (1:1 Matched to NW Badminton & SE Pickleball Complexes!) */}
      <rect
        x={BADMINTON_COURT_POS.x - 432}
        y={BADMINTON_COURT_POS.y - 1010}
        width="864"
        height="1544"
        rx="44"
        className="fill-[#D6DFDB] dark:fill-[#1D262B]"
      />
      <rect
        x={PICKLEBALL_COURT_POS.x - 564}
        y={PICKLEBALL_COURT_POS.y - 412}
        width="1248"
        height="824"
        rx="44"
        className="fill-[#D8DFEA] dark:fill-[#1D2430]"
      />

      <rect
        x={BADMINTON_COURT_POS.x - 328}
        y={BADMINTON_COURT_POS.y - 460}
        width="656"
        height="920"
        rx="44"
        className="fill-[#79B491] stroke-white/75 dark:fill-[#26533D] dark:stroke-white/25"
        strokeWidth="22"
      />
      <rect
        x={PICKLEBALL_COURT_POS.x - 328}
        y={PICKLEBALL_COURT_POS.y - 392}
        width="656"
        height="784"
        rx="44"
        className="fill-[#7FAAD0] stroke-white/75 dark:fill-[#294A68] dark:stroke-white/25"
        strokeWidth="22"
      />
      <rect
        x={FPS_COMPOUND_POS.x - 240}
        y={FPS_COMPOUND_POS.y - 280}
        width="480"
        height="560"
        rx="36"
        className="fill-[#D6B982] stroke-amber-600/75 dark:fill-[#5E4A26] dark:stroke-amber-400/55"
        strokeWidth="22"
      />
      <rect
        x={PETRO_STATION_POS.x - 270}
        y={PETRO_STATION_POS.y - 150}
        width="540"
        height="300"
        rx="36"
        className="fill-[#D6DFEB] stroke-[#9EB4CE] dark:fill-[#252D3A] dark:stroke-[#3B495E]"
        strokeWidth="20"
      />

      {/* OJT Studio + Playroom Wing */}
      <rect
        x={OFFICE_LEFT}
        y={OFFICE_TOP}
        width={OFFICE_RIGHT - OFFICE_LEFT}
        height={OFFICE_BOTTOM - OFFICE_TOP}
        rx="36"
        className="fill-white stroke-[#CBD5E1] dark:fill-[#22242A] dark:stroke-[#3A3E48]"
        strokeWidth="28"
      />
      <rect
        x={PLAYROOM_LEFT}
        y={PLAYROOM_TOP}
        width={PLAYROOM_RIGHT - PLAYROOM_LEFT}
        height={PLAYROOM_BOTTOM - PLAYROOM_TOP}
        rx="28"
        className="fill-[#ECEBF7] stroke-[#C7C4E6] dark:fill-[#28273A] dark:stroke-[#454363]"
        strokeWidth="22"
      />

      {/* Four Town Shops — Muted Tonal Footprints */}
      <rect x={gym.x - 165} y={gym.y - 128} width="330" height="256" rx="30" className="fill-[#E5C58A] stroke-[#C9A25B] dark:fill-[#4C3F28] dark:stroke-[#78613A]" strokeWidth="18" />
      <rect x={sev.x - 165} y={sev.y - 128} width="330" height="256" rx="30" className="fill-[#E7B596] stroke-[#C98F6A] dark:fill-[#4D3427] dark:stroke-[#7A513C]" strokeWidth="18" />
      <rect x={jab.x - 170} y={jab.y - 134} width="340" height="268" rx="30" className="fill-[#E5A4A4] stroke-[#C77979] dark:fill-[#4F292B] dark:stroke-[#7E4043]" strokeWidth="18" />
      <rect x={sb.x - 170} y={sb.y - 134} width="340" height="268" rx="30" className="fill-[#9DC7B1] stroke-[#6FA189] dark:fill-[#224234] dark:stroke-[#386B55]" strokeWidth="18" />

      {/* Bayan Terminal, Full-Court Basketball, Wishing Pond & Campfire */}
      <rect x={JEEPNEY_TERMINAL_POS.x - 185} y="1320" width="370" height="860" rx="30" className="fill-[#B7CBE0] stroke-[#8FAAC7] dark:fill-[#243447] dark:stroke-[#3A526E]" strokeWidth="18" />
      <rect x={BASKETBALL_COURT_POS.x - 172} y={BASKETBALL_COURT_POS.y - 180} width="344" height="480" rx="30" className="fill-[#D6B08E] stroke-[#B78962] dark:fill-[#493626] dark:stroke-[#73543A]" strokeWidth="18" />
      <circle cx={WISHING_POND_POS.x} cy={WISHING_POND_POS.y} r="94" className="fill-[#8AC2DC] stroke-white/75 dark:fill-[#2B5D75] dark:stroke-white/25" strokeWidth="18" />
      <circle cx={CAMPFIRE_POS.x} cy={CAMPFIRE_POS.y} r="68" className="fill-[#DF9E74] dark:fill-[#7A4B2E]" />
      <rect x={PERYA_CORNER_POS.x - 68} y={PERYA_CORNER_POS.y - 54} width="136" height="108" rx="18" className="fill-[#F59E0B] stroke-[#DC2626]" strokeWidth="16" />

      {/* Live Delivery Waypoint Route & Pulsing Beacon Pin */}
      {deliveryWp ? (
        <g className="pointer-events-none">
          <line
            x1={playerPos.x}
            y1={playerPos.y}
            x2={deliveryWp.wx}
            y2={deliveryWp.wy}
            stroke={deliveryWp.phase === "pickup" ? "#F59E0B" : "#10B981"}
            strokeWidth="42"
            strokeDasharray="110 80"
            strokeLinecap="round"
            opacity="0.78"
          />
          <circle
            cx={deliveryWp.wx}
            cy={deliveryWp.wy}
            r="155"
            fill={deliveryWp.phase === "pickup" ? "#F59E0B" : "#10B981"}
            opacity="0.32"
          />
          <circle
            cx={deliveryWp.wx}
            cy={deliveryWp.wy}
            r="84"
            fill={deliveryWp.phase === "pickup" ? "#F59E0B" : "#10B981"}
            stroke="#FFFFFF"
            strokeWidth="26"
          />
        </g>
      ) : null}

      {/* Architectural Labels — Detailed Explore Map Only (Zero Text Soup on Compact Mini-Map) */}
      {detailed ? (
        <g className="pointer-events-none font-sans font-semibold tracking-wide fill-slate-700/90 dark:fill-zinc-200/90">
          <text x={TOWN_CENTER_X} y="446" textAnchor="middle" fontSize="148">STUDIO</text>
          <text x={PETRO_STATION_POS.x} y={PETRO_STATION_POS.y + 40} textAnchor="middle" fontSize="118">PETRO</text>
          <text x={KARTING_TRACK_POS.x} y={KARTING_TRACK_POS.y + 42} textAnchor="middle" fontSize="118">KARTING</text>
          <text x={BADMINTON_COURT_POS.x} y={BADMINTON_COURT_POS.y + 34} textAnchor="middle" fontSize="86" className="fill-white">BADMINTON</text>
          <text x={PICKLEBALL_COURT_POS.x} y={PICKLEBALL_COURT_POS.y + 34} textAnchor="middle" fontSize="84" className="fill-white">PICKLEBALL</text>
          <text x={gym.x} y={gym.y + 36} textAnchor="middle" fontSize="102">GYM</text>
          <text x={sev.x} y={sev.y + 36} textAnchor="middle" fontSize="96">7-EV</text>
          <text x={jab.x} y={jab.y + 38} textAnchor="middle" fontSize="100">JABILI</text>
          <text x={sb.x} y={sb.y + 36} textAnchor="middle" fontSize="86">STARSBAK</text>
          <text x={JEEPNEY_TERMINAL_POS.x} y="1780" textAnchor="middle" fontSize="92">BAYAN</text>
          <text x={BASKETBALL_COURT_POS.x} y={BASKETBALL_COURT_POS.y + 88} textAnchor="middle" fontSize="92">COURT</text>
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
