import {
  calculateRenderedHours,
  validateLogDateBounds,
  validateShiftTimesAndHours,
} from "@/lib/time";
import type { DailyLogSummaryItem } from "@/lib/timeline/grouping";
import type { DailyLogStatus } from "@/types/database.types";

export interface SavedDailyLogValues {
  time_in: string | null;
  time_out: string | null;
  break_minutes: number;
  rendered_hours: number;
  day_status: DailyLogStatus;
  summary: string;
}

export function toHtmlTimeInput(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : "";
}

export function isInitiallyOverridden(
  initialLog: DailyLogSummaryItem | null,
  defaultBreakMinutes: number,
): boolean {
  if (!initialLog || !initialLog.time_in || !initialLog.time_out) return false;
  const expected = calculateRenderedHours(
    initialLog.time_in.slice(0, 5),
    initialLog.time_out.slice(0, 5),
    initialLog.break_minutes ?? defaultBreakMinutes,
  );
  return Math.abs(expected - Number(initialLog.rendered_hours)) > 0.01;
}

export function validateDailyLogClientInput(input: {
  logDate: string;
  dayStatus: DailyLogStatus;
  timeIn: string | null;
  timeOut: string | null;
  breakMinutes: number;
  renderedHours: number;
}): string | null {
  const dateCheck = validateLogDateBounds(input.logDate);
  if (!dateCheck.ok) return dateCheck.message;
  const shiftCheck = validateShiftTimesAndHours(input);
  return shiftCheck.ok ? null : shiftCheck.message;
}

export interface DailyLogDraft {
  timeIn: string;
  timeOut: string;
  breakMinutes: string;
  renderedHours: string;
  dayStatus: DailyLogStatus;
  summary: string;
  updatedAt: number;
}

const DRAFT_PREFIX = "it-ojt.daily-log-draft:";
const MAX_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) listener();
}

export function subscribeDailyLogDraft(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getDraftKey(userId: string | undefined, logDate: string): string {
  return `${DRAFT_PREFIX}${userId ?? "me"}:${logDate}`;
}

export function readRawDailyLogDraft(
  userId: string | undefined,
  logDate: string,
): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(getDraftKey(userId, logDate));
  } catch {
    return null;
  }
}

export function parseDailyLogDraft(raw: string | null): DailyLogDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<DailyLogDraft>;
    if (
      typeof parsed.updatedAt !== "number" ||
      Date.now() - parsed.updatedAt > MAX_DRAFT_AGE_MS
    ) {
      return null;
    }
    return {
      timeIn: typeof parsed.timeIn === "string" ? parsed.timeIn : "",
      timeOut: typeof parsed.timeOut === "string" ? parsed.timeOut : "",
      breakMinutes: typeof parsed.breakMinutes === "string" ? parsed.breakMinutes : "60",
      renderedHours: typeof parsed.renderedHours === "string" ? parsed.renderedHours : "0.0",
      dayStatus: (parsed.dayStatus ?? "regular") as DailyLogStatus,
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function saveDailyLogDraft(
  userId: string | undefined,
  logDate: string,
  draft: Omit<DailyLogDraft, "updatedAt">,
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: DailyLogDraft = { ...draft, updatedAt: Date.now() };
    window.localStorage.setItem(getDraftKey(userId, logDate), JSON.stringify(payload));
    notifyListeners();
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

export function clearDailyLogDraft(
  userId: string | undefined,
  logDate: string,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getDraftKey(userId, logDate));
    notifyListeners();
  } catch {
    // Ignore storage errors.
  }
}
