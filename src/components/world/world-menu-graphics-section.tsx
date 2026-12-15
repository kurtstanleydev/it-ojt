"use client";

import { Check, Cpu, RotateCcw, Save } from "lucide-react";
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
    <section className="space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Graphics &amp; Performance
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

      {/* Explicit Save Graphics Settings Bar */}
      {onSaveRenderSettings ? (
        <div className="flex items-center gap-1.5 pt-0.5">
          {hasUnsavedRenderChanges && onRevertRenderSettings ? (
            <button
              type="button"
              onClick={onRevertRenderSettings}
              aria-label="Reset unsaved graphics changes"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-border bg-canvas px-2.5 font-mono text-[11px] font-medium text-muted-foreground transition-colors active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onSaveRenderSettings}
            disabled={renderSaveStatus === "saving"}
            className={cn(
              "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 font-mono text-[11px] font-semibold transition-colors active:scale-[0.98]",
              renderSaveStatus === "saved" && !hasUnsavedRenderChanges
                ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                : hasUnsavedRenderChanges
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
            )}
          >
            {renderSaveStatus === "saved" && !hasUnsavedRenderChanges ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Graphics Saved</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {renderSaveStatus === "saving"
                    ? "Saving..."
                    : hasUnsavedRenderChanges
                      ? "Save Graphics Settings"
                      : "Save Settings"}
                </span>
              </>
            )}
          </button>
        </div>
      ) : null}
    </section>
  );
}
