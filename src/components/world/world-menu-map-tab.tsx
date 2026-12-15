"use client";

import {
  Armchair,
  Bus,
  Camera,
  CircleDot,
  ClipboardList,
  Coffee,
  Compass,
  Cpu,
  Dumbbell,
  Flag,
  Flame,
  Fuel,
  Gamepad2,
  Grid3x3,
  Mail,
  MapPin,
  Monitor,
  Pin,
  Sparkles,
  Store,
  Swords,
  Timer,
  Trees,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { WorldCityMapSvg } from "@/components/world/world-city-map-svg";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import {
  BIKER_TAMBAYAN_POS,
  getWorldDistrictName,
  PETRO_STATION_POS,
} from "@/lib/world/layout";
import {
  JABILI_LOGO_IMAGE,
  STARSBAK_LOGO_IMAGE,
} from "@/lib/world/store-experience";
import type { WorldActivePanel, WorldZoneId } from "@/lib/world/types";
import { cn } from "@/lib/utils";

type ExploreFilter = "all" | "play" | "shops" | "studio" | "spots";
type DestinationAction =
  | { kind: "zone"; zoneId: WorldZoneId }
  | { kind: "panel"; panel: WorldActivePanel }
  | { kind: "point"; x: number; y: number };

interface DestinationSpec {
  id: string;
  label: string;
  subtitle: string;
  category: Exclude<ExploreFilter, "all">;
  icon: typeof Store;
  logo?: string;
  tint: string;
  action: DestinationAction;
}

const FILTER_OPTIONS: ReadonlyArray<{ id: ExploreFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "play", label: "Play" },
  { id: "shops", label: "Shops" },
  { id: "studio", label: "Studio" },
  { id: "spots", label: "Spots" },
];

