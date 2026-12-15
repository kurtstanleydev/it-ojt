"use client";

import {
  ArrowUpRight,
  Coffee,
  Cpu,
  FileText,
  Leaf,
  Radio,
  ShieldAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getManilaClockParts } from "@/lib/world/sky";
import type {
  WorldMemberSnapshot,
  WorldWorkspaceStats,
} from "@/lib/world/types";

interface WorldTelemetryPanelProps {
  mode: "server-rack" | "coffee-bar";
  isAdmin: boolean;
  stats: WorldWorkspaceStats;
  members: readonly WorldMemberSnapshot[];
  onlineCount: number;
  coffeeCups: number;
  onBrewCoffee: () => void;
  onBrewMatcha?: () => void;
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
  isAdmin,
  stats,
  members,
  onlineCount,
  coffeeCups,
  onBrewCoffee,
  onBrewMatcha,
  onClose,
}: WorldTelemetryPanelProps) {
  const clock = getManilaClockParts();
  const activeInterns = members.filter((m) => m.shiftStatus === "clocked_in");
  const missingToday = members.filter((m) => m.shiftStatus === "offline");

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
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
          <div className="space-y-3.5 overflow-y-auto p-4">
            {isAdmin && stats.pendingReviewCount > 0 ? (
              <Link
                href="/review"
                onClick={onClose}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-amber-700 transition-colors hover:bg-amber-500/15 dark:text-amber-300"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">
                    {stats.pendingReviewCount} photo
                    {stats.pendingReviewCount === 1 ? "" : "s"} awaiting approval
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : null}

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

            {missingToday.length > 0 ? (
              <div className="space-y-1.5">
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Not Clocked In Today ({missingToday.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingToday.map((m) => (
                    <span
                      key={m.id}
                      className="rounded-full border border-border bg-canvas px-2.5 py-0.5 text-xs text-muted-foreground"
                    >
                      {m.firstName}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2 pt-1">
              <Button asChild variant="outline" size="sm" className="h-8 flex-1">
                <Link href="/reports" onClick={onClose}>
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  DTR &amp; Reports
                </Link>
              </Button>
              {isAdmin ? (
                <Button asChild variant="outline" size="sm" className="h-8 flex-1">
                  <Link href="/review" onClick={onClose}>
                    Review Queue
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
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
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={onBrewCoffee} className="h-9">
                  <Coffee className="h-4 w-4" aria-hidden="true" />
                  Brew Espresso
                </Button>
                {onBrewMatcha ? (
                  <Button type="button" variant="outline" size="sm" onClick={onBrewMatcha} className="h-9 border-emerald-500/45 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300">
                    <Leaf className="h-4 w-4" aria-hidden="true" />
                    Damo Matcha
                  </Button>
                ) : null}
              </div>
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
