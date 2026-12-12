"use client";

import {
  AlertCircle,
  Check,
  Loader2,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateRenderedHours } from "@/lib/time";
import type { DailyLogSummaryItem } from "@/lib/timeline/grouping";

export interface SavedDailyLogValues {
  time_in: string | null;
  time_out: string | null;
  break_minutes: number;
  rendered_hours: number;
  summary: string;
}

interface DailyLogFormProps {
  logDate: string;
  initialLog: DailyLogSummaryItem | null;
  defaultBreakMinutes?: number;
  defaultCollapsed?: boolean;
  onSaved?: (saved: SavedDailyLogValues) => void;
}

function toHtmlTimeInput(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value.slice(0, 5);
}

function isInitiallyOverridden(
  initialLog: DailyLogSummaryItem | null,
  defaultBreakMinutes: number,
): boolean {
  if (!initialLog || !initialLog.time_in || !initialLog.time_out) {
    return false;
  }
  const expected = calculateRenderedHours(
    initialLog.time_in.slice(0, 5),
    initialLog.time_out.slice(0, 5),
    initialLog.break_minutes ?? defaultBreakMinutes,
  );
  return Math.abs(expected - Number(initialLog.rendered_hours)) > 0.01;
}

const SHIFT_PRESETS = [
  { label: "8–5", timeIn: "08:00", timeOut: "17:00" },
  { label: "9–6", timeIn: "09:00", timeOut: "18:00" },
] as const;

