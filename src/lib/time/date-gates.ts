import { isNonWorkingDayStatus } from "@/lib/daily-log/constants";
import { getTodayInManila, toManilaDateParts } from "@/lib/time/manila";
import {
  addCalendarDays,
  calendarDaysBetween,
  isValidCalendarDate,
} from "@/lib/time/ojt-calendar";
import type { DailyLogStatus } from "@/types/database.types";

export const MIN_WORKSPACE_LOG_DATE = "2020-01-01";
export const MAX_REPORT_RANGE_DAYS = 366;
export const MAX_UPLOAD_BATCH_SIZE = 30;

export type DateGateFailureCode = "invalid" | "too_old" | "future";

export type DateGateResult =
  | { ok: true }
  | { ok: false; code: DateGateFailureCode; message: string };

export function validateLogDateBounds(
  logDate: string,
  now?: Date,
): DateGateResult {
  if (!isValidCalendarDate(logDate)) {
    return {
      ok: false,
      code: "invalid",
      message: "Enter a valid YYYY-MM-DD date.",
    };
  }
  if (logDate < MIN_WORKSPACE_LOG_DATE) {
    return {
      ok: false,
      code: "too_old",
      message: "Date must be on or after Jan 1, 2020.",
    };
  }
  const todayManila = getTodayInManila(now);
  if (logDate > todayManila) {
    return {
      ok: false,
      code: "future",
      message: "Future dates cannot be logged yet.",
    };
  }
  return { ok: true };
}

export function validateCapturedAtBounds(
  capturedAtIso: string,
  now?: Date,
): DateGateResult {
  const parsed = new Date(capturedAtIso);
  if (Number.isNaN(parsed.getTime())) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid capture timestamp.",
    };
  }
  const { logDate } = toManilaDateParts(parsed);
  return validateLogDateBounds(logDate, now);
}

export function isPreOjtDate(
  logDate: string,
  ojtStartDate: string | null | undefined,
): boolean {
  if (!ojtStartDate || !isValidCalendarDate(logDate) || !isValidCalendarDate(ojtStartDate)) {
    return false;
  }
  return logDate < ojtStartDate;
}

export function clampReportDateRange(
  dateFrom: string | null,
  dateTo: string | null,
): {
  dateFrom: string | null;
  dateTo: string | null;
  wasSwapped: boolean;
  wasClamped: boolean;
} {
  let from = dateFrom && isValidCalendarDate(dateFrom) ? dateFrom : null;
  let to = dateTo && isValidCalendarDate(dateTo) ? dateTo : null;
  let wasSwapped = false;
  let wasClamped = false;

  if (from && to && from > to) {
    [from, to] = [to, from];
    wasSwapped = true;
  }

  if (from && to) {
    const spanDays = calendarDaysBetween(from, to) + 1;
    if (spanDays > MAX_REPORT_RANGE_DAYS) {
      to = addCalendarDays(from, MAX_REPORT_RANGE_DAYS - 1);
      wasClamped = true;
    }
  }

  return { dateFrom: from, dateTo: to, wasSwapped, wasClamped };
}

function parseClockMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function validateShiftTimesAndHours(input: {
  dayStatus: DailyLogStatus;
  timeIn: string | null | undefined;
  timeOut: string | null | undefined;
  breakMinutes: number;
  renderedHours: number;
}): { ok: true } | { ok: false; field: "renderedHours" | "timeOut" | "breakMinutes"; message: string } {
  if (isNonWorkingDayStatus(input.dayStatus)) {
    if (input.renderedHours > 0) {
      return {
        ok: false,
        field: "renderedHours",
        message: "Non-working days must have 0 rendered hours.",
      };
    }
    return { ok: true };
  }

  if (input.timeIn && input.timeOut) {
    const inMin = parseClockMinutes(input.timeIn);
    const outMin = parseClockMinutes(input.timeOut);
    if (inMin !== null && outMin !== null) {
      if (outMin <= inMin) {
        return {
          ok: false,
          field: "timeOut",
          message: "Time out must be later than time in.",
        };
      }
      const durationMinutes = outMin - inMin;
      if (input.breakMinutes >= durationMinutes) {
        return {
          ok: false,
          field: "breakMinutes",
          message: "Break minutes must be shorter than the shift duration.",
        };
      }
    }
  }

  return { ok: true };
}
