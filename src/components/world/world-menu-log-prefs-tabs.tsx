"use client";

import { useState } from "react";
import { WorldMenuControlsSection } from "@/components/world/world-menu-controls-section";
import { WorldMenuGraphicsSection } from "@/components/world/world-menu-graphics-section";
import { WorldMenuShortcutsSection } from "@/components/world/world-menu-shortcuts-section";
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

export type WorldSettingsSubTab = "graphics" | "display" | "controls" | "shortcuts";

const SETTINGS_CATEGORIES: ReadonlyArray<{
  id: WorldSettingsSubTab;
  label: string;
}> = [
  { id: "graphics", label: "Graphics" },
  { id: "display", label: "World & Audio" },
  { id: "controls", label: "Touch HUD" },
  { id: "shortcuts", label: "Shortcuts" },
];

const SKY_OPTIONS: ReadonlyArray<{ id: WorldSkyMood; label: string }> = [
  { id: "live", label: "Live" },
  { id: "dawn", label: "Dawn" },
  { id: "day", label: "Day" },
  { id: "uwian", label: "Sunset" },
  { id: "night", label: "Night" },
];

const CAMERA_OPTIONS: ReadonlyArray<{ id: WorldCameraMode; label: string }> = [
  { id: "follow", label: "Follow" },
  { id: "close", label: "Close" },
  { id: "first-person", label: "1st" },
  { id: "orbit", label: "Orbit" },
];

const SOUND_OPTIONS: ReadonlyArray<{ id: WorldSoundscape; label: string }> = [
  { id: "off", label: "Off" },
  { id: "rain", label: "Rain" },
  { id: "campfire", label: "Fire" },
  { id: "lofi", label: "Lo-Fi" },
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

function ToggleRow({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <span className="text-[13px] font-medium text-foreground">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onClick}
        className={cn(
          "inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          checked ? "bg-primary" : "bg-subtle ring-1 ring-inset ring-border",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ease-[var(--ease-out)]",
            checked ? "translate-x-4" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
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
    <div className="space-y-5">
      {/* Quiet Swiss Underline Category Strip */}
      <div
        role="tablist"
        aria-label="Settings categories"
        className="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-border sm:gap-5"
      >
        {SETTINGS_CATEGORIES.map(({ id, label }) => {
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
                "relative flex min-h-[40px] shrink-0 items-center pb-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:text-foreground sm:min-h-0 sm:pb-2.5",
                active
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{label}</span>
                {showDot ? (
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                ) : null}
              </span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-primary"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* 1. Graphics */}
      {subTab === "graphics" ? (
        <WorldMenuGraphicsSection
          renderSettings={renderSettings}
          hasUnsavedRenderChanges={hasUnsavedRenderChanges}
          renderSaveStatus={renderSaveStatus}
          detectedGraphics={detectedGraphics}
          onChangeRenderSettings={onChangeRenderSettings}
          onSaveRenderSettings={onSaveRenderSettings}
          onRevertRenderSettings={onRevertRenderSettings}
        />
      ) : null}

      {/* 2. World & Audio */}
      {subTab === "display" ? (
        <div className="max-w-xl divide-y divide-border/70">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1">
            <span className="text-[13px] font-medium text-foreground">
              Camera view
            </span>
            <div
              role="group"
              aria-label="Camera perspective"
              className="grid w-full grid-cols-4 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[240px]"
            >
              {CAMERA_OPTIONS.map(({ id, label }) => {
                const active = cameraMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCamera(id)}
                    className={cn(
                      "h-9 rounded-md text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                      active
                        ? "seg-active font-semibold text-foreground"
                        : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <span className="text-[13px] font-medium text-foreground">
              Sky &amp; time
            </span>
            <div
              role="group"
              aria-label="Sky and time of day"
              className="grid w-full grid-cols-5 gap-1 rounded-lg bg-subtle/85 p-1 sm:max-w-[300px]"
            >
              {SKY_OPTIONS.map(({ id, label }) => {
                const active = skyMood === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSkyMood(id)}
                    className={cn(
                      "h-9 rounded-md text-[11.5px] transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                      active
                        ? "seg-active font-semibold text-foreground"
                        : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <span className="text-[13px] font-medium text-foreground">
              Ambient sound
            </span>
            <div
              role="group"
              aria-label="Ambient soundscape"
              className="grid w-full grid-cols-4 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[240px]"
            >
              {SOUND_OPTIONS.map(({ id, label }) => {
                const active = soundscape === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSoundscape(id)}
                    className={cn(
                      "h-9 rounded-md text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                      active
                        ? "seg-active font-semibold text-foreground"
                        : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {onToggleFullView ? (
            <ToggleRow
              label="Full-screen view"
              checked={isFullView}
              onClick={onToggleFullView}
            />
          ) : null}

          {onToggleLandscapeView ? (
            <div className="[@media(hover:hover)_and_(pointer:fine)]:hidden">
              <ToggleRow
                label="Landscape mode"
                checked={isLandscapeMode}
                onClick={onToggleLandscapeView}
              />
            </div>
          ) : null}

          {onOpenOnboarding ? (
            <div className="flex items-center justify-between gap-4 py-3.5">
              <span className="text-[13px] font-medium text-foreground">
                Desk &amp; arrival
              </span>
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex h-8 items-center rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-colors active:scale-[0.97] hover:bg-subtle"
              >
                Change desk
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 3. Touch HUD */}
      {subTab === "controls" ? (
        <WorldMenuControlsSection
          controlSettings={controlSettings}
          controlSaveStatus={controlSaveStatus}
          onChangeControlSettings={(next) => onChangeControlSettings?.(next)}
          onResetControlSettings={() => onResetControlSettings?.()}
          onOpenLayoutEditor={onOpenControlsEditor}
        />
      ) : null}

      {/* 4. Shortcuts */}
      {subTab === "shortcuts" ? <WorldMenuShortcutsSection /> : null}
    </div>
  );
}