const EXPLORE_DESTINATIONS: readonly DestinationSpec[] = [
  { id: "playroom-uno", label: "UNO Table", subtitle: "Studio Playroom", category: "play", icon: Gamepad2, tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400", action: { kind: "zone", zoneId: "playroom-uno" } },
  { id: "playroom-ttt", label: "Tic-Tac-Toe", subtitle: "Studio Playroom", category: "play", icon: Grid3x3, tint: "bg-rose-500/12 text-rose-600 dark:text-rose-400", action: { kind: "zone", zoneId: "playroom-ttt" } },
  { id: "basketball-court", label: "Basketball Court", subtitle: "1v1–3v3 & Kuroko", category: "play", icon: CircleDot, tint: "bg-amber-500/12 text-amber-700 dark:text-amber-400", action: { kind: "zone", zoneId: "basketball-court" } },
  { id: "badminton-court", label: "Badminton Court", subtitle: "NW Meadow · Bot & PvP", category: "play", icon: Sparkles, tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400", action: { kind: "zone", zoneId: "badminton-court" } },
  { id: "pickleball-court", label: "Pickleball Club", subtitle: "SE Meadow · Kitchen Rules", category: "play", icon: Sparkles, tint: "bg-pink-500/12 text-pink-600 dark:text-pink-400", action: { kind: "zone", zoneId: "pickleball-court" } },
  { id: "karting-court", label: "Karting Circuit", subtitle: "West Meadow · 3-Lap GP", category: "play", icon: Flag, tint: "bg-red-500/12 text-red-600 dark:text-red-400", action: { kind: "zone", zoneId: "karting-court" } },
  { id: "boxing-ring", label: "Boxing Ring", subtitle: "Inside Moby Gym", category: "play", icon: Swords, tint: "bg-red-500/12 text-red-600 dark:text-red-400", action: { kind: "zone", zoneId: "gym" } },
  { id: "jabili", label: "Jabili", subtitle: "SW Boulevard", category: "shops", icon: UtensilsCrossed, logo: JABILI_LOGO_IMAGE, tint: "bg-red-500/12 text-red-600 dark:text-red-400", action: { kind: "zone", zoneId: "jabili" } },
  { id: "starsbak", label: "Starsbak", subtitle: "SE District", category: "shops", icon: Coffee, logo: STARSBAK_LOGO_IMAGE, tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400", action: { kind: "zone", zoneId: "starsbak" } },
  { id: "seven-evelyn", label: "Seven Evelyn", subtitle: "NE Corner · 24/7", category: "shops", icon: Store, tint: "bg-orange-500/12 text-orange-600 dark:text-orange-400", action: { kind: "zone", zoneId: "seven-evelyn" } },
  { id: "moby-gym", label: "Moby Gym", subtitle: "NW Corner", category: "shops", icon: Dumbbell, tint: "bg-amber-500/14 text-amber-700 dark:text-amber-400", action: { kind: "zone", zoneId: "gym" } },
  { id: "whiteboard", label: "Daily Standup", subtitle: "OJT Studio", category: "studio", icon: ClipboardList, tint: "bg-primary/12 text-primary", action: { kind: "panel", panel: { kind: "whiteboard" } } },
  { id: "mailbox", label: "Mailbox", subtitle: "Alerts & Reviews", category: "studio", icon: Mail, tint: "bg-primary/12 text-primary", action: { kind: "panel", panel: { kind: "mailbox" } } },
  { id: "corkboard", label: "Team Corkboard", subtitle: "Feed Highlights", category: "studio", icon: Pin, tint: "bg-primary/12 text-primary", action: { kind: "panel", panel: { kind: "corkboard" } } },
  { id: "expedition", label: "486h Map", subtitle: "Cohort Progress", category: "studio", icon: Compass, tint: "bg-primary/12 text-primary", action: { kind: "panel", panel: { kind: "expedition" } } },
  { id: "server-rack", label: "Server Room", subtitle: "Live Telemetry", category: "studio", icon: Cpu, tint: "bg-primary/12 text-primary", action: { kind: "panel", panel: { kind: "server-rack" } } },
  { id: "jeepney-stop", label: "Bayan Terminal", subtitle: "Jeepney & 5 Bikes", category: "spots", icon: Bus, tint: "bg-blue-500/12 text-blue-600 dark:text-blue-400", action: { kind: "zone", zoneId: "jeepney-stop" } },
  { id: "fountain", label: "Wishing Plaza", subtitle: "City Center", category: "spots", icon: Sparkles, tint: "bg-sky-500/12 text-sky-600 dark:text-sky-400", action: { kind: "zone", zoneId: "fountain" } },
  { id: "campfire", label: "Campfire Park", subtitle: "South Meadow", category: "spots", icon: Flame, tint: "bg-orange-500/12 text-orange-600 dark:text-orange-400", action: { kind: "zone", zoneId: "campfire" } },
  { id: "coffee-bar", label: "Office Pantry", subtitle: "OJT Studio", category: "spots", icon: Coffee, tint: "bg-amber-500/12 text-amber-700 dark:text-amber-400", action: { kind: "zone", zoneId: "coffee-bar" } },
  { id: "lounge", label: "Break Lounge", subtitle: "OJT Studio", category: "spots", icon: Armchair, tint: "bg-violet-500/12 text-violet-600 dark:text-violet-400", action: { kind: "zone", zoneId: "lounge" } },
  { id: "petro", label: "Petro-OJT 24/7", subtitle: "North Expressway", category: "spots", icon: Fuel, tint: "bg-blue-500/12 text-blue-600 dark:text-blue-400", action: { kind: "point", x: PETRO_STATION_POS.x, y: PETRO_STATION_POS.y - 45 } },
  { id: "empanada", label: "Ilocos Empanada", subtitle: "North Blvd Promenade", category: "spots", icon: UtensilsCrossed, tint: "bg-orange-500/12 text-orange-600 dark:text-orange-400", action: { kind: "zone", zoneId: "empanada-cart" } },
  { id: "torbetet", label: "Torbetet Cart", subtitle: "Campfire Park", category: "spots", icon: Sparkles, tint: "bg-sky-500/12 text-sky-600 dark:text-sky-400", action: { kind: "zone", zoneId: "sorbetes-cart" } },
  { id: "tambayan", label: "Biker Tambayan", subtitle: "East Marina", category: "spots", icon: Trees, tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400", action: { kind: "point", x: BIKER_TAMBAYAN_POS.x, y: BIKER_TAMBAYAN_POS.y } },
];

interface WorldMenuMapTabProps {
  playerPos: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
  currentUserId: string;
  isAdmin: boolean;
  unreadNotificationsCount: number;
  pendingReviewCount: number;
  focusSecondsLeft: number | null;
  isCompactLandscape?: boolean;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onWalkToPoint?: (wx: number, wy: number) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onOpenOnboarding?: () => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onClose: () => void;
}

function formatTimerCompact(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function WorldMenuMapTab({
  playerPos,
  avatarMarkers,
  currentUserId,
  isAdmin,
  unreadNotificationsCount,
  pendingReviewCount,
  focusSecondsLeft,
  isCompactLandscape = false,
  onWalkToDesk,
  onWalkToZone,
  onWalkToPoint,
  onOpenPanel,
  onOpenOnboarding,
  onToggleFocusTimer,
  onSnapPostcard,
  onClose,
}: WorldMenuMapTabProps) {
  const [filter, setFilter] = useState<ExploreFilter>("all");
  const focusActive = focusSecondsLeft !== null;
  const district = getWorldDistrictName(playerPos.x, playerPos.y);

  const goPoint = (wx: number, wy: number) => {
    if (!onWalkToPoint) return;
    onWalkToPoint(wx, wy);
    onClose();
  };

  const handleSelectDestination = (action: DestinationAction) => {
    if (action.kind === "zone") {
      onWalkToZone(action.zoneId);
      onClose();
      return;
    }
    if (action.kind === "panel") {
      onOpenPanel(action.panel);
      onClose();
      return;
    }
    goPoint(action.x, action.y);
  };

  const visible = EXPLORE_DESTINATIONS.filter((item) => {
    if (item.action.kind === "point" && !onWalkToPoint) return false;
    return filter === "all" || item.category === filter;
  });

  return (
    <div
      className={cn(
        "grid gap-5",
        isCompactLandscape
          ? "grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-3.5"
          : "grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]",
      )}
    >
      {/* Left Column: Clean Interactive City Map + Quiet Quick Actions */}
      <div className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-border bg-canvas">
          <div className="flex items-center justify-between border-b border-border/80 px-3 py-2">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              City Map
            </span>
            <span className="font-mono text-[11px] font-medium text-foreground">
              {district}
            </span>
          </div>
          <WorldCityMapSvg
            playerPos={playerPos}
            avatarMarkers={avatarMarkers}
            detailed
            onSelectPoint={(wx, wy) => goPoint(wx, wy)}
            className={isCompactLandscape ? "h-[168px]" : "h-[200px] sm:h-[250px] lg:h-[290px]"}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              onWalkToDesk(currentUserId);
              onClose();
            }}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-xs font-medium text-foreground transition-colors active:scale-[0.98] hover:bg-subtle"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">My Desk</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleFocusTimer();
              onClose();
            }}
            aria-pressed={focusActive}
            className={cn(
              "flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors active:scale-[0.98]",
              focusActive
                ? "border-emerald-500/45 bg-emerald-500/12 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300"
                : "border-border bg-canvas text-foreground hover:bg-subtle",
            )}
          >
            <Timer
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                focusActive ? "text-emerald-600 dark:text-emerald-400" : "text-primary",
              )}
              aria-hidden="true"
            />
            <span className="truncate">
              {focusActive ? formatTimerCompact(focusSecondsLeft) : "Focus"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSnapPostcard();
              onClose();
            }}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-xs font-medium text-foreground transition-colors active:scale-[0.98] hover:bg-subtle"
          >
            <Camera className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">Postcard</span>
          </button>

          {onOpenOnboarding ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOnboarding();
              }}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-xs font-medium text-foreground transition-colors active:scale-[0.98] hover:bg-subtle"
            >
              <Monitor className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">Setup</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Right Column: Clean Filterable Destinations */}
      <div className="space-y-3">
        <div
          role="group"
          aria-label="Filter destinations"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-lg bg-subtle/80 p-1"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt.id)}
                className={cn(
                  "h-8 flex-1 shrink-0 rounded-md px-2.5 text-xs transition-colors",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {visible.map((item) => {
            const Icon = item.icon;
            const badge =
              item.id === "mailbox"
                ? unreadNotificationsCount
                : item.id === "server-rack" && isAdmin
                  ? pendingReviewCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectDestination(item.action)}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-border/90 bg-canvas px-3 py-2.5 text-left transition-colors active:scale-[0.98] hover:bg-subtle"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {item.logo ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.logo}
                      alt=""
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-full"
                    />
                  ) : (
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        item.tint,
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-medium text-foreground">
                      {item.label}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {item.subtitle}
                    </span>
                  </span>
                </span>
                {badge > 0 ? (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
