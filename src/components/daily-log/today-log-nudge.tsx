"use client";

import { ArrowUpRight, Check, Clock, Loader2, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { Button } from "@/components/ui/button";
import {
  calculateRenderedHours,
  getCurrentManilaTimeHHmm,
  getTodayInManila,
} from "@/lib/time";
import {
  formatDayHeading,
  type DailyLogSummaryItem,
} from "@/lib/timeline/grouping";
import { confirmAction } from "@/lib/ui/confirm";

interface QuickLogTodayButtonProps {
  userId?: string;
  todayManila: string;
  defaultBreakMinutes: number;
  todayLog?: DailyLogSummaryItem | null;
  todayRenderedHours?: number | null;
}

export function QuickLogTodayButton({
  userId,
  todayManila,
  defaultBreakMinutes,
  todayLog = null,
  todayRenderedHours = null,
}: QuickLogTodayButtonProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isClocking, setIsClocking] = useState(false);
  const [clockError, setClockError] = useState("");

  const isClockedInOnly = Boolean(
    todayLog &&
      todayLog.time_in &&
      !todayLog.time_out &&
      Number(todayLog.rendered_hours) === 0,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  async function deleteTodayClockIn() {
    setIsClocking(true);
    setClockError("");
    try {
      const res = await fetch(
        `/api/daily-logs?date=${encodeURIComponent(todayManila)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        router.refresh();
      } else {
        setClockError("Could not cancel clock-in. Try again.");
      }
    } catch {
      setClockError("Connection lost. Could not cancel clock-in.");
    } finally {
      setIsClocking(false);
    }
  }

  async function handleCancelClockIn() {
    if (!todayLog?.time_in) return;
    const confirmed = await confirmAction({
      title: "Cancel today's clock-in?",
      description:
        "Removes your active clock-in so no shift is recorded for today.",
      meta: `${formatDayHeading(todayManila)} · Clocked in at ${todayLog.time_in.slice(0, 5)} PHT`,
      confirmLabel: "Cancel clock-in",
      cancelLabel: "Keep clocked in",
      tone: "destructive",
    });
    if (!confirmed) return;
    await deleteTodayClockIn();
  }

  async function handleQuickClockOut() {
    if (!todayLog?.time_in) return;
    const timeInHHmm = todayLog.time_in.slice(0, 5);
    const previewOutHHmm = getCurrentManilaTimeHHmm();
    const liveTodayManila = getTodayInManila();

    if (liveTodayManila === todayManila && previewOutHHmm <= timeInHHmm) {
      const shouldCancel = await confirmAction({
        title: "Clocked in less than a minute ago",
        description:
          "Discard this clock-in instead of saving an empty 0.0h shift?",
        meta: `${formatDayHeading(todayManila)} · Started at ${timeInHHmm} PHT`,
        confirmLabel: "Cancel clock-in",
        cancelLabel: "Stay clocked in",
        tone: "destructive",
      });
      if (shouldCancel) {
        await deleteTodayClockIn();
      }
      return;
    }

    const breakMins = todayLog.break_minutes ?? defaultBreakMinutes;
    const previewHours = calculateRenderedHours(
      timeInHHmm,
      previewOutHHmm,
      breakMins,
    );
    const confirmed = await confirmAction({
      title: "Clock out for today?",
      meta: `${timeInHHmm}–${previewOutHHmm} · ${previewHours.toFixed(1)}h (${breakMins}m break)`,
      confirmLabel: "Clock out",
    });
    if (!confirmed) return;

    setIsClocking(true);
    setClockError("");
    try {
      const nowHHmm = getCurrentManilaTimeHHmm();
      const hours = calculateRenderedHours(timeInHHmm, nowHHmm, breakMins);
      const res = await fetch("/api/daily-logs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayManila,
          timeIn: timeInHHmm,
          timeOut: nowHHmm,
          breakMinutes: breakMins,
          renderedHours: hours,
          dayStatus: todayLog.day_status ?? "regular",
          summary: todayLog.summary,
        }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setClockError("Could not save clock-out. Try again.");
      }
    } catch {
      setClockError("Connection lost. Could not save clock-out.");
    } finally {
      setIsClocking(false);
    }
  }

  async function handleQuickClockIn() {
    const liveTodayManila = getTodayInManila();
    const previewInHHmm = getCurrentManilaTimeHHmm();
    const confirmed = await confirmAction({
      title: "Clock in for today?",
      meta: `${formatDayHeading(liveTodayManila)} · Start at ${previewInHHmm} PHT`,
      confirmLabel: "Clock in",
    });
    if (!confirmed) return;

    setIsClocking(true);
    setClockError("");
    try {
      const nowHHmm = getCurrentManilaTimeHHmm();
      const res = await fetch("/api/daily-logs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: liveTodayManila,
          timeIn: nowHHmm,
          timeOut: null,
          breakMinutes: defaultBreakMinutes,
          renderedHours: 0,
          dayStatus: "regular",
          summary: "",
        }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setClockError("Could not clock in. Try again.");
      }
    } catch {
      setClockError("Connection lost. Could not clock in.");
    } finally {
      setIsClocking(false);
    }
  }

  if (isClockedInOnly && todayLog?.time_in) {
    return (
      <div className="flex shrink-0 flex-col items-end gap-1">
        <div
          data-tour="log-today"
          className="inline-flex h-9 shrink-0 items-center overflow-hidden rounded-lg border border-border bg-surface sm:h-8"
        >
          <button
            type="button"
            disabled={isClocking}
            onClick={() => void handleQuickClockOut()}
            className="inline-flex h-full items-center gap-1.5 px-2.5 text-xs font-medium text-foreground transition-colors duration-120 active:bg-subtle disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
          >
            {isClocking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-status-success"
              />
            )}
            <span className="font-mono tabular-nums">
              {todayLog.time_in.slice(0, 5)}
            </span>
            <span className="text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-primary">Clock out</span>
          </button>
          <button
            type="button"
            disabled={isClocking}
            onClick={() => void handleCancelClockIn()}
            aria-label="Cancel clock-in"
            title="Cancel clock-in"
            className="inline-flex h-full w-8 items-center justify-center border-l border-border text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-destructive disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-destructive/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        {clockError ? (
          <p role="alert" className="text-[11px] font-medium text-destructive">
            {clockError}
          </p>
        ) : null}
      </div>
    );
  }

  if (todayRenderedHours !== null) {
    return (
      <Button
        asChild
        size="sm"
        variant="outline"
        data-tour="log-today"
        className="h-9 shrink-0 rounded-lg sm:h-8"
      >
        <Link href={`/day/${todayManila}`}>
          <Check
            className="h-3.5 w-3.5 text-status-success"
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums">
            Today · {todayRenderedHours.toFixed(1)}h
          </span>
        </Link>
      </Button>
    );
  }

  return (
    <>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <div
          data-tour="log-today"
          className="inline-flex h-9 shrink-0 items-center overflow-hidden rounded-lg border border-border bg-surface sm:h-8"
        >
          <button
            type="button"
            disabled={isClocking}
            onClick={() => void handleQuickClockIn()}
            aria-label="Clock in for today"
            className="inline-flex h-full items-center gap-1.5 px-2.5 text-xs font-medium text-foreground transition-colors duration-120 active:bg-subtle disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
          >
            {isClocking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="min-[390px]:hidden">In</span>
            <span className="hidden min-[390px]:inline">Clock in</span>
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex h-full items-center gap-1 border-l border-primary/20 bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition-opacity duration-120 active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-92 sm:px-3"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Log</span>
            <span className="hidden sm:inline">Log today</span>
          </button>
        </div>
        {clockError ? (
          <p role="alert" className="text-[11px] font-medium text-destructive">
            {clockError}
          </p>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="quick-log-today-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            setIsOpen(false);
          }
        }}
        className="m-auto w-[min(100%-1.5rem,460px)] max-h-[88dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-[var(--shadow-popover)] backdrop:bg-black/55 dark:border-white/[0.1] dark:backdrop:bg-black/75"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2
              id="quick-log-today-title"
              className="text-sm font-semibold tracking-[-0.015em] text-foreground"
            >
              Log today&apos;s shift
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
              {formatDayHeading(todayManila)} · {todayManila}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={`/day/${todayManila}`}
              onClick={() => setIsOpen(false)}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground"
            >
              Day view
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close quick log"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {isOpen ? (
            <DailyLogForm
              userId={userId}
              logDate={todayManila}
              todayManila={todayManila}
              initialLog={todayLog}
              defaultBreakMinutes={defaultBreakMinutes}
              defaultCollapsed={false}
              onSaved={() => setIsOpen(false)}
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
