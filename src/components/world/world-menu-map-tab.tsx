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
  Flame,
  Gamepad2,
  Grid3x3,
  Mail,
  MapPin,
  Pin,
  Sparkles,
  Store,
  Timer,
  UtensilsCrossed,
} from "lucide-react";
import {
  JABILI_LOGO_IMAGE,
  STARSBAK_LOGO_IMAGE,
} from "@/lib/world/store-experience";
import type { WorldActivePanel, WorldZoneId } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldMenuMapTabProps {
  currentUserId: string;
  isAdmin: boolean;
  unreadNotificationsCount: number;
  pendingReviewCount: number;
  focusSecondsLeft: number | null;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onClose: () => void;
}

const TOWN_SHOPS: ReadonlyArray<{
  id: WorldZoneId;
  label: string;
  icon: typeof Store;
  logo?: string;
  tint: string;
}> = [
  {
    id: "jabili",
    label: "Jabili",
    icon: UtensilsCrossed,
    logo: JABILI_LOGO_IMAGE,
    tint: "bg-red-500/12 text-red-600 dark:text-red-400",
  },
  {
    id: "starsbak",
    label: "Starsbak",
    icon: Coffee,
    logo: STARSBAK_LOGO_IMAGE,
    tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  {
    id: "seven-evelyn",
    label: "Seven Evelyn",
    icon: Store,
    tint: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
  },
  {
    id: "gym",
    label: "Moby Gym",
    icon: Dumbbell,
    tint: "bg-amber-500/14 text-amber-700 dark:text-amber-400",
  },
];

const HANGOUT_SPOTS: ReadonlyArray<{
  id: WorldZoneId;
  label: string;
  icon: typeof Flame;
  tint: string;
}> = [
  {
    id: "coffee-bar",
    label: "Office Pantry",
    icon: Coffee,
    tint: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "lounge",
    label: "Break Lounge",
    icon: Armchair,
    tint: "text-violet-600 dark:text-violet-400",
  },
  {
    id: "playroom-uno",
    label: "UNO Table",
    icon: Gamepad2,
    tint: "text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "playroom-ttt",
    label: "Tic-Tac-Toe",
    icon: Grid3x3,
    tint: "text-rose-600 dark:text-rose-400",
  },
  {
    id: "fountain",
    label: "Wishing Pond",
    icon: Sparkles,
    tint: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "campfire",
    label: "Campfire",
    icon: Flame,
    tint: "text-orange-600 dark:text-orange-400",
  },
  {
    id: "jeepney-stop",
    label: "Jeepney Stop",
    icon: Bus,
    tint: "text-blue-600 dark:text-blue-400",
  },
  {
    id: "basketball-court",
    label: "Half-Court",
    icon: CircleDot,
    tint: "text-amber-600 dark:text-amber-400",
  },
];

function formatTimerCompact(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function WorldMenuMapTab({
  currentUserId,
  isAdmin,
  unreadNotificationsCount,
  pendingReviewCount,
  focusSecondsLeft,
  onWalkToDesk,
  onWalkToZone,
  onOpenPanel,
  onToggleFocusTimer,
  onSnapPostcard,
  onClose,
}: WorldMenuMapTabProps) {
  const focusActive = focusSecondsLeft !== null;

  const officeStations: ReadonlyArray<{
    id: string;
    label: string;
    icon: typeof ClipboardList;
    badge: number;
    action: () => void;
  }> = [
    {
      id: "whiteboard",
      label: "Standup",
      icon: ClipboardList,
      badge: 0,
      action: () => onOpenPanel({ kind: "whiteboard" }),
    },
    {
      id: "mailbox",
      label: "Mailbox",
      icon: Mail,
      badge: unreadNotificationsCount,
      action: () => onOpenPanel({ kind: "mailbox" }),
    },
    {
      id: "corkboard",
      label: "Corkboard",
      icon: Pin,
      badge: 0,
      action: () => onOpenPanel({ kind: "corkboard" }),
    },
    {
      id: "expedition",
      label: "486h Map",
      icon: Compass,
      badge: 0,
      action: () => onOpenPanel({ kind: "expedition" }),
    },
    {
      id: "server-rack",
      label: "Server",
      icon: Cpu,
      badge: isAdmin ? pendingReviewCount : 0,
      action: () => onOpenPanel({ kind: "server-rack" }),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Quick Actions Strip */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => {
            onWalkToDesk(currentUserId);
            onClose();
          }}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2 text-xs font-medium text-foreground transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            "flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            focusActive
              ? "border-emerald-500/45 bg-emerald-500/12 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300"
              : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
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
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2 text-xs font-medium text-foreground transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Camera className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">Postcard</span>
        </button>
      </div>

      {/* Neighborhood Shops */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Town Shops
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {TOWN_SHOPS.map(({ id, label, icon: Icon, logo, tint }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onWalkToZone(id);
                onClose();
              }}
              className="group flex h-11 items-center gap-2.5 rounded-lg border border-border bg-canvas px-2.5 text-left transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/20 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logo}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-full"
                />
              ) : (
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    tint,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              <span className="truncate text-xs font-medium text-foreground">
                {label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Office Stations (Open Panels) */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Office Stations
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {officeStations.map(({ id, label, icon: Icon, badge, action }, idx) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                action();
                onClose();
              }}
              className={cn(
                "flex h-9 items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-2.5 text-left transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                idx === officeStations.length - 1 && officeStations.length % 2 === 1
                  ? "col-span-2"
                  : "",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Icon
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-medium text-foreground">
                  {label}
                </span>
              </span>
              {badge > 0 ? (
                <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9.5px] font-bold text-white tabular-nums">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </section>

      {/* Hangouts & Commons */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Hangouts
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {HANGOUT_SPOTS.map(({ id, label, icon: Icon, tint }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onWalkToZone(id);
                onClose();
              }}
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 text-left transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon className={cn("h-3.5 w-3.5 shrink-0", tint)} aria-hidden="true" />
              <span className="truncate text-xs font-medium text-foreground">
                {label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
