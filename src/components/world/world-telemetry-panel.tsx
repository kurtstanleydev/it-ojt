"use client";

import { Coffee, Cpu, Radio, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getManilaClockParts } from "@/lib/world/sky";
import type {
  WorldMemberSnapshot,
  WorldWorkspaceStats,
} from "@/lib/world/types";

interface WorldTelemetryPanelProps {
  mode: "server-rack" | "coffee-bar";
  stats: WorldWorkspaceStats;
  members: readonly WorldMemberSnapshot[];
  onlineCount: number;
  coffeeCups: number;
  onBrewCoffee: () => void;
  onClose: () => void;
}

const COFFEE_LINES = [
  "Espresso pulled. Still doesn't add rendered hours.",
  "3-in-1 iced coffee deployed to production.",
  "Caffeine buffer replenished (+15% ticket patience).",
  "Hot cup poured. Do not spill on the switch.",
] as const;

export function WorldTelemetryPanel({
  mode,
  stats,
  members,
  onlineCount,
  coffeeCups,
  onBrewCoffee,
  onClose,
}: WorldTelemetryPanelProps) {
  const clock = getManilaClockParts();
  const activeInterns = members.filter((m) => m.shiftStatus === "clocked_in");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            {mode === "server-rack" ? (
              <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <Coffee className="h-4 w-4 text-amber-500" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold text-foreground">
              {mode === "server-rack" ? "Server Room Telemetry" : "Office Coffee Bar"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "server-rack" ? (
          <div className="space-y-3.5 p-4">
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="rounded-lg border border-border bg-canvas p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Team Hours
                </p>
                <p className="mt-0.5 text-base font-bold text-primary tabular-nums">
                  {stats.totalTeamHours.toFixed(1)}h
                </p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Approved Docs
                </p>
                <p className="mt-0.5 text-base font-bold text-foreground tabular-nums">
                  {stats.approvedDocsCount}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Clocked In Today
                </p>
                <p className="mt-0.5 text-base font-bold text-status-success tabular-nums">
                  {stats.clockedInTodayCount}/{members.length}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Online In World
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-foreground tabular-nums">
                  <Radio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  {onlineCount}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-canvas px-3 py-2.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Manila Clock</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {clock.formatted}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-muted-foreground">Shift Countdown</span>
                <span className="font-semibold text-primary tabular-nums">
                  {clock.uwianCountdown}
                </span>
              </div>
            </div>

            {activeInterns.length > 0 ? (
              <div className="space-y-1.5">
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Active On Shift
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeInterns.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {m.firstName}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-canvas p-3.5">
              <div>
                <p className="font-mono text-[10.5px] uppercase text-muted-foreground">
                  Session Cups Brewed
                </p>
                <p className="mt-0.5 font-mono text-2xl font-bold text-foreground tabular-nums">
                  {coffeeCups}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={onBrewCoffee}
                className="h-9"
              >
                <Coffee className="h-4 w-4" aria-hidden="true" />
                Brew Espresso
              </Button>
            </div>

            <p className="font-mono text-xs text-muted-foreground">
              {COFFEE_LINES[coffeeCups % COFFEE_LINES.length]}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
