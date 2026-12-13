import type { OjtPaceProjection } from "@/lib/time";

export interface OjtProgressSummary {
  totalRendered: number;
  requiredHours: number;
  remainingHours: number;
  percentComplete: number;
  isComplete: boolean;
  pace?: OjtPaceProjection | null;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function roundHours(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
  weekday: number;
} {
  const [y = 1970, m = 1, d = 1] = dateStr.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  return { year: y, month: m, day: d, weekday };
}

export function formatMonthHeading(yearMonth: string): string {
  const [y = 1970, m = 1] = yearMonth.split("-").map(Number);
  const label = LONG_MONTHS[m - 1] ?? "Month";
  return `${label} ${y}`;
}

export function formatDayHeading(dateStr: string): string {
  const { month, day, weekday } = parseDateParts(dateStr);
  const wk = SHORT_WEEKDAYS[weekday] ?? "";
  const mo = SHORT_MONTHS[month - 1] ?? "";
  return `${wk}, ${mo} ${day}`;
}

export function formatDateRangeLabel(startDate: string, endDate: string): string {
  const s = parseDateParts(startDate);
  const e = parseDateParts(endDate);
  const sMonth = SHORT_MONTHS[s.month - 1] ?? "";
  const eMonth = SHORT_MONTHS[e.month - 1] ?? "";

  if (startDate === endDate) {
    return `${sMonth} ${s.day}, ${s.year}`;
  }
  if (s.year === e.year && s.month === e.month) {
    return `${sMonth} ${s.day}–${e.day}, ${s.year}`;
  }
  if (s.year === e.year) {
    return `${sMonth} ${s.day} – ${eMonth} ${e.day}, ${s.year}`;
  }
  return `${sMonth} ${s.day}, ${s.year} – ${eMonth} ${e.day}, ${e.year}`;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [y = 2026, m = 1] = yearMonth.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1 + deltaMonths, 1, 12, 0, 0));
  const nextYear = String(shifted.getUTCFullYear()).padStart(4, "0");
  const nextMonth = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  return `${nextYear}-${nextMonth}`;
}

export function getMonthDateRange(yearMonth: string): {
  monthStart: string;
  monthEnd: string;
} {
  const [y = 2026, m = 1] = yearMonth.split("-").map(Number);
  const monthPadded = String(m).padStart(2, "0");
  const lastDay = new Date(Date.UTC(y, m, 0, 12, 0, 0)).getUTCDate();
  return {
    monthStart: `${y}-${monthPadded}-01`,
    monthEnd: `${y}-${monthPadded}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function formatShortCalendarDate(dateStr: string): string {
  const { month, day, year } = parseDateParts(dateStr);
  const mon = SHORT_MONTHS[month - 1] ?? "Jan";
  return `${mon} ${day}, ${year}`;
}

export function summarizeOjtProgress(
  totalRenderedHours: number,
  requiredHours: number,
  pace?: OjtPaceProjection | null,
): OjtProgressSummary {
  const safeRendered = Math.max(0, roundHours(totalRenderedHours));
  const safeRequired = Math.max(0.01, roundHours(requiredHours));
  const remainingHours = Math.max(0, roundHours(safeRequired - safeRendered));
  const rawPct = (safeRendered / safeRequired) * 100;
  const percentComplete = Math.min(100, Math.round(rawPct * 10) / 10);

  return {
    totalRendered: safeRendered,
    requiredHours: safeRequired,
    remainingHours,
    percentComplete,
    isComplete: safeRendered >= safeRequired,
    ...(pace !== undefined ? { pace } : {}),
  };
}
