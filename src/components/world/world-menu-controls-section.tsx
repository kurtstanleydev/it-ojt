"use client";

import { Check, Move, RotateCcw } from "lucide-react";
import {
  hasCustomControlOffsets,
  type WorldControlSettings,
  type WorldMotoSteerMode,
} from "@/lib/world/control-settings";
import { cn } from "@/lib/utils";

const SCALE_PRESETS = [
  { val: 0.85, label: "85%" },
  { val: 1, label: "100%" },
  { val: 1.15, label: "115%" },
  { val: 1.25, label: "125%" },
] as const;

const OPACITY_PRESETS = [
  { val: 0.55, label: "55%" },
  { val: 0.75, label: "75%" },
  { val: 0.92, label: "92%" },
  { val: 1, label: "100%" },
] as const;

interface WorldMenuControlsSectionProps {
  controlSettings: WorldControlSettings;
  controlSaveStatus?: "idle" | "saving" | "saved";
  onChangeControlSettings: (next: WorldControlSettings) => void;
  onResetControlSettings: () => void;
  onOpenLayoutEditor?: () => void;
}

export function WorldMenuControlsSection({
  controlSettings,
  controlSaveStatus = "idle",
  onChangeControlSettings,
  onResetControlSettings,
  onOpenLayoutEditor,
}: WorldMenuControlsSectionProps) {
  const customActive = hasCustomControlOffsets(controlSettings);

  function patch(partial: Partial<WorldControlSettings>) {
    onChangeControlSettings({ ...controlSettings, ...partial });
  }

  return (
    <div className="max-w-xl divide-y divide-border/70">
      {/* Row 1: Analog Stick Behavior */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-foreground">Analog stick</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {controlSettings.analogLocked
              ? "Fixed in place on screen."
              : "Centers wherever your thumb touches."}
          </p>
        </div>
        <div
          role="group"
          aria-label="Analog stick mode"
          className="grid w-full grid-cols-2 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[192px]"
        >
          {[
            { locked: true, label: "Locked" },
            { locked: false, label: "Floating" },
          ].map((opt) => {
            const active = controlSettings.analogLocked === opt.locked;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ analogLocked: opt.locked })}
                className={cn(
                  "h-9 rounded-md text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Motorcycle Steering */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <p className="text-[13px] font-medium text-foreground">
          Motorcycle steering
        </p>
        <div
          role="group"
          aria-label="Motorcycle steering style"
          className="grid w-full grid-cols-2 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[192px]"
        >
          {(["buttons", "analog"] as const).map((mode: WorldMotoSteerMode) => {
            const active = controlSettings.motoSteerMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ motoSteerMode: mode })}
                className={cn(
                  "h-9 rounded-md text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {mode === "buttons" ? "Arrows" : "Analog"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 3: Handedness */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <p className="text-[13px] font-medium text-foreground">Handedness</p>
        <div
          role="group"
          aria-label="Control handedness"
          className="grid w-full grid-cols-2 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[192px]"
        >
          {[
            { val: false, label: "Standard" },
            { val: true, label: "Left-handed" },
          ].map((opt) => {
            const active = controlSettings.leftHanded === opt.val;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ leftHanded: opt.val })}
                className={cn(
                  "h-9 rounded-md text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 4: Button Size */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <p className="text-[13px] font-medium text-foreground">Button size</p>
        <div
          role="group"
          aria-label="Touch button size"
          className="grid w-full grid-cols-4 gap-0.5 rounded-lg bg-subtle/85 p-1 sm:w-[228px]"
        >
          {SCALE_PRESETS.map((p) => {
            const active = Math.abs(controlSettings.buttonScale - p.val) < 0.03;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ buttonScale: p.val })}
                className={cn(
                  "h-9 rounded-md font-mono text-[10.5px] tabular-nums transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 5: HUD Opacity */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <p className="text-[13px] font-medium text-foreground">Opacity</p>
        <div
          role="group"
          aria-label="Touch HUD opacity"
          className="grid w-full grid-cols-4 gap-0.5 rounded-lg bg-subtle/85 p-1 sm:w-[228px]"
        >
          {OPACITY_PRESETS.map((p) => {
            const active = Math.abs(controlSettings.controlOpacity - p.val) < 0.05;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ controlOpacity: p.val })}
                className={cn(
                  "h-9 rounded-md font-mono text-[10.5px] tabular-nums transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 6: Layout Editor */}
      {onOpenLayoutEditor ? (
        <div className="flex items-center justify-between gap-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-foreground">
              Button placement
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {customActive ? "Custom positions saved." : "Default touch layout."}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLayoutEditor}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] hover:bg-subtle"
          >
            <Move className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Edit layout</span>
          </button>
        </div>
      ) : null}

      {/* Footer Row: Sync Status + Reset */}
      <div className="flex items-center justify-between gap-3 pt-4">
        <span className="text-xs text-muted-foreground">
          {controlSaveStatus === "saved" ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </span>
          ) : controlSaveStatus === "saving" ? (
            "Saving…"
          ) : (
            "Applies immediately"
          )}
        </span>

        <button
          type="button"
          onClick={onResetControlSettings}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-muted-foreground transition-colors active:scale-[0.97] hover:bg-subtle hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset defaults</span>
        </button>
      </div>
    </div>
  );
}
