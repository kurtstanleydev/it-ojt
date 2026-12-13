const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const YEAR_MONTH_REGEX = /^(\d{4})-(\d{2})$/;
const TIME_REGEX = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;
const MS_PER_DAY = 86_400_000;
const MIN_CALENDAR_YEAR = 1970;
const MAX_CALENDAR_YEAR = 2100;

export function isValidCalendarDate(dateStr: string | null | undefined): boolean {
  if (!dateStr) {
    return false;
  }
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_CALENDAR_YEAR || year > MAX_CALENDAR_YEAR) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function parseValidCalendarDate(
  raw: string | null | undefined,
  fallback: string,
): string {
  return raw && isValidCalendarDate(raw) ? raw.trim() : fallback;
}

export function parseValidYearMonth(
  raw: string | null | undefined,
  fallback: string,
): string {
  if (!raw) {
    return fallback;
  }
  const trimmed = raw.trim();
  const match = YEAR_MONTH_REGEX.exec(trimmed);
  if (!match) {
    return fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (
    year < MIN_CALENDAR_YEAR ||
    year > MAX_CALENDAR_YEAR ||
    month < 1 ||
    month > 12
  ) {
    return fallback;
  }
  return trimmed;
}

export interface IsoWeekBounds {
  weekStart: string;
  weekEnd: string;
}

export interface MonthWeekSlice {
  isoWeekStart: string;
  isoWeekEnd: string;
  clippedStart: string;
  clippedEnd: string;
  isPartial: boolean;
  ojtWeekNumber: number | null;
}

function parseCalendarDateToUtcNoon(dateStr: string): number {
  const match = DATE_REGEX.exec(dateStr.trim());
  if (!match) {
    throw new RangeError(`Invalid YYYY-MM-DD calendar date: "${dateStr}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const utcMs = Date.UTC(year, month - 1, day, 12, 0, 0);
  const probe = new Date(utcMs);
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new RangeError(`Non-existent calendar date: "${dateStr}"`);
  }
  return utcMs;
}

function formatUtcNoonToCalendarDate(utcMs: number): string {
  const date = new Date(utcMs);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addCalendarDays(dateStr: string, days: number): string {
  const utcMs = parseCalendarDateToUtcNoon(dateStr);
  return formatUtcNoonToCalendarDate(utcMs + days * MS_PER_DAY);
}

export function calendarDaysBetween(startDate: string, endDate: string): number {
  const startMs = parseCalendarDateToUtcNoon(startDate);
  const endMs = parseCalendarDateToUtcNoon(endDate);
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function getIsoWeekBounds(dateStr: string): IsoWeekBounds {
  const utcMs = parseCalendarDateToUtcNoon(dateStr);
  const dayOfWeek = new Date(utcMs).getUTCDay();
  const daysFromMonday = (dayOfWeek + 6) % 7;

  const weekStart = formatUtcNoonToCalendarDate(utcMs - daysFromMonday * MS_PER_DAY);
  const weekEnd = formatUtcNoonToCalendarDate(
    utcMs + (6 - daysFromMonday) * MS_PER_DAY,
  );

  return { weekStart, weekEnd };
}

export function getOjtWeekNumber(
  ojtStartDate: string | null | undefined,
  targetDate: string,
): number | null {
  if (!ojtStartDate) {
    return null;
  }

  if (calendarDaysBetween(ojtStartDate, targetDate) < 0) {
    return null;
  }

  const startMonday = getIsoWeekBounds(ojtStartDate).weekStart;
  const targetMonday = getIsoWeekBounds(targetDate).weekStart;
  return Math.floor(calendarDaysBetween(startMonday, targetMonday) / 7) + 1;
}

export function getMonthWeekSlices(
  yearMonth: string,
  ojtStartDate?: string | null,
): MonthWeekSlice[] {
  const match = YEAR_MONTH_REGEX.exec(yearMonth.trim());
  if (!match) {
    throw new RangeError(`Invalid YYYY-MM yearMonth: "${yearMonth}"`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month in yearMonth: "${yearMonth}"`);
  }

  const monthPadded = String(month).padStart(2, "0");
  const monthStart = `${year}-${monthPadded}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0, 12, 0, 0)).getUTCDate();
  const monthEnd = `${year}-${monthPadded}-${String(lastDay).padStart(2, "0")}`;

  const slices: MonthWeekSlice[] = [];
  let cursorMonday = getIsoWeekBounds(monthStart).weekStart;

  while (calendarDaysBetween(cursorMonday, monthEnd) >= 0) {
    const isoWeekEnd = addCalendarDays(cursorMonday, 6);
    const clippedStart =
      calendarDaysBetween(cursorMonday, monthStart) > 0
        ? monthStart
        : cursorMonday;
    const clippedEnd =
      calendarDaysBetween(monthEnd, isoWeekEnd) > 0 ? monthEnd : isoWeekEnd;

    slices.push({
      isoWeekStart: cursorMonday,
      isoWeekEnd,
      clippedStart,
      clippedEnd,
      isPartial: clippedStart !== cursorMonday || clippedEnd !== isoWeekEnd,
      ojtWeekNumber: getOjtWeekNumber(ojtStartDate, clippedEnd),
    });

    cursorMonday = addCalendarDays(cursorMonday, 7);
  }

  return slices;
}

function parseTimeToMinutes(timeStr: string): number | null {
  const match = TIME_REGEX.exec(timeStr.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] ? Number(match[3]) : 0;

  if (hours > 23 || minutes > 59 || seconds > 59) {
    return null;
  }
  return hours * 60 + minutes + seconds / 60;
}

export function calculateRenderedHours(
  timeIn: string | null | undefined,
  timeOut: string | null | undefined,
  breakMinutes = 60,
): number {
  if (!timeIn || !timeOut) {
    return 0;
  }

  const startMinutes = parseTimeToMinutes(timeIn);
  const endMinutes = parseTimeToMinutes(timeOut);
  if (startMinutes === null || endMinutes === null) {
    return 0;
  }

  const elapsedMinutes = endMinutes - startMinutes;
  if (elapsedMinutes <= 0) {
    return 0;
  }

  const safeBreak = Number.isFinite(breakMinutes) ? Math.max(0, breakMinutes) : 0;
  const netHours = Math.max(0, (elapsedMinutes - safeBreak) / 60);
  return Math.min(24, Math.round(netHours * 100) / 100);
}

export interface OjtPaceProjection {
  avgDailyHours: number;
  weeklyHours: number;
  remainingWorkdays: number;
  estimatedCompletionDate: string;
}

function addWorkdays(startDate: string, workdays: number): string {
  let cursor = startDate;
  let remaining = Math.max(0, workdays);
  while (remaining > 0) {
    cursor = addCalendarDays(cursor, 1);
    const utcMs = parseCalendarDateToUtcNoon(cursor);
    const dow = new Date(utcMs).getUTCDay();
    if (dow !== 0 && dow !== 6) {
      remaining -= 1;
    }
  }
  return cursor;
}

/**
 * Estimates weekly pace and completion date from active logged days (>0h).
 * Requires at least 2 logged working days so single-day outliers don't mislead.
 */
export function computeOjtPaceProjection(params: {
  loggedDays: ReadonlyArray<{ log_date: string; rendered_hours: number }>;
  remainingHours: number;
  todayManila: string;
}): OjtPaceProjection | null {
  const { loggedDays, remainingHours, todayManila } = params;
  if (remainingHours <= 0) {
    return null;
  }

  // Collapse multiple entries per date (defensive) and keep only active working days.
  const hoursByDate = new Map<string, number>();
  for (const row of loggedDays) {
    const hrs = Number(row.rendered_hours);
    if (!Number.isFinite(hrs) || hrs <= 0 || !isValidCalendarDate(row.log_date)) {
      continue;
    }
    hoursByDate.set(row.log_date, (hoursByDate.get(row.log_date) ?? 0) + hrs);
  }

  if (hoursByDate.size < 2) {
    return null;
  }

  // Use the most recent 20 logged working days (~4 weeks) for responsive pace.
  const recentEntries = [...hoursByDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 20);

  const totalRecentHours = recentEntries.reduce((sum, [, h]) => sum + h, 0);
  const avgDailyHours = totalRecentHours / recentEntries.length;
  if (!Number.isFinite(avgDailyHours) || avgDailyHours < 0.5) {
    return null;
  }

  // Count distinct active days per ISO week across recent entries to estimate days/week (clamped 1..6).
  const daysPerWeek = new Map<string, number>();
  for (const [dateStr] of recentEntries) {
    const monday = getIsoWeekBounds(dateStr).weekStart;
    daysPerWeek.set(monday, (daysPerWeek.get(monday) ?? 0) + 1);
  }
  const fullWeeks = [...daysPerWeek.values()];
  const avgDaysPerWeek = Math.min(
    6,
    Math.max(
      1,
      fullWeeks.length >= 2
        ? fullWeeks.reduce((s, n) => s + n, 0) / fullWeeks.length
        : Math.min(5, Math.max(4, recentEntries.length)),
    ),
  );

  const weeklyHours = Math.round(avgDailyHours * avgDaysPerWeek * 10) / 10;
  const remainingWorkdays = Math.min(
    750,
    Math.max(1, Math.ceil(remainingHours / avgDailyHours)),
  );
  const estimatedCompletionDate = addWorkdays(todayManila, remainingWorkdays);

  return {
    avgDailyHours: Math.round(avgDailyHours * 10) / 10,
    weeklyHours,
    remainingWorkdays,
    estimatedCompletionDate,
  };
}
