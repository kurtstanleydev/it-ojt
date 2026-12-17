"use client";

import {
  AlertCircle,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { ShiftTimelineBar } from "@/components/daily-log/shift-timeline-bar";
import { Button } from "@/components/ui/button";
import { ExpandableNote } from "@/components/ui/expandable-note";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DAILY_LOG_STATUSES,
  DAY_STATUS_META,
  isNonWorkingDayStatus,
} from "@/lib/daily-log/constants";
import { cn } from "@/lib/utils";
import type { DailyLogStatus } from "@/types/database.types";

const SHIFT_PRESETS = [
  { label: "8–5", timeIn: "08:00", timeOut: "17:00" },
  { label: "9–6", timeIn: "09:00", timeOut: "18:00" },
] as const;

export function DailyLogDateGateCard({
  message,
  todayManila,
}: {
  message: string;
  todayManila?: string;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <CalendarClock
          className="h-4 w-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
          Daily Log
        </h2>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{message}</p>
      {todayManila ? (
        <Link
          href={`/day/${todayManila}`}
          className="inline-flex h-8 items-center rounded-md border border-border bg-canvas px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-subtle"
        >
          Go to today
        </Link>
      ) : null}
    </div>
  );
}

interface DailyLogFormHeaderProps {
  hasPendingDraft: boolean;
  isDirty: boolean;
  isToday: boolean;
  isNonWorking: boolean;
  timeIn: string;
  timeOut: string;
  isManualOverride: boolean;
  hasSavedLog: boolean;
  onRestoreDraft: () => void;
  onDiscardDraft: () => void;
  onClockAction: () => void;
  onApplyPreset: (timeIn: string, timeOut: string) => void;
  onResetCalculated: () => void;
  onCollapse: () => void;
}

export function DailyLogFormHeader({
  hasPendingDraft,
  isDirty,
  isToday,
  isNonWorking,
  timeIn,
  timeOut,
  isManualOverride,
  hasSavedLog,
  onRestoreDraft,
  onDiscardDraft,
  onClockAction,
  onApplyPreset,
  onResetCalculated,
  onCollapse,
}: DailyLogFormHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
          Daily Log
        </h2>
        {hasPendingDraft ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 dark:text-amber-300">
            <button type="button" onClick={onRestoreDraft} className="hover:underline">
              Restore draft
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={onDiscardDraft} className="opacity-75 hover:opacity-100">
              Dismiss
            </button>
          </span>
        ) : isDirty ? (
          <span className="text-[11px] font-medium text-primary">Unsaved</span>
        ) : null}
      </div>
      <div className="flex items-center gap-1.5">
        {isToday && !isNonWorking && (!timeIn || !timeOut) ? (
          <button
            type="button"
            onClick={onClockAction}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-primary/35 bg-accent-soft px-2.5 text-[11px] font-medium text-primary transition-colors active:opacity-80 md:h-7 md:px-2"
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            {timeIn ? "Clock out" : "Clock in"}
          </button>
        ) : null}
        {!isNonWorking && !timeIn && !timeOut
          ? SHIFT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onApplyPreset(preset.timeIn, preset.timeOut)}
                className="inline-flex h-8 items-center rounded-md border border-border bg-canvas px-2 font-mono text-[11px] font-medium text-muted-foreground tabular-nums transition-colors duration-120 hover:bg-subtle hover:text-foreground md:h-7"
              >
                {preset.label}
              </button>
            ))
          : null}
        {isManualOverride && timeIn && timeOut && !isNonWorking ? (
          <button
            type="button"
            onClick={onResetCalculated}
            title="Recalculate hours from shift"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-subtle hover:text-foreground md:h-7"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Auto
          </button>
        ) : null}
        <button
          type="button"
          onClick={onCollapse}
          aria-label={hasSavedLog ? "Collapse daily log" : "Minimize daily log"}
          title="Collapse"
          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground md:h-7"
        >
          {hasSavedLog ? "Done" : null}
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface DailyLogFormFooterProps {
  errorMessage: string;
  statusMessage: string;
  hasSavedLog: boolean;
  isDirty: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  onRequestDelete: () => void;
}

export function DailyLogFormFooter({
  errorMessage,
  statusMessage,
  hasSavedLog,
  isDirty,
  isSaving,
  isDeleting,
  onRequestDelete,
}: DailyLogFormFooterProps) {
  return (
    <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="flex min-h-5 items-center gap-2 text-xs">
        {errorMessage ? (
          <span role="alert" className="inline-flex items-center gap-1.5 text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {errorMessage}
          </span>
        ) : statusMessage ? (
          <span className="feedback-pop inline-flex items-center gap-1 font-medium text-status-success">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {statusMessage}
          </span>
        ) : hasSavedLog ? (
          <button
            type="button"
            disabled={isDeleting || isSaving}
            onClick={onRequestDelete}
            className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
          >
            {isDeleting ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            )}
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        ) : null}
      </div>

      <Button
        type="submit"
        size="sm"
        variant={isDirty || !hasSavedLog ? "default" : "outline"}
        disabled={isSaving || isDeleting || (!isDirty && hasSavedLog)}
        className="h-10 w-full sm:h-7.5 sm:w-auto"
      >
        {isSaving ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : null}
        {isDirty || !hasSavedLog ? "Save log" : "Saved"}
      </Button>
    </div>
  );
}

