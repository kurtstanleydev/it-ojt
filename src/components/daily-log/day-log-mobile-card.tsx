"use client";

import { ChevronDown, Clock, Pencil, Plus, Users } from "lucide-react";
import { useState } from "react";
import {
  DailyLogForm,
  type SavedDailyLogValues,
} from "@/components/daily-log/daily-log-form";
import { ShiftTimelineBar } from "@/components/daily-log/shift-timeline-bar";
import { Button } from "@/components/ui/button";
import { ExpandableNote } from "@/components/ui/expandable-note";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import {
  DAY_STATUS_META,
  isNonWorkingDayStatus,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import {
  formatDayHeading,
  type DailyLogSummaryItem,
} from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface DayLogMobileCardProps {
  logDate: string;
  userId?: string;
  todayManila?: string;
  photoNotes?: string[];
  initialLog: DailyLogSummaryItem | null;
  defaultBreakMinutes: number;
  teammateLogs: DailyLogSummaryItem[];
  showOwnLog: boolean;
}

export function DayLogMobileCard({
  logDate,
  userId,
  todayManila,
  photoNotes = [],
  initialLog,
  defaultBreakMinutes,
  teammateLogs,
  showOwnLog,
}: DayLogMobileCardProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [teammatesOpen, setTeammatesOpen] = useState(false);
  const [optimisticState, setOptimisticState] = useState<{
    forDate: string;
    log: DailyLogSummaryItem | null;
  } | null>(null);

  const activeLog =
    optimisticState && optimisticState.forDate === logDate
      ? optimisticState.log
      : initialLog;

  function handleSaved(saved: SavedDailyLogValues) {
    setOptimisticState({
      forDate: logDate,
      log: {
        id: activeLog?.id ?? `local-${logDate}`,
        user_id: activeLog?.user_id ?? "",
        log_date: logDate,
        time_in: saved.time_in,
        time_out: saved.time_out,
        break_minutes: saved.break_minutes,
        rendered_hours: saved.rendered_hours,
        day_status: saved.day_status,
        summary: saved.summary,
      },
    });
    setSheetOpen(false);
  }

  function handleDeleted() {
    setOptimisticState({ forDate: logDate, log: null });
    setSheetOpen(false);
  }

  const teammateTotalHours = teammateLogs.reduce(
    (sum, item) => sum + Number(item.rendered_hours),
    0,
  );

  const activeStatus = normalizeDayStatus(activeLog?.day_status);
  const shiftLabel = activeLog
    ? isNonWorkingDayStatus(activeStatus)
      ? DAY_STATUS_META[activeStatus].label
      : activeLog.time_in && activeLog.time_out
        ? `${activeLog.time_in.slice(0, 5)}–${activeLog.time_out.slice(0, 5)} · ${Number(activeLog.rendered_hours).toFixed(1)}h`
        : activeLog.time_in
          ? `Clocked in at ${activeLog.time_in.slice(0, 5)}`
          : `${Number(activeLog.rendered_hours).toFixed(1)}h logged`
    : null;

  return (
    <div className="space-y-2.5 lg:hidden">
      {showOwnLog ? (
        activeLog ? (
          <div className="space-y-2 rounded-xl border border-border bg-surface px-3.5 py-3">
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary"
                >
                  <Clock className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-[13px] font-semibold text-foreground tabular-nums">
                    {shiftLabel}
                  </p>
                  {activeLog.summary ? (
                    <p className="mt-0.5 line-clamp-2 [overflow-wrap:anywhere] text-xs leading-snug text-muted-foreground">
                      {activeLog.summary}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {activeLog.break_minutes}m break · Tap Edit to add notes
                    </p>
                  )}
                </div>
              </button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSheetOpen(true)}
                className="h-8 shrink-0 px-2.5 text-xs"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Edit
              </Button>
            </div>
            {!isNonWorkingDayStatus(activeStatus) &&
            activeLog.time_in &&
            activeLog.time_out ? (
              <ShiftTimelineBar
                timeIn={activeLog.time_in}
                timeOut={activeLog.time_out}
                breakMinutes={activeLog.break_minutes}
                compact
              />
            ) : null}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-dashed border-border bg-surface px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted-foreground"
              >
                <Clock className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-medium text-muted-foreground">
                No shift logged yet
              </span>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => setSheetOpen(true)}
              className="h-8 shrink-0 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log hours
            </Button>
          </div>
        )
      ) : null}

      {/* Compact collapsible teammate logs strip on mobile */}
      {teammateLogs.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <button
            type="button"
            aria-expanded={teammatesOpen}
            onClick={() => setTeammatesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Users
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="truncate text-xs font-medium text-foreground">
                Teammates ({teammateLogs.length})
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                · {teammateTotalHours.toFixed(1)}h
              </span>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-180 ease-[var(--ease-out)]",
                teammatesOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {teammatesOpen ? (
            <div className="divide-y divide-border border-t border-border px-3.5">
              {teammateLogs.map((log) => (
                <article key={log.id} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
                      {log.authorName}
                    </p>
                    <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                      {log.rendered_hours.toFixed(1)}h
                    </span>
                  </div>
                  {log.time_in && log.time_out ? (
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {log.time_in.slice(0, 5)}–{log.time_out.slice(0, 5)} ·{" "}
                      {log.break_minutes}m break
                    </p>
                  ) : null}
                  {log.summary ? (
                    <div className="mt-1">
                      <ExpandableNote text={log.summary} maxCharsBeforeClamp={130} />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <MobileSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={activeLog ? "Edit shift log" : "Log shift hours"}
        subtitle={`${formatDayHeading(logDate)} · ${logDate}`}
      >
        <DailyLogForm
          key={logDate}
          logDate={logDate}
          userId={userId}
          todayManila={todayManila}
          photoNotes={photoNotes}
          initialLog={activeLog}
          defaultBreakMinutes={defaultBreakMinutes}
          defaultCollapsed={false}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      </MobileSheet>
    </div>
  );
}
