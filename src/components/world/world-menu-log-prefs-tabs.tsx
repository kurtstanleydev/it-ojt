"use client";

import {
  Activity,
  ClipboardList,
  Clock,
  CloudRain,
  Coffee,
  Eye,
  Flame,
  MessageCircle,
  Moon,
  Music2,
  Smile,
  Sparkles,
  Store,
  Sun,
  Sunrise,
  Sunset,
  UserPlus,
  Video,
  VolumeX,
} from "lucide-react";
import type {
  WorldActivityEntry,
  WorldCameraMode,
  WorldRenderSettings,
  WorldSkyMood,
  WorldSoundscape,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

const ACTIVITY_META: Record<
  WorldActivityEntry["kind"],
  { icon: typeof MessageCircle; tint: string }
> = {
  chat: { icon: MessageCircle, tint: "bg-primary/12 text-primary" },
  join: {
    icon: UserPlus,
    tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  coffee: {
    icon: Coffee,
    tint: "bg-amber-500/14 text-amber-700 dark:text-amber-400",
  },
  emote: {
    icon: Smile,
    tint: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  },
  note: {
    icon: ClipboardList,
    tint: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
  wish: {
    icon: Sparkles,
    tint: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-400",
  },
  shop: {
    icon: Store,
    tint: "bg-orange-500/12 text-orange-700 dark:text-orange-400",
  },
};

function formatManilaShortTime(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(timestampMs));
  } catch {
    return "";
  }
}

export function WorldMenuLogTab({
  activity,
}: {
  activity: readonly WorldActivityEntry[];
}) {
  if (activity.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-canvas px-4 py-10 text-center">
        <Activity
          className="h-5 w-5 text-muted-foreground/60"
          aria-hidden="true"
        />
        <p className="mt-2 text-xs font-medium text-foreground">
          No room updates yet
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {activity.map((item) => {
        const meta = ACTIVITY_META[item.kind] ?? ACTIVITY_META.chat;
        const Icon = meta.icon;
        const timeLabel = formatManilaShortTime(item.timestampMs);
        return (
          <div
            key={item.id}
            className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-canvas px-2.5 py-2"
          >
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                meta.tint,
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-snug text-foreground">
                <span className="font-semibold">{item.authorName}</span>{" "}
                <span className="text-muted-foreground">{item.text}</span>
              </p>
              {timeLabel ? (
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/80 tabular-nums">
                  {timeLabel}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SKY_OPTIONS: ReadonlyArray<{
  id: WorldSkyMood;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "live", label: "Live", icon: Clock },
  { id: "dawn", label: "Dawn", icon: Sunrise },
  { id: "day", label: "Day", icon: Sun },
  { id: "uwian", label: "Sunset", icon: Sunset },
  { id: "night", label: "Night", icon: Moon },
];

const CAMERA_OPTIONS: ReadonlyArray<{
  id: WorldCameraMode;
  label: string;
  icon: typeof Video;
}> = [
  { id: "follow", label: "Follow", icon: Video },
  { id: "close", label: "Close", icon: Video },
  { id: "first-person", label: "1st", icon: Eye },
  { id: "orbit", label: "Orbit", icon: Video },
];

const SOUND_OPTIONS: ReadonlyArray<{
  id: WorldSoundscape;
  label: string;
  icon: typeof VolumeX;
}> = [
  { id: "off", label: "Off", icon: VolumeX },
  { id: "rain", label: "Rain", icon: CloudRain },
  { id: "campfire", label: "Fire", icon: Flame },
  { id: "lofi", label: "Lo-Fi", icon: Music2 },
];

const KEYBOARD_HINTS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: "WASD", label: "Walk" },
  { keys: "Shift", label: "Sprint" },
  { keys: "Space", label: "Jump" },
  { keys: "E", label: "Interact" },
  { keys: "V", label: "1st Person" },
  { keys: "/", label: "Chat" },
  { keys: "1–8", label: "Emotes" },
  { keys: "M", label: "Menu" },
];

interface WorldMenuPrefsTabProps {
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  soundscape: WorldSoundscape;
  renderSettings: WorldRenderSettings;
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
}

export function WorldMenuPrefsTab({
  skyMood,
  cameraMode,
  soundscape,
  renderSettings,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onChangeRenderSettings,
}: WorldMenuPrefsTabProps) {
  return (
    <div className="space-y-4">
      {/* Sky */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Sky
        </p>
        <div className="grid grid-cols-5 gap-1 rounded-lg bg-subtle/80 p-1">
          {SKY_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = skyMood === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSkyMood(id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-md py-1.5 font-mono text-[10px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active font-semibold"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("h-3.5 w-3.5", active ? "text-primary" : "")}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Camera */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Camera
        </p>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-subtle/80 p-1">
          {CAMERA_OPTIONS.map(({ id, label }) => {
            const active = cameraMode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCamera(id)}
                className={cn(
                  "h-8 rounded-md font-mono text-[10.5px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active font-semibold"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ambient Audio */}
      <section className="space-y-1.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Soundscape
        </p>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-subtle/80 p-1">
          {SOUND_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = soundscape === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSoundscape(id)}
                className={cn(
                  "flex h-8 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active font-semibold"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("h-3 w-3 shrink-0", active ? "text-primary" : "")}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Graphics & Frame Rate */}
      <section className="space-y-2 border-t border-border/80 pt-3.5">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Performance
        </p>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-subtle/80 p-1">
          {(
            [
              { id: "eco", label: "Eco" },
              { id: "balanced", label: "Balanced" },
              { id: "high", label: "High" },
            ] as const
          ).map(({ id, label }) => {
            const active = renderSettings.quality === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeRenderSettings({ ...renderSettings, quality: id })
                }
                className={cn(
                  "h-8 rounded-md font-mono text-[10.5px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active font-semibold"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-subtle/80 p-1">
          {([30, 60, 120] as const).map((cap) => {
            const active = renderSettings.fpsCap === cap;
            return (
              <button
                key={cap}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeRenderSettings({ ...renderSettings, fpsCap: cap })
                }
                className={cn(
                  "h-8 rounded-md font-mono text-[10.5px] font-medium tabular-nums transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active font-semibold"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {cap} FPS
              </button>
            );
          })}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={renderSettings.showFps}
          onClick={() =>
            onChangeRenderSettings({
              ...renderSettings,
              showFps: !renderSettings.showFps,
            })
          }
          className="flex h-10 w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>FPS Counter</span>
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150",
              renderSettings.showFps ? "bg-primary" : "bg-subtle ring-1 ring-inset ring-border",
            )}
          >
            <span
              className={cn(
                "h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ease-[var(--ease-out)]",
                renderSettings.showFps ? "translate-x-4" : "translate-x-0",
              )}
            />
          </span>
        </button>
      </section>

      {/* Desktop Keyboard Shortcuts Reference */}
      <section className="hidden space-y-1.5 border-t border-border/80 pt-3.5 sm:block">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Controls
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {KEYBOARD_HINTS.map(({ keys, label }) => (
            <div
              key={keys}
              className="flex items-center justify-between rounded-md border border-border/75 bg-canvas px-2 py-1.5"
            >
              <span className="text-[11px] text-muted-foreground">{label}</span>
              <kbd className="rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