interface DailyLogCollapsedCardProps {
  hasSavedLog?: boolean;
  timeIn: string;
  timeOut: string;
  breakMinutes: string;
  renderedHours: string;
  dayStatus: DailyLogStatus;
  summary: string;
  onEdit: () => void;
}

export function DailyLogCollapsedCard({
  hasSavedLog = true,
  timeIn,
  timeOut,
  breakMinutes,
  renderedHours,
  dayStatus,
  summary,
  onEdit,
}: DailyLogCollapsedCardProps) {
  if (!hasSavedLog) {
    return (
      <section aria-label="Your daily log">
        <button
          type="button"
          onClick={onEdit}
          aria-expanded={false}
          className="flex w-full items-center justify-between gap-2 rounded-md text-left transition-opacity duration-120 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
              Daily Log
            </h2>
            <span className="text-xs text-muted-foreground">Not logged yet</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            Log shift
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>
    );
  }

  const isNonWorking = isNonWorkingDayStatus(dayStatus);
  const shiftText = isNonWorking
    ? DAY_STATUS_META[dayStatus].label
    : timeIn && timeOut
      ? `${timeIn}–${timeOut} · ${breakMinutes}m break`
      : timeIn
        ? `Clocked in at ${timeIn}`
        : "Shift times not set";

  return (
    <section aria-label="Your daily log" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Daily Log
          </h2>
          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
            {Number(renderedHours).toFixed(1)}h
          </span>
          {dayStatus !== "regular" ? (
            <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {DAY_STATUS_META[dayStatus].shortLabel}
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEdit}
          className="h-8 px-2.5 text-xs md:h-7 md:px-2"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          Edit
        </Button>
      </div>

      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        {shiftText}
      </p>

      {!isNonWorking && timeIn && timeOut ? (
        <ShiftTimelineBar
          timeIn={timeIn}
          timeOut={timeOut}
          breakMinutes={Number(breakMinutes) || 0}
        />
      ) : null}

      {summary ? (
        <ExpandableNote
          text={summary}
          maxCharsBeforeClamp={160}
          className="text-[13px] text-foreground"
        />
      ) : (
        <p className="text-xs text-muted-foreground">No summary notes yet.</p>
      )}
    </section>
  );
}

interface DailyLogShiftFieldsProps {
  dayStatus: DailyLogStatus;
  timeIn: string;
  timeOut: string;
  breakMinutes: string;
  renderedHours: string;
  onSelectStatus: (status: DailyLogStatus) => void;
  onTimeInChange: (value: string) => void;
  onTimeOutChange: (value: string) => void;
  onBreakChange: (value: string) => void;
  onHoursChange: (value: string) => void;
}

export function DailyLogShiftFields({
  dayStatus,
  timeIn,
  timeOut,
  breakMinutes,
  renderedHours,
  onSelectStatus,
  onTimeInChange,
  onTimeOutChange,
  onBreakChange,
  onHoursChange,
}: DailyLogShiftFieldsProps) {
  const isNonWorking = isNonWorkingDayStatus(dayStatus);

  return (
    <>
      <div
        role="radiogroup"
        aria-label="Day status"
        className="flex flex-wrap gap-1.5"
      >
        {DAILY_LOG_STATUSES.map((statusOption) => {
          const active = dayStatus === statusOption;
          return (
            <button
              key={statusOption}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectStatus(statusOption)}
              className={cn(
                "h-7 rounded-md border px-2 text-[11px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary/45 bg-accent-soft text-primary"
                  : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              {DAY_STATUS_META[statusOption].label}
            </button>
          );
        })}
      </div>

      {!isNonWorking ? (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="daily-time-in">Time in</Label>
            <Input
              id="daily-time-in"
              name="timeIn"
              type="time"
              value={timeIn}
              onChange={(e) => onTimeInChange(e.target.value)}
              className="px-2.5 font-mono tabular-nums"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor="daily-time-out">Time out</Label>
            <Input
              id="daily-time-out"
              name="timeOut"
              type="time"
              value={timeOut}
              onChange={(e) => onTimeOutChange(e.target.value)}
              className="px-2.5 font-mono tabular-nums"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor="daily-break">Break</Label>
            <div className="relative">
              <Input
                id="daily-break"
                name="breakMinutes"
                type="number"
                inputMode="numeric"
                min={0}
                max={480}
                step={5}
                value={breakMinutes}
                onChange={(e) => onBreakChange(e.target.value)}
                className="pr-10 font-mono tabular-nums"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center font-mono text-[11px] text-muted-foreground"
              >
                min
              </span>
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor="daily-hours">Rendered</Label>
            <div className="relative">
              <Input
                id="daily-hours"
                name="renderedHours"
                type="number"
                inputMode="decimal"
                min={0}
                max={24}
                step={0.25}
                required
                value={renderedHours}
                onChange={(e) => onHoursChange(e.target.value)}
                className="pr-9 font-mono font-semibold tabular-nums"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center font-mono text-[11px] text-muted-foreground"
              >
                hrs
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
