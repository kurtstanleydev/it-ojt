"use client";

import {
  Clock,
  CloudRain,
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
import { WorldMenuGraphicsSection } from "@/components/world/world-menu-graphics-section";
import type { DetectedGraphicsProfile } from "@/lib/world/graphics-profile";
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
  hasUnsavedRenderChanges?: boolean;
  renderSaveStatus?: "idle" | "saving" | "saved";
  detectedGraphics?: DetectedGraphicsProfile | null;
  isFullView?: boolean;
  isLandscapeMode?: boolean;
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onSaveRenderSettings?: () => void;
  onRevertRenderSettings?: () => void;
  onToggleFullView?: () => void;
  onToggleLandscapeView?: () => void;
}

export function WorldMenuPrefsTab({
  skyMood,
  cameraMode,
  soundscape,
  renderSettings,
  hasUnsavedRenderChanges = false,
  renderSaveStatus = "idle",
  detectedGraphics = null,
  isFullView = false,
  isLandscapeMode = false,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onChangeRenderSettings,
  onSaveRenderSettings,
  onRevertRenderSettings,
  onToggleFullView,
  onToggleLandscapeView,
}: WorldMenuPrefsTabProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Left Column: Graphics & Persistence */}
      <div>
        <WorldMenuGraphicsSection
          renderSettings={renderSettings}
          hasUnsavedRenderChanges={hasUnsavedRenderChanges}
          renderSaveStatus={renderSaveStatus}
          detectedGraphics={detectedGraphics}
          onChangeRenderSettings={onChangeRenderSettings}
          onSaveRenderSettings={onSaveRenderSettings}
          onRevertRenderSettings={onRevertRenderSettings}
        />
      </div>

      {/* Right Column: Display, Atmosphere & Controls */}
      <div className="space-y-4">
        {onToggleFullView || onToggleLandscapeView ? (
          <section className="space-y-1.5">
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
        <section className="hidden space-y-1.5 border-t border-border/80 pt-3 [@media(hover:hover)_and_(pointer:fine)]:block">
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
    </div>
  );
}