export function DailyLogForm({
  logDate,
  initialLog,
  defaultBreakMinutes = 60,
  defaultCollapsed = Boolean(initialLog),
  onSaved,
}: DailyLogFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);
  const [isExpanded, setIsExpanded] = useState(!defaultCollapsed);
  const [timeIn, setTimeIn] = useState(toHtmlTimeInput(initialLog?.time_in));
  const [timeOut, setTimeOut] = useState(toHtmlTimeInput(initialLog?.time_out));
  const [breakMinutes, setBreakMinutes] = useState(
    String(initialLog?.break_minutes ?? defaultBreakMinutes),
  );
  const initialHoursFormatted = initialLog
    ? Number(initialLog.rendered_hours).toFixed(1)
    : "0.0";
  const [renderedHours, setRenderedHours] = useState(initialHoursFormatted);
  const [isManualOverride, setIsManualOverride] = useState(() =>
    isInitiallyOverridden(initialLog, defaultBreakMinutes),
  );
  const [summary, setSummary] = useState(initialLog?.summary ?? "");
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    timeIn: toHtmlTimeInput(initialLog?.time_in),
    timeOut: toHtmlTimeInput(initialLog?.time_out),
    breakMinutes: String(initialLog?.break_minutes ?? defaultBreakMinutes),
    renderedHours: initialHoursFormatted,
    summary: initialLog?.summary ?? "",
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    timeIn !== savedSnapshot.timeIn ||
    timeOut !== savedSnapshot.timeOut ||
    breakMinutes !== savedSnapshot.breakMinutes ||
    renderedHours !== savedSnapshot.renderedHours ||
    summary !== savedSnapshot.summary;

  function applyShiftPreset(presetIn: string, presetOut: string) {
    const parsedBreak = Number(breakMinutes);
    const effectiveBreak = Number.isFinite(parsedBreak)
      ? parsedBreak
      : defaultBreakMinutes;
    const computed = calculateRenderedHours(presetIn, presetOut, effectiveBreak);
    setTimeIn(presetIn);
    setTimeOut(presetOut);
    setIsManualOverride(false);
    setRenderedHours(computed.toFixed(1));
    setStatusMessage("");
    setErrorMessage("");
  }

  function recomputeIfNotOverridden(
    nextIn: string,
    nextOut: string,
    nextBreak: string,
  ) {
    if (isManualOverride) {
      return;
    }
    const parsedBreak = Number(nextBreak);
    const computed = calculateRenderedHours(
      nextIn || null,
      nextOut || null,
      Number.isFinite(parsedBreak) ? parsedBreak : defaultBreakMinutes,
    );
    setRenderedHours(computed.toFixed(1));
  }

  function handleResetCalculated() {
    const parsedBreak = Number(breakMinutes);
    const computed = calculateRenderedHours(
      timeIn || null,
      timeOut || null,
      Number.isFinite(parsedBreak) ? parsedBreak : defaultBreakMinutes,
    );
    setIsManualOverride(false);
    setRenderedHours(computed.toFixed(1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/daily-logs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate,
          timeIn: timeIn || null,
          timeOut: timeOut || null,
          breakMinutes: Number(breakMinutes || 0),
          renderedHours: Number(renderedHours || 0),
          summary: summary.trim(),
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save daily log.");
        setIsSaving(false);
        return;
      }

      const savedHours = Number(renderedHours || 0);
      const trimmedSummary = summary.trim();
      setSummary(trimmedSummary);
      setSavedSnapshot({
        timeIn,
        timeOut,
        breakMinutes,
        renderedHours,
        summary: trimmedSummary,
      });
      setStatusMessage(`Saved · ${savedHours.toFixed(1)}h`);
      setIsSaving(false);
      router.refresh();
      onSaved?.({
        time_in: timeIn || null,
        time_out: timeOut || null,
        break_minutes: Number(breakMinutes || 0),
        rendered_hours: savedHours,
        summary: trimmedSummary,
      });
    } catch {
      setErrorMessage("Network error while saving.");
      setIsSaving(false);
    }
  }

  function handleFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (!isSaving && (isDirty || !initialLog)) {
        formRef.current?.requestSubmit();
      }
    }
  }

  if (!isExpanded && initialLog) {
    const shiftText =
      savedSnapshot.timeIn && savedSnapshot.timeOut
        ? `${savedSnapshot.timeIn}–${savedSnapshot.timeOut} · ${savedSnapshot.breakMinutes}m break`
        : "Shift times not set";

    return (
      <section aria-label="Your daily log" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
              Daily Log
            </h2>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {Number(savedSnapshot.renderedHours).toFixed(1)}h
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(true)}
            className="h-8 px-2.5 text-xs md:h-7 md:px-2"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            Edit
          </Button>
        </div>

        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          {shiftText}
        </p>

        {savedSnapshot.summary ? (
          <p className="[overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground">
            {savedSnapshot.summary}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">No summary notes yet.</p>
        )}
      </section>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Daily Log
          </h2>
          {isDirty ? (
            <span className="text-[11px] font-medium text-primary">Unsaved</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          {!timeIn && !timeOut
            ? SHIFT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    applyShiftPreset(preset.timeIn, preset.timeOut)
                  }
                  className="inline-flex h-8 items-center rounded-md border border-border bg-canvas px-2.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:px-2 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                >
                  {preset.label}
                </button>
              ))
            : null}
          {isManualOverride && timeIn && timeOut ? (
            <button
              type="button"
              onClick={handleResetCalculated}
              title="Recalculate hours from shift"
              className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground md:h-7 md:px-2 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Auto
            </button>
          ) : null}
          {initialLog ? (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="inline-flex h-8 items-center rounded-md px-2.5 text-xs text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground md:h-7 md:px-2 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              Done
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="min-w-0 space-y-1">
          <Label htmlFor="daily-time-in">Time in</Label>
          <Input
            id="daily-time-in"
            name="timeIn"
            type="time"
            value={timeIn}
            onChange={(e) => {
              const next = e.target.value;
              setTimeIn(next);
              setStatusMessage("");
              recomputeIfNotOverridden(next, timeOut, breakMinutes);
            }}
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
            onChange={(e) => {
              const next = e.target.value;
              setTimeOut(next);
              setStatusMessage("");
              recomputeIfNotOverridden(timeIn, next, breakMinutes);
            }}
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
              onChange={(e) => {
                const next = e.target.value;
                setBreakMinutes(next);
                setStatusMessage("");
                recomputeIfNotOverridden(timeIn, timeOut, next);
              }}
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
              onChange={(e) => {
                setIsManualOverride(true);
                setStatusMessage("");
                setRenderedHours(e.target.value);
              }}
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

      <div className="space-y-1">
        <Label htmlFor="daily-summary">Summary</Label>
        <textarea
          id="daily-summary"
          name="summary"
          rows={3}
          maxLength={2000}
          value={summary}
          onChange={(e) => {
            setSummary(e.target.value);
            setStatusMessage("");
          }}
          placeholder="Tasks completed, issues resolved, or deliverables..."
          className="flex min-h-[84px] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 [field-sizing:content] sm:text-[13px]"
        />
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div aria-live="polite" className="min-h-5 text-xs">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : statusMessage ? (
            <span className="inline-flex items-center gap-1 font-medium text-status-success">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : null}
        </div>

        <Button
          type="submit"
          size="sm"
          variant={isDirty || !initialLog ? "default" : "outline"}
          disabled={isSaving || (!isDirty && Boolean(initialLog))}
          className="h-10 w-full sm:h-7.5 sm:w-auto"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {isDirty || !initialLog ? "Save log" : "Saved"}
        </Button>
      </div>
    </form>
  );
}
