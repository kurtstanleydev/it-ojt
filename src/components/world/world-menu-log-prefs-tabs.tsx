"use client";

import {
  Clock,
  CloudRain,
  Compass,
  Cpu,
  Eye,
  Flame,
  Gamepad2,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Music2,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  Video,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { WorldMenuControlsSection } from "@/components/world/world-menu-controls-section";
import { WorldMenuGraphicsSection } from "@/components/world/world-menu-graphics-section";
import {
  DEFAULT_WORLD_CONTROL_SETTINGS,
  type WorldControlSettings,
} from "@/lib/world/control-settings";
import type { DetectedGraphicsProfile } from "@/lib/world/graphics-profile";
import type {
  WorldCameraMode,
  WorldRenderSettings,
  WorldSkyMood,
  WorldSoundscape,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

export { WorldMenuLogTab } from "@/components/world/world-menu-log-tab";

export type WorldSettingsSubTab = "graphics" | "controls" | "display";

const SETTINGS_SUBTABS: ReadonlyArray<{
  id: WorldSettingsSubTab;
  label: string;
  icon: typeof Cpu;
}> = [
  { id: "graphics", label: "Graphics", icon: Cpu },
  { id: "controls", label: "Controls", icon: Gamepad2 },
  { id: "display", label: "Display & Audio", icon: Monitor },
];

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

interface WorldMenuPrefsTabProps {
  initialSubTab?: WorldSettingsSubTab;
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  soundscape: WorldSoundscape;
  renderSettings: WorldRenderSettings;
  controlSettings?: WorldControlSettings;
  controlSaveStatus?: "idle" | "saving" | "saved";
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
  onChangeControlSettings?: (next: WorldControlSettings) => void;
  onResetControlSettings?: () => void;
  onOpenControlsEditor?: () => void;
  onToggleFullView?: () => void;
  onToggleLandscapeView?: () => void;
  onOpenOnboarding?: () => void;
}

export function WorldMenuPrefsTab({
  initialSubTab = "graphics",
  skyMood,
  cameraMode,
  soundscape,
  renderSettings,
  controlSettings = DEFAULT_WORLD_CONTROL_SETTINGS,
  controlSaveStatus = "idle",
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
  onChangeControlSettings,
  onResetControlSettings,
  onOpenControlsEditor,
  onToggleFullView,
  onToggleLandscapeView,
  onOpenOnboarding,
}: WorldMenuPrefsTabProps) {
  const [subTab, setSubTab] = useState<WorldSettingsSubTab>(initialSubTab);

  return (
    <div className="space-y-4">
      {/* Clean 3-Section Settings Switcher */}
      <div
        role="tablist"
        aria-label="Settings categories"
        className="grid grid-cols-3 gap-1 rounded-xl bg-subtle/85 p-1"
      >
        {SETTINGS_SUBTABS.map(({ id, label, icon: Icon }) => {
          const active = subTab === id;
          const showDot = id === "graphics" && hasUnsavedRenderChanges && !active;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={cn(
                "relative flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 font-mono text-[11px] font-semibold transition-colors active:scale-[0.98]",
                active
                  ? "seg-active text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                className={cn("h-3.5 w-3.5 shrink-0", active ? "text-primary" : "")}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
              {showDot ? (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-500"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* 1. Graphics & Performance */}
      {subTab === "graphics" ? (
        <div className="mx-auto max-w-xl">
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
      ) : null}

      {/* 2. Controls & Analog Stick Customization */}
      {subTab === "controls" ? (
        <WorldMenuControlsSection
          controlSettings={controlSettings}
          controlSaveStatus={controlSaveStatus}
          onChangeControlSettings={(next) => onChangeControlSettings?.(next)}
          onResetControlSettings={() => onResetControlSettings?.()}
          onOpenLayoutEditor={onOpenControlsEditor}
        />
      ) : null}

      {/* 3. Display, Camera, Sky & Soundscape */}
      {subTab === "display" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-4">
            {onToggleFullView || onToggleLandscapeView ? (
              <section className="space-y-1.5">
                <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Viewport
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

            <section className="space-y-1.5">
              <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Camera View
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
            </section>

            {onOpenOnboarding ? (
              <section className="border-t border-border/80 pt-3">
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground hover:bg-subtle active:scale-[0.98]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Desk &amp; Arrival Setup</span>
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Change Desk
                  </span>
                </button>
              </section>
            ) : null}
          </div>

          <div className="space-y-4">
            <section className="space-y-1.5">
              <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Sky &amp; Time of Day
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
            </section>

            <section className="space-y-1.5">
              <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Ambient Soundscape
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
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
