"use client";

import { ArrowRight, Check, Compass, Cpu, Monitor, Palette, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorldMenuStyleTab } from "@/components/world/world-menu-style-tab";
import {
  getWorldUiFxProfile,
  isLowQuality,
  WORLD_QUALITY_TIERS,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
import type {
  WorldAvatarStyle,
  WorldDeskSlot,
  WorldMemberSnapshot,
  WorldRenderSettings,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldOnboardingOverlayProps {
  workspaceName: string;
  currentUserId: string;
  desks: readonly WorldDeskSlot[];
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  selectedDeskIndex: number;
  selfStyle: WorldAvatarStyle;
  renderSettings: WorldRenderSettings;
  detectedGraphics?: DetectedGraphicsProfile | null;
  isCompactLandscape?: boolean;
  isFirstVisit: boolean;
  onSelectDesk: (deskIndex: number) => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onComplete: () => void;
}

const DESK_ZONE_NAMES: Record<number, string> = {
  0: "North Row · Window West",
  1: "North Row · Center Hub",
  2: "North Row · Expedition East",
  3: "West Squad · Left",
  4: "West Squad · Right",
  5: "East Squad · Left",
  6: "East Squad · Right",
  7: "North West Corner",
  8: "South West Lounge",
  9: "South East Lounge",
  10: "Server Ops Wing",
  11: "Standup Corner",
};

export function WorldOnboardingOverlay({
  workspaceName,
  currentUserId,
  desks,
  memberById,
  selectedDeskIndex,
  selfStyle,
  renderSettings,
  detectedGraphics = null,
  isCompactLandscape = false,
  isFirstVisit,
  onSelectDesk,
  onChangeStyle,
  onChangeRenderSettings,
  onComplete,
}: WorldOnboardingOverlayProps) {
  const [step, setStep] = useState<"desk" | "avatar">("desk");
  const isPotato = renderSettings.quality === "potato";
  const uiFx = getWorldUiFxProfile(renderSettings.quality);
  const tierLabel =
    WORLD_QUALITY_TIERS.find((t) => t.id === renderSettings.quality)?.label ??
    "Balanced";

  function handleTogglePotato() {
    if (isPotato) {
      const nextQ = detectedGraphics?.quality ?? "balanced";
      const target = nextQ === "potato" ? "eco" : nextQ;
      onChangeRenderSettings({
        ...renderSettings,
        quality: target,
        fpsCap: 60,
        autoQuality: false,
      });
    } else {
      onChangeRenderSettings({
        ...renderSettings,
        quality: "potato",
        fpsCap: 30,
        autoQuality: false,
      });
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OJT Island arrival setup"
      className={cn("absolute inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5", uiFx.scrimClass)}
    >
      <div
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]",
          isCompactLandscape
            ? "h-[96dvh] max-w-[740px] rounded-xl"
            : "h-[min(90dvh,680px)] max-w-[640px]",
        )}
      >
        {/* Header */}
        <div className={cn("flex shrink-0 items-center justify-between gap-2 border-b border-border bg-canvas px-3.5 sm:px-4", isCompactLandscape ? "py-1.5" : "py-2.5")}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold tracking-[-0.015em]">
                {isFirstVisit ? `Welcome to ${workspaceName}` : "Desk & Avatar Studio"}
              </h2>
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                {step === "desk"
                  ? "Step 1 of 2 · Choose your OJT Studio desk"
                  : "Step 2 of 2 · Customize your 3D intern avatar"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePotato}
              title="Toggle Potato Mode for older hardware"
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-full border px-2 font-mono text-[10px] font-semibold transition-colors",
                isPotato
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-border bg-surface text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              <Cpu className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{isPotato ? "Potato ON" : tierLabel}</span>
            </button>

            <button
              type="button"
              onClick={onComplete}
              aria-label="Skip setup and enter island"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2-Step Segmented Switcher */}
        <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-border bg-subtle/60 p-1.5">
          <button
            type="button"
            onClick={() => setStep("desk")}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors",
              step === "desk"
                ? "seg-active text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Monitor className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>1. Desk (#{String(selectedDeskIndex + 1).padStart(2, "0")})</span>
          </button>
          <button
            type="button"
            onClick={() => setStep("avatar")}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors",
              step === "avatar"
                ? "seg-active text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Palette className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>2. Avatar</span>
          </button>
        </div>

        {/* Body (pinned 3D preview on Avatar step!) */}
        <div
          className={cn(
            "min-h-0 flex-1 p-3 sm:p-4",
            step === "avatar"
              ? "flex flex-col overflow-hidden"
              : "overflow-y-auto overscroll-contain",
          )}
        >
          {step === "desk" ? (
            <div className={cn("grid gap-2", isCompactLandscape ? "grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
              {desks.map((desk) => {
                const occupant = desk.memberId ? memberById.get(desk.memberId) : null;
                const isMine = desk.index === selectedDeskIndex;
                const isTakenByOther = Boolean(
                  occupant && occupant.id !== currentUserId,
                );
                return (
                  <button
                    key={desk.index}
                    type="button"
                    disabled={isTakenByOther}
                    onClick={() => onSelectDesk(desk.index)}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all active:scale-[0.98]",
                      isMine
                        ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                        : isTakenByOther
                          ? "cursor-not-allowed border-border/60 bg-subtle/50 opacity-65"
                          : "border-border bg-canvas hover:border-primary/50 hover:bg-subtle/60",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-foreground tabular-nums">
                        Desk #{String(desk.index + 1).padStart(2, "0")}
                      </span>
                      {isMine ? (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                      ) : isTakenByOther ? (
                        <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[9px] font-semibold text-muted-foreground">
                          Taken
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Open
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11px] font-medium text-muted-foreground">
                      {isTakenByOther && occupant
                        ? occupant.firstName
                        : (DESK_ZONE_NAMES[desk.index] ?? `Station ${desk.index + 1}`)}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <WorldMenuStyleTab
              selfStyle={selfStyle}
              onChangeStyle={onChangeStyle}
              layout={isCompactLandscape ? "split" : "stacked"}
              previewHeightClass="h-36 sm:h-44"
              lowPowerPreview={isLowQuality(renderSettings.quality)}
            />
          )}
        </div>

        {/* Footer */}
        <div className={cn("flex shrink-0 items-center justify-between gap-2 border-t border-border bg-canvas px-3.5 sm:px-4", isCompactLandscape ? "py-1.5" : "py-2.5")}>
          {step === "desk" ? (
            <>
              <button
                type="button"
                onClick={onComplete}
                className="font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Skip for now
              </button>
              <Button
                type="button"
                size="sm"
                onClick={() => setStep("avatar")}
                className="h-9 gap-1.5 px-4 font-mono text-xs font-semibold"
              >
                Next: Avatar
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep("desk")}
                className="h-9 px-3 font-mono text-xs"
              >
                Back
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={onComplete}
                className="h-9 gap-1.5 px-4 font-mono text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Enter Island
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
