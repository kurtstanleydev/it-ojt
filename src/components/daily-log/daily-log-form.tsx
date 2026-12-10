"use client";

import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateRenderedHours } from "@/lib/time";
import type { DailyLogSummaryItem } from "@/lib/timeline/grouping";

interface DailyLogFormProps {
  logDate: string;
  initialLog: DailyLogSummaryItem | null;
}

function toHtmlTimeInput(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value.slice(0, 5);
}

export function DailyLogForm({ logDate, initialLog }: DailyLogFormProps) {
  const router = useRouter();
  const [timeIn, setTimeIn] = useState(toHtmlTimeInput(initialLog?.time_in));
  const [timeOut, setTimeOut] = useState(toHtmlTimeInput(initialLog?.time_out));
  const [breakMinutes, setBreakMinutes] = useState(
    String(initialLog?.break_minutes ?? 60),
  );
  const [renderedHours, setRenderedHours] = useState(
    initialLog ? String(initialLog.rendered_hours) : "0",
  );
  const [isManualOverride, setIsManualOverride] = useState(false);
  const [summary, setSummary] = useState(initialLog?.summary ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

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
      Number.isFinite(parsedBreak) ? parsedBreak : 60,
    );
    setRenderedHours(String(computed));
  }

  function handleResetCalculated() {
    const parsedBreak = Number(breakMinutes);
    const computed = calculateRenderedHours(
      timeIn || null,
      timeOut || null,
      Number.isFinite(parsedBreak) ? parsedBreak : 60,
    );
    setIsManualOverride(false);
    setRenderedHours(String(computed));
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

      setStatusMessage("Daily log saved.");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving daily log.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Your Daily Log
          </h2>
          <p className="text-xs text-muted-foreground">
            Enter your shift times or edit rendered hours directly.
          </p>
        </div>
        {isManualOverride && timeIn && timeOut ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetCalculated}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Use shift calculation
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="daily-time-in" className="text-xs">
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
              recomputeIfNotOverridden(next, timeOut, breakMinutes);
            }}
            className="font-mono text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="daily-time-out" className="text-xs">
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
              recomputeIfNotOverridden(timeIn, next, breakMinutes);
            }}
            className="font-mono text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="daily-break" className="text-xs">
            Break (mins)
          </Label>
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
              recomputeIfNotOverridden(timeIn, timeOut, next);
            }}
            className="font-mono text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="daily-hours" className="text-xs">
            Hours rendered
          </Label>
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
              setRenderedHours(e.target.value);
            }}
            className="font-mono text-sm font-semibold tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="daily-summary" className="text-xs">
          Accomplishment summary
        </Label>
        <textarea
          id="daily-summary"
          name="summary"
          rows={3}
          maxLength={2000}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Summarize tasks completed, troubleshooting steps, or deliverables for the day..."
          className="flex w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite" className="min-h-5 text-sm">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : statusMessage ? (
            <span className="inline-flex items-center gap-1.5 text-status-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : null}
        </div>

        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Save daily log
        </Button>
      </div>
    </form>
  );
}
