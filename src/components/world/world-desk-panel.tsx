"use client";

import {
  Armchair,
  ArrowUpRight,
  Award,
  CalendarDays,
  Clock,
  Hand,
  Monitor,
  X,
} from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { DESK_TIER_LABELS } from "@/lib/world/layout";
import type { WorldMemberSnapshot } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldDeskPanelProps {
  member: WorldMemberSnapshot;
  todayManila: string;
  isSelf: boolean;
  isSitting: boolean;
  onToggleSit: () => void;
  onWave: () => void;
  onClose: () => void;
}

function formatShiftStatus(member: WorldMemberSnapshot): {
  label: string;
  tone: string;
} {
  if (member.shiftStatus === "clocked_in") {
    return {
      label: member.todayTimeIn
        ? `Clocked in since ${member.todayTimeIn}`
        : "Clocked in today",
      tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    };
  }
  if (member.shiftStatus === "completed") {
    return {
      label: `Logged ${member.todayRenderedHours.toFixed(1)}h today`,
      tone: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
    };
  }
  return {
    label: "Not clocked in yet",
    tone: "bg-subtle text-muted-foreground",
  };
}

export function WorldDeskPanel({
  member,
  todayManila,
  isSelf,
  isSitting,
  onToggleSit,
  onWave,
  onClose,
}: WorldDeskPanelProps) {
  const shift = formatShiftStatus(member);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <SettingsAvatar
              name={member.fullName}
              seed={member.id}
              avatarUrl={member.avatarUrl}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-semibold text-foreground">
                  {member.fullName}
                </h2>
                {isSelf ? (
                  <span className="rounded-full bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    You
                  </span>
                ) : null}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {member.headline || (member.role === "admin" ? "Workspace Admin" : "OJT Intern")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close desk details"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* Status + Desk Gear Tier */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium",
                shift.tone,
              )}
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              {shift.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-subtle/50 px-2.5 py-0.5 font-mono text-[11px] text-foreground">
              {member.deskTier === 4 ? (
                <Award className="h-3 w-3 text-amber-500" aria-hidden="true" />
              ) : (
                <Monitor className="h-3 w-3 text-primary" aria-hidden="true" />
              )}
              Tier {member.deskTier} · {DESK_TIER_LABELS[member.deskTier]}
            </span>
          </div>

          {/* OJT Hours Progress */}
          <div className="space-y-1.5 rounded-lg border border-border bg-canvas p-3">
            <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
              <span className="font-semibold text-foreground">
                {member.totalRenderedHours.toFixed(1)} / {member.requiredHours}h
              </span>
              <span className="text-muted-foreground">
                {member.percentComplete.toFixed(1)}% · {member.loggedDaysCount}d
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className={cn(
                  "h-full rounded-full",
                  member.percentComplete >= 100
                    ? "bg-status-success"
                    : "bg-primary",
                )}
                style={{ width: `${Math.min(100, member.percentComplete)}%` }}
              />
            </div>
          </div>

          {member.todaySummary ? (
            <div className="space-y-1 rounded-lg border border-border/80 bg-subtle/35 p-3">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Today&apos;s Log
              </p>
              <p className="line-clamp-3 text-xs leading-relaxed text-foreground">
                {member.todaySummary}
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {isSelf ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onToggleSit();
                    onClose();
                  }}
                  className="h-8 flex-1"
                >
                  <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
                  {isSitting ? "Stand up" : "Sit at desk"}
                </Button>
                <Button asChild variant="outline" size="sm" className="h-8">
                  <Link href={`/day/${todayManila}`}>
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Today&apos;s Log
                  </Link>
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onWave();
                  onClose();
                }}
                className="h-8 flex-1"
              >
                <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                Wave at {member.firstName}
              </Button>
            )}

            <Button asChild variant="outline" size="sm" className="h-8 flex-1">
              <Link href={buildMemberProfileHref(member.id, { from: "world" })}>
                Profile
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
