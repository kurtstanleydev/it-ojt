"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateRenderedHours } from "@/lib/time";
import type { DailyLogSummaryItem } from "@/lib/timeline/grouping";

interface DailyLogFormProps {
  logDate: string;
  initialLog: DailyLogSummaryItem | null;
  defaultBreakMinutes?: number;
  defaultCollapsed?: boolean;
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
  { label: "8am–5pm", timeIn: "08:00", timeOut: "17:00" },
  { label: "9am–6pm", timeIn: "09:00", timeOut: "18:00" },
] as const;

export function DailyLogForm({
  logDate,
  initialLog,
  defaultBreakMinutes = 60,
  defaultCollapsed = Boolean(initialLog),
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
      setStatusMessage(`Saved · ${savedHours.toFixed(1)} hrs logged`);
      setIsSaving(false);
      router.refresh();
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
      <section
        aria-label="Your daily log"
        className="surface-card space-y-2 p-3.5 sm:space-y-2.5 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Your Daily Log
              </h2>
              <span className="rounded-full bg-subtle px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                {Number(savedSnapshot.renderedHours).toFixed(1)} hrs
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {shiftText}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsExpanded(true)}
            className="shrink-0"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        </div>

        {savedSnapshot.summary ? (
          <p className="line-clamp-3 [overflow-wrap:anywhere] text-[13.5px] leading-relaxed text-muted-foreground">
            {savedSnapshot.summary}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No summary notes yet. Tap Edit to add accomplishments.
          </p>
        )}
      </section>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      className="surface-card space-y-4 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">Daily Log</h2>
          {isDirty ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-primary">
              Unsaved
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {!timeIn && !timeOut
            ? SHIFT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    applyShiftPreset(preset.timeIn, preset.timeOut)
                  }
                  className="pressable inline-flex h-11 items-center rounded-lg border border-border bg-subtle/70 px-2.5 font-mono text-xs font-medium text-muted-foreground tabular-nums hover:border-primary/40 hover:bg-accent-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:text-[11px]"
                >
                  {preset.label}
                </button>
              ))
            : null}
          {isManualOverride && timeIn && timeOut ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetCalculated}
              className="h-11 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground sm:h-8"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Recalculate
            </Button>
          ) : null}
          {initialLog ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(false)}
              className="h-11 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground sm:h-8"
            >
              Collapse
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="daily-time-in" className="text-xs text-muted-foreground">
            Time in
          </Label>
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
            className="px-2.5 tabular-nums sm:px-3.5"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="daily-time-out" className="text-xs text-muted-foreground">
            Time out
          </Label>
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
            className="px-2.5 tabular-nums sm:px-3.5"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="daily-break" className="text-xs text-muted-foreground">
            Break
          </Label>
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
              className="pr-11 tabular-nums"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
            >
              min
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="daily-hours" className="text-xs text-muted-foreground">
            Rendered
          </Label>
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
              className="pr-10 font-semibold tabular-nums"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
            >
              hrs
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="daily-summary" className="text-xs text-muted-foreground">
          Summary
        </Label>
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
          className="flex min-h-[92px] w-full resize-y rounded-xl border border-input bg-field px-3.5 py-2.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 [field-sizing:content] sm:min-h-[76px] sm:text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
        <div aria-live="polite" className="min-h-5 text-xs">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : statusMessage ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-status-success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : !isDirty && initialLog ? (
            <span className="text-muted-foreground">All changes saved</span>
          ) : isDirty ? (
            <span className="hidden text-muted-foreground sm:inline">
              Press Ctrl+S to save
            </span>
          ) : null}
        </div>

        <Button
          type="submit"
          variant={isDirty || !initialLog ? "default" : "outline"}
          disabled={isSaving || (!isDirty && Boolean(initialLog))}
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {isDirty || !initialLog ? "Save log" : "Saved"}
        </Button>
      </div>
    </form>
  );
}
