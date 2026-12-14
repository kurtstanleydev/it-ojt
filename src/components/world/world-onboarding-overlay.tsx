"use client";

import { ArrowRight, Check, Compass, Monitor, Palette, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorldMenuStyleTab } from "@/components/world/world-menu-style-tab";
import type {
  WorldAvatarStyle,
  WorldDeskSlot,
  WorldMemberSnapshot,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldOnboardingOverlayProps {
  workspaceName: string;
  currentUserId: string;
  desks: readonly WorldDeskSlot[];
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  selectedDeskIndex: number;
  selfStyle: WorldAvatarStyle;
  isFirstVisit: boolean;
  onSelectDesk: (deskIndex: number) => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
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
  isFirstVisit,
  onSelectDesk,
  onChangeStyle,
  onComplete,
}: WorldOnboardingOverlayProps) {
  const [step, setStep] = useState<"desk" | "avatar">("desk");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OJT Island arrival setup"
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/48 p-3 backdrop-blur-[2px] sm:p-5"
    >
      <div className="flex max-h-[92dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-canvas px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold tracking-[-0.015em]">
                {isFirstVisit ? `Welcome to ${workspaceName}` : "Desk & Avatar Studio"}
              </h2>
              <p className="font-mono text-[10.5px] text-muted-foreground">
                {step === "desk"
                  ? "Step 1 of 2 · Choose your OJT Studio desk"
                  : "Step 2 of 2 · Customize your 3D intern avatar"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onComplete}
            aria-label="Skip setup and enter island"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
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
            1. Pick Desk (#{String(selectedDeskIndex + 1).padStart(2, "0")})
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
            2. Customize Avatar
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {step === "desk" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
            </div>
          ) : (
            <WorldMenuStyleTab
              selfStyle={selfStyle}
              onChangeStyle={onChangeStyle}
              previewHeightClass="h-44"
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-canvas px-4 py-3">
          {step === "desk" ? (
            <>
              <button
                type="button"
                onClick={onComplete}
                className="font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Enter right away
              </button>
              <Button
                type="button"
                size="sm"
                onClick={() => setStep("avatar")}
                className="h-9 gap-1.5 px-4 font-mono text-xs font-semibold"
              >
                Next: Customize Avatar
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
                Back to Desks
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={onComplete}
                className="h-9 gap-1.5 px-4 font-mono text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Enter OJT Island
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
