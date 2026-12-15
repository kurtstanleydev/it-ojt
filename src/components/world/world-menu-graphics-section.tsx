"use client";

import { Check, RotateCcw } from "lucide-react";
import {
  buildAutoRenderSettings,
  WORLD_QUALITY_TIERS,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
import type { WorldRenderSettings } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldMenuGraphicsSectionProps {
  renderSettings: WorldRenderSettings;
  hasUnsavedRenderChanges?: boolean;
  renderSaveStatus?: "idle" | "saving" | "saved";
  detectedGraphics?: DetectedGraphicsProfile | null;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onSaveRenderSettings?: () => void;
  onRevertRenderSettings?: () => void;
}

function SettingSwitch({
  checked,
  onClick,
  ariaLabel,
}: {
  checked: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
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
  );
}

export function WorldMenuGraphicsSection({
  renderSettings,
  hasUnsavedRenderChanges = false,
  renderSaveStatus = "idle",
  detectedGraphics = null,
  onChangeRenderSettings,
  onSaveRenderSettings,
  onRevertRenderSettings,
}: WorldMenuGraphicsSectionProps) {
  const autoEnabled = Boolean(renderSettings.autoQuality);
  const activeTier =
    WORLD_QUALITY_TIERS.find((t) => t.id === renderSettings.quality) ??
    WORLD_QUALITY_TIERS[2]!;
  const recommendedTier = detectedGraphics
    ? WORLD_QUALITY_TIERS.find((t) => t.id === detectedGraphics.quality)
    : null;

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
    <div className="max-w-xl divide-y divide-border/70">
      {/* Row 1: Auto-Detect Hardware */}
      <div className="flex items-center justify-between gap-4 py-3.5 first:pt-1">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-foreground">
            Auto-detect graphics
          </p>
          {detectedGraphics ? (
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
              {detectedGraphics.gpuLabel}
              {recommendedTier ? ` · Recommended: ${recommendedTier.label}` : ""}
            </p>
          ) : null}
        </div>
        <SettingSwitch
          checked={autoEnabled}
          onClick={handleToggleAuto}
          ariaLabel="Auto-detect graphics quality"
        />
      </div>

      {/* Row 2: Visual Quality Preset */}
      <div className="space-y-2.5 py-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] font-medium text-foreground">Quality</p>
          <span className="font-mono text-[11px] text-muted-foreground">
            {activeTier.shortTag}
          </span>
        </div>

        <div
          role="group"
          aria-label="Graphics quality preset"
          className="grid grid-cols-4 gap-1 rounded-lg bg-subtle/85 p-1"
        >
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
                  "relative flex h-9 items-center justify-center gap-1 rounded-md px-2 text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <span className="truncate">{tier.label}</span>
                {isRec && !active ? (
                  <span
                    title="Recommended for this device"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground">{activeTier.summary}</p>
      </div>

      {/* Row 3: Frame Rate Cap */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <p className="text-[13px] font-medium text-foreground">Frame rate cap</p>
        <div
          role="group"
          aria-label="Frame rate cap"
          className="grid w-full grid-cols-3 gap-1 rounded-lg bg-subtle/85 p-1 sm:w-[210px]"
        >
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
                  "h-9 rounded-md font-mono text-[11px] tabular-nums transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {cap}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 4: FPS Counter */}
      <div className="flex items-center justify-between gap-4 py-3.5">
        <p className="text-[13px] font-medium text-foreground">
          Show FPS counter
        </p>
        <SettingSwitch
          checked={renderSettings.showFps}
          onClick={() =>
            onChangeRenderSettings({
              ...renderSettings,
              showFps: !renderSettings.showFps,
            })
          }
          ariaLabel="Show live FPS counter"
        />
      </div>

      {/* Quiet Save Footer */}
      {onSaveRenderSettings ? (
        <div className="flex items-center justify-between gap-3 pt-4">
          <div className="text-xs text-muted-foreground">
            {hasUnsavedRenderChanges ? (
              <span className="font-medium text-amber-600 dark:text-amber-400">
                Unsaved changes
              </span>
            ) : renderSaveStatus === "saved" ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </span>
            ) : (
              <span>Synced to profile</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasUnsavedRenderChanges && onRevertRenderSettings ? (
              <button
                type="button"
                onClick={onRevertRenderSettings}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-muted-foreground transition-colors active:scale-[0.97] hover:bg-subtle hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Revert</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onSaveRenderSettings}
              disabled={renderSaveStatus === "saving" || !hasUnsavedRenderChanges}
              className={cn(
                "inline-flex h-8 items-center justify-center rounded-lg px-3.5 text-xs font-semibold transition-[transform,opacity,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:cursor-default disabled:opacity-45",
                hasUnsavedRenderChanges
                  ? "bg-primary text-primary-foreground hover:opacity-92"
                  : "border border-border bg-canvas text-foreground",
              )}
            >
              {renderSaveStatus === "saving" ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
