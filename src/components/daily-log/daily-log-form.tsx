"use client";

import { FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  clearDailyLogDraft,
  isInitiallyOverridden,
  parseDailyLogDraft,
  readRawDailyLogDraft,
  saveDailyLogDraft,
  subscribeDailyLogDraft,
  toHtmlTimeInput,
  validateDailyLogClientInput,
  type SavedDailyLogValues,
} from "@/components/daily-log/daily-log-draft";
import {
  DailyLogCollapsedCard,
  DailyLogDateGateCard,
  DailyLogFormFooter,
  DailyLogFormHeader,
  DailyLogShiftFields,
} from "@/components/daily-log/daily-log-shift-fields";
import { CharCounter } from "@/components/ui/char-counter";
import { Label } from "@/components/ui/label";
import {
  buildSummaryFromPhotoNotes,
  DAY_STATUS_META,
  isNonWorkingDayStatus,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import {
  calculateRenderedHours,
  getCurrentManilaTimeHHmm,
  validateLogDateBounds,
} from "@/lib/time";
import {
  formatDayHeading,
  type DailyLogSummaryItem,
} from "@/lib/timeline/grouping";
import { confirmAction } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";
import type { DailyLogStatus } from "@/types/database.types";

export type { SavedDailyLogValues };

interface DailyLogFormProps {
  logDate: string;
  initialLog: DailyLogSummaryItem | null;
  userId?: string;
  todayManila?: string;
  photoNotes?: string[];
  defaultBreakMinutes?: number;
  defaultCollapsed?: boolean;
  onSaved?: (saved: SavedDailyLogValues) => void;
  onDeleted?: () => void;
}

export function DailyLogForm({
  logDate,
  initialLog,
  userId,
  todayManila,
  photoNotes = [],
  defaultBreakMinutes = 60,
  defaultCollapsed = Boolean(initialLog),
  onSaved,
  onDeleted,
}: DailyLogFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);
  const initialStatus = normalizeDayStatus(initialLog?.day_status);
  const initialHours = initialLog ? Number(initialLog.rendered_hours).toFixed(1) : "0.0";

  const [hasSavedLog, setHasSavedLog] = useState(Boolean(initialLog));
  const [isExpanded, setIsExpanded] = useState(!defaultCollapsed);
  const [timeIn, setTimeIn] = useState(toHtmlTimeInput(initialLog?.time_in));
  const [timeOut, setTimeOut] = useState(toHtmlTimeInput(initialLog?.time_out));
  const [breakMinutes, setBreakMinutes] = useState(
    String(initialLog?.break_minutes ?? defaultBreakMinutes),
  );
  const [renderedHours, setRenderedHours] = useState(initialHours);
  const [dayStatus, setDayStatus] = useState<DailyLogStatus>(initialStatus);
  const [isManualOverride, setIsManualOverride] = useState(() =>
    isInitiallyOverridden(initialLog, defaultBreakMinutes),
  );
  const [summary, setSummary] = useState(initialLog?.summary ?? "");
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    timeIn: toHtmlTimeInput(initialLog?.time_in),
    timeOut: toHtmlTimeInput(initialLog?.time_out),
    breakMinutes: String(initialLog?.break_minutes ?? defaultBreakMinutes),
    renderedHours: initialHours,
    dayStatus: initialStatus,
    summary: initialLog?.summary ?? "",
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const rawDraft = useSyncExternalStore(
    subscribeDailyLogDraft,
    () => readRawDailyLogDraft(userId, logDate),
    () => null,
  );
  const storedDraft = useMemo(() => parseDailyLogDraft(rawDraft), [rawDraft]);

  const isToday = Boolean(todayManila && logDate === todayManila);
  const isNonWorking = isNonWorkingDayStatus(dayStatus);

  const isDirty =
    timeIn !== savedSnapshot.timeIn ||
    timeOut !== savedSnapshot.timeOut ||
    breakMinutes !== savedSnapshot.breakMinutes ||
    renderedHours !== savedSnapshot.renderedHours ||
    dayStatus !== savedSnapshot.dayStatus ||
    summary !== savedSnapshot.summary;

  const hasPendingDraft = Boolean(
    storedDraft &&
      !isDirty &&
      (storedDraft.timeIn !== savedSnapshot.timeIn ||
        storedDraft.timeOut !== savedSnapshot.timeOut ||
        storedDraft.breakMinutes !== savedSnapshot.breakMinutes ||
        storedDraft.renderedHours !== savedSnapshot.renderedHours ||
        storedDraft.dayStatus !== savedSnapshot.dayStatus ||
        storedDraft.summary !== savedSnapshot.summary),
  );

  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      saveDailyLogDraft(userId, logDate, {
        timeIn,
        timeOut,
        breakMinutes,
        renderedHours,
        dayStatus,
        summary,
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [breakMinutes, dayStatus, isDirty, logDate, renderedHours, summary, timeIn, timeOut, userId]);

  function restoreDraft() {
    if (!storedDraft) return;
    setTimeIn(storedDraft.timeIn);
    setTimeOut(storedDraft.timeOut);
    setBreakMinutes(storedDraft.breakMinutes);
    setRenderedHours(storedDraft.renderedHours);
    setDayStatus(normalizeDayStatus(storedDraft.dayStatus));
    setSummary(storedDraft.summary);
    setStatusMessage("Draft restored");
  }

  function discardDraft() {
    clearDailyLogDraft(userId, logDate);
    setErrorMessage("");
    setStatusMessage("");
  }

  function recompute(nextIn: string, nextOut: string, nextBreak: string, force = false) {
    if (isManualOverride && !force) return;
    const parsedBreak = Number(nextBreak);
    const computed = calculateRenderedHours(
      nextIn || null,
      nextOut || null,
      Number.isFinite(parsedBreak) ? parsedBreak : defaultBreakMinutes,
    );
    if (force) setIsManualOverride(false);
    setRenderedHours(computed.toFixed(1));
  }

  function applyShiftPreset(presetIn: string, presetOut: string) {
    if (isNonWorking) setDayStatus("regular");
    setTimeIn(presetIn);
    setTimeOut(presetOut);
    recompute(presetIn, presetOut, breakMinutes, true);
    setStatusMessage("");
    setErrorMessage("");
  }

  function handleSelectStatus(nextStatus: DailyLogStatus) {
    setDayStatus(nextStatus);
    setStatusMessage("");
    if (isNonWorkingDayStatus(nextStatus)) {
      setTimeIn("");
      setTimeOut("");
      setIsManualOverride(false);
      setRenderedHours("0.0");
    }
  }

  function handleClockAction() {
    const nowHHmm = getCurrentManilaTimeHHmm();
    if (isNonWorking) setDayStatus("regular");
    if (!timeIn) {
      setTimeIn(nowHHmm);
      setStatusMessage(`Clocked in at ${nowHHmm}`);
      return;
    }
    setTimeOut(nowHHmm);
    recompute(timeIn, nowHHmm, breakMinutes, true);
    setStatusMessage(`Clocked out at ${nowHHmm}`);
  }

  function handleFillFromPhotoNotes() {
    const nextSummary = buildSummaryFromPhotoNotes(photoNotes, summary);
    if (nextSummary !== summary) {
      setSummary(nextSummary);
      setStatusMessage("Added notes from today's photos");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    const effectiveHours = isNonWorking ? 0 : Number(renderedHours || 0);
    const effectiveIn = isNonWorking ? null : timeIn || null;
    const effectiveOut = isNonWorking ? null : timeOut || null;
    const effectiveBreak = isNonWorking ? 0 : Number(breakMinutes || 0);

    const validationError = validateDailyLogClientInput({
      logDate,
      dayStatus,
      timeIn: effectiveIn,
      timeOut: effectiveOut,
      breakMinutes: effectiveBreak,
      renderedHours: effectiveHours,
    });
    if (validationError) {
      setErrorMessage(validationError);
      setIsSaving(false);
      return;
    }

    try {
      const response = await fetch("/api/daily-logs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate,
          timeIn: effectiveIn,
          timeOut: effectiveOut,
          breakMinutes: effectiveBreak,
          renderedHours: effectiveHours,
          dayStatus,
          summary: summary.trim(),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save daily log.");
        setIsSaving(false);
        return;
      }

      const trimmedSummary = summary.trim();
      const formattedHours = effectiveHours.toFixed(1);
      clearDailyLogDraft(userId, logDate);
      setHasSavedLog(true);
      setSummary(trimmedSummary);
      setRenderedHours(formattedHours);
      setSavedSnapshot({
        timeIn: effectiveIn ?? "",
        timeOut: effectiveOut ?? "",
        breakMinutes: String(effectiveBreak),
        renderedHours: formattedHours,
        dayStatus,
        summary: trimmedSummary,
      });
      const savedLabel = isNonWorking
        ? DAY_STATUS_META[dayStatus].label
        : `${formattedHours}h logged`;
      setStatusMessage(`Saved · ${savedLabel}`);
      toast.success("Daily log saved", { description: savedLabel, id: "daily-log-save" });
      setIsSaving(false);
      router.refresh();
      onSaved?.({
        time_in: effectiveIn,
        time_out: effectiveOut,
        break_minutes: effectiveBreak,
        rendered_hours: effectiveHours,
        day_status: dayStatus,
        summary: trimmedSummary,
      });
    } catch {
      setErrorMessage("Network error while saving.");
      setIsSaving(false);
    }
  }

  async function handleDeleteLog() {
    const confirmed = await confirmAction({
      title: "Delete daily log?",
      description:
        "Permanently removes this day's shift hours and summary from your DTR.",
      meta: `${formatDayHeading(logDate)} · ${Number(savedSnapshot.renderedHours).toFixed(1)}h`,
      confirmLabel: "Delete log",
      tone: "destructive",
    });
    if (!confirmed) return;

    setIsDeleting(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/daily-logs?date=${encodeURIComponent(logDate)}`, {
        method: "DELETE",
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(payload.error ?? "Unable to delete daily log.");
        setIsDeleting(false);
        return;
      }
      clearDailyLogDraft(userId, logDate);
      const resetBreak = String(defaultBreakMinutes);
      setHasSavedLog(false);
      setTimeIn("");
      setTimeOut("");
      setBreakMinutes(resetBreak);
      setRenderedHours("0.0");
      setDayStatus("regular");
      setSummary("");
      setIsManualOverride(false);
      setSavedSnapshot({
        timeIn: "",
        timeOut: "",
        breakMinutes: resetBreak,
        renderedHours: "0.0",
        dayStatus: "regular",
        summary: "",
      });
      setStatusMessage("Log deleted");
      toast.info("Daily log deleted", { id: "daily-log-save" });
      setIsDeleting(false);
      router.refresh();
      onDeleted?.();
    } catch {
      setErrorMessage("Network error while deleting log.");
      setIsDeleting(false);
    }
  }

  function handleFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (!isSaving && (isDirty || !hasSavedLog)) {
        formRef.current?.requestSubmit();
      }
    }
  }

  const dateGate = validateLogDateBounds(logDate);
  if (!dateGate.ok && !hasSavedLog) {
    return (
      <DailyLogDateGateCard
        message={dateGate.message}
        todayManila={todayManila}
      />
    );
  }

  if (!isExpanded) {
    return (
      <DailyLogCollapsedCard
        hasSavedLog={hasSavedLog}
        timeIn={savedSnapshot.timeIn}
        timeOut={savedSnapshot.timeOut}
        breakMinutes={savedSnapshot.breakMinutes}
        renderedHours={savedSnapshot.renderedHours}
        dayStatus={savedSnapshot.dayStatus}
        summary={savedSnapshot.summary}
        onEdit={() => setIsExpanded(true)}
      />
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      className="space-y-3.5"
    >
      <DailyLogFormHeader
        hasPendingDraft={hasPendingDraft}
        isDirty={isDirty}
        isToday={isToday}
        isNonWorking={isNonWorking}
        timeIn={timeIn}
        timeOut={timeOut}
        isManualOverride={isManualOverride}
        hasSavedLog={hasSavedLog}
        onRestoreDraft={restoreDraft}
        onDiscardDraft={discardDraft}
        onClockAction={handleClockAction}
        onApplyPreset={applyShiftPreset}
        onResetCalculated={() => recompute(timeIn, timeOut, breakMinutes, true)}
        onCollapse={() => setIsExpanded(false)}
      />

      <DailyLogShiftFields
        dayStatus={dayStatus}
        timeIn={timeIn}
        timeOut={timeOut}
        breakMinutes={breakMinutes}
        renderedHours={renderedHours}
        onSelectStatus={handleSelectStatus}
        onTimeInChange={(v) => {
          setTimeIn(v);
          setStatusMessage("");
          recompute(v, timeOut, breakMinutes);
        }}
        onTimeOutChange={(v) => {
          setTimeOut(v);
          setStatusMessage("");
          recompute(timeIn, v, breakMinutes);
        }}
        onBreakChange={(v) => {
          setBreakMinutes(v);
          setStatusMessage("");
          recompute(timeIn, timeOut, v);
        }}
        onHoursChange={(v) => {
          setIsManualOverride(true);
          setStatusMessage("");
          setRenderedHours(v);
        }}
      />

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="daily-summary">Summary</Label>
            <CharCounter current={summary.length} max={2000} />
          </div>
          {photoNotes.length > 0 ? (
            <button
              type="button"
              onClick={handleFillFromPhotoNotes}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-accent-soft"
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              From photo notes
            </button>
          ) : null}
        </div>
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
          placeholder={
            isNonWorking
              ? "Optional note (e.g., holiday name or leave reason)..."
              : "Tasks completed, issues resolved, or deliverables..."
          }
          className="flex min-h-[80px] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 [field-sizing:content] sm:text-[13px]"
        />
      </div>

      <DailyLogFormFooter
        errorMessage={errorMessage}
        statusMessage={statusMessage}
        hasSavedLog={hasSavedLog}
        isDirty={isDirty}
        isSaving={isSaving}
        isDeleting={isDeleting}
        onRequestDelete={() => void handleDeleteLog()}
      />
    </form>
  );
}
