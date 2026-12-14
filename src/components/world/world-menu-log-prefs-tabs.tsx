"use client";

import {
  Check,
  Clock,
  CloudRain,
  Cpu,
  Eye,
  Flame,
  Maximize2,
  Minimize2,
  Moon,
  Music2,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  Video,
  VolumeX,
} from "lucide-react";
import {
  buildAutoRenderSettings,
  WORLD_QUALITY_TIERS,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
import type {
  WorldCameraMode,
  WorldRenderSettings,
  WorldSkyMood,
  WorldSoundscape,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

export { WorldMenuLogTab } from "@/components/world/world-menu-log-tab";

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
  { keys: "WASD", label: "Walk / Ride" },
  { keys: "Shift", label: "Sprint" },
  { keys: "Space", label: "Jump / Drift" },
  { keys: "E", label: "Interact" },
  { keys: "V", label: "1st Person" },
  { keys: "F", label: "Full / Park" },
  { keys: "/", label: "Chat" },
  { keys: "M", label: "Menu" },
];

interface WorldMenuPrefsTabProps {
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  soundscape: WorldSoundscape;
  renderSettings: WorldRenderSettings;
  detectedGraphics?: DetectedGraphicsProfile | null;
  isFullView?: boolean;
  isLandscapeMode?: boolean;
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onToggleFullView?: () => void;
  onToggleLandscapeView?: () => void;
}

export function WorldMenuPrefsTab({
  skyMood,
  cameraMode,
  soundscape,
  renderSettings,
  detectedGraphics = null,
  isFullView = false,
  isLandscapeMode = false,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onChangeRenderSettings,
  onToggleFullView,
  onToggleLandscapeView,
}: WorldMenuPrefsTabProps) {
  const autoEnabled = Boolean(renderSettings.autoQuality);

  function handleToggleAuto() {
    if (!autoEnabled && detectedGraphics) {
      onChangeRenderSettings(
        buildAutoRenderSettings(detectedGraphics, renderSettings.showFps),
      );
      return;
    }
    onChangeRenderSettings({
      ...renderSettings,
      autoQuality: !autoEnabled,
    });
  }

  return (
    <div className="space-y-4">
      {/* Graphics & Device Performance (Top Priority!) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Graphics & Performance
          </p>
          {detectedGraphics ? (
            <span className="truncate font-mono text-[10px] text-muted-foreground">
              {detectedGraphics.gpuLabel}
            </span>
          ) : null}
        </div>

        {/* Auto-Detect Graphics Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={autoEnabled}
          onClick={handleToggleAuto}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-left transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
        >
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Cpu className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Auto-Detect Hardware</span>
            </p>
            {detectedGraphics ? (
              <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                Recommended:{" "}
                {WORLD_QUALITY_TIERS.find((t) => t.id === detectedGraphics.quality)
                  ?.label ?? "Balanced"}{" "}
                ({detectedGraphics.fpsCap} FPS)
              </p>
            ) : null}
          </div>
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150",
              autoEnabled
                ? "bg-primary"
                : "bg-subtle ring-1 ring-inset ring-border",
            )}
          >
            <span
              className={cn(
                "h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ease-[var(--ease-out)]",
                autoEnabled ? "translate-x-4" : "translate-x-0",
              )}
            />
          </span>
        </button>

        {/* 4-Tier Quality Selector Cards (Potato | Eco | Balanced | High) */}
        <div className="grid grid-cols-2 gap-1.5">
          {WORLD_QUALITY_TIERS.map((tier) => {
            const active = renderSettings.quality === tier.id;
            const isRec = detectedGraphics?.quality === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeRenderSettings({
                    ...renderSettings,
                    quality: tier.id,
                    fpsCap:
                      tier.id === "potato"
                        ? 30
                        : renderSettings.fpsCap === 30 && tier.id !== "eco"
                          ? 60
                          : renderSettings.fpsCap,
                    autoQuality: false,
                  })
                }
                className={cn(
                  "flex flex-col rounded-lg border p-2 text-left transition-colors active:scale-[0.98]",
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      active ? "text-primary" : "text-foreground",
                    )}
                  >
                    {tier.label}
                  </span>
                  {active ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : isRec ? (
                    <span className="rounded bg-subtle px-1 py-0.5 font-mono text-[8.5px] font-semibold text-muted-foreground">
                      Best
                    </span>
                  ) : (
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {tier.shortTag}
                    </span>
                  )}
                </div>
                <span className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-muted-foreground">
                  {tier.summary}
                </span>
              </button>
            );
          })}
        </div>

        {/* FPS Cap + Live FPS Counter */}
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
                  "h-8 rounded-md font-mono text-[10.5px] font-medium tabular-nums transition-[transform,color] duration-150 active:scale-[0.96]",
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
          className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
        >
          <span>FPS Counter</span>
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150",
              renderSettings.showFps
                ? "bg-primary"
                : "bg-subtle ring-1 ring-inset ring-border",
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

      {/* Display & Viewport */}
      {onToggleFullView || onToggleLandscapeView ? (
        <section className="space-y-1.5 border-t border-border/80 pt-3">
          <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Display
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {onToggleFullView ? (
              <button
                type="button"
                aria-pressed={isFullView}
                onClick={onToggleFullView}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors active:scale-[0.97]",
                  isFullView
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border bg-canvas text-foreground hover:bg-subtle",
                )}
              >
                {isFullView ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isFullView ? "Exit Full View" : "Full View"}</span>
              </button>
            ) : null}
            {onToggleLandscapeView ? (
              <button
                type="button"
                aria-pressed={isLandscapeMode}
                onClick={onToggleLandscapeView}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors active:scale-[0.97]",
                  isLandscapeMode
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border bg-canvas text-foreground hover:bg-subtle",
                )}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Landscape</span>
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Sky, Camera & Soundscape */}
      <section className="space-y-3 border-t border-border/80 pt-3">
        <div className="space-y-1.5">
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
                    "flex flex-col items-center justify-center gap-0.5 rounded-md py-1.5 font-mono text-[10px] font-medium transition-[transform,color] duration-150 active:scale-[0.96]",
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
        </div>

        <div className="space-y-1.5">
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
                    "h-8 rounded-md font-mono text-[10.5px] font-medium transition-[transform,color] duration-150 active:scale-[0.96]",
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
        </div>

        <div className="space-y-1.5">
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
                    "flex h-8 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-medium transition-[transform,color] duration-150 active:scale-[0.96]",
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
        </div>
      </section>

      {/* Desktop Keyboard Shortcuts */}
      <section className="hidden space-y-1.5 border-t border-border/80 pt-3 sm:block">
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
