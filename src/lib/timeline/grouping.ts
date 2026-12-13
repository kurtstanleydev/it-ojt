import {
  addCalendarDays,
  calendarDaysBetween,
  getIsoWeekBounds,
  getMonthWeekSlices,
  getOjtWeekNumber,
  type OjtPaceProjection,
} from "@/lib/time";
import type { DailyLogStatus, PhotoApprovalStatus } from "@/types/database.types";

export interface DailyLogSummaryItem {
  id: string;
  user_id: string;
  log_date: string;
  time_in: string | null;
  time_out: string | null;
  break_minutes: number;
  rendered_hours: number;
  day_status?: DailyLogStatus;
  summary: string;
  authorName?: string;
}

export interface TimelinePhotoItem {
  id: string;
  user_id: string;
  r2_key: string;
  thumb_r2_key: string;
  captured_at: string;
  log_date: string;
  captured_hour: number;
  caption: string;
  tags: string[];
  width: number | null;
  height: number | null;
  size_bytes: number;
  status?: PhotoApprovalStatus;
  review_note?: string;
  authorName?: string;
  thumbUrl?: string;
  fullUrl?: string;
}

export interface DayBucketModel {
  date: string;
  logs: DailyLogSummaryItem[];
  photos: TimelinePhotoItem[];
  renderedHours: number;
  photoCount: number;
}

export interface WeekGroupModel {
  isoWeekStart: string;
  isoWeekEnd: string;
  clippedStart: string;
  clippedEnd: string;
  isPartial: boolean;
  ojtWeekNumber: number | null;
  renderedHours: number;
  photoCount: number;
  days: DayBucketModel[];
}

export interface MonthTimelineModel {
  yearMonth: string;
  monthStart: string;
  monthEnd: string;
  monthRenderedHours: number;
  monthPhotoCount: number;
  weeks: WeekGroupModel[];
}

export interface WeekTimelineModel {
  weekStart: string;
  weekEnd: string;
  ojtWeekNumber: number | null;
  weekRenderedHours: number;
  weekPhotoCount: number;
  days: DayBucketModel[];
}

export interface HourBucketModel {
  hour: number;
  label: string;
  photos: TimelinePhotoItem[];
}

export interface OjtProgressSummary {
  totalRendered: number;
  requiredHours: number;
  remainingHours: number;
  percentComplete: number;
  isComplete: boolean;
  pace?: OjtPaceProjection | null;
}

export interface MonthFolderSummary {
  yearMonth: string;
  label: string;
  dayCount: number;
  renderedHours: number;
  photoCount: number;
  noteCount: number;
  pendingCount: number;
  rejectedCount: number;
  previewThumbKeys: string[];
  previewThumbUrls: string[];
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

function roundHours(value: number): number {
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

export function groupMonthTimeline(
  yearMonth: string,
  ojtStartDate: string | null | undefined,
  dailyLogs: DailyLogSummaryItem[],
  photos: TimelinePhotoItem[],
): MonthTimelineModel {
  const { monthStart, monthEnd } = getMonthDateRange(yearMonth);
  const slices = getMonthWeekSlices(yearMonth, ojtStartDate);

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  for (const log of dailyLogs) {
    if (log.log_date < monthStart || log.log_date > monthEnd) {
      continue;
    }
    const existing = logsByDate.get(log.log_date) ?? [];
    existing.push(log);
    logsByDate.set(log.log_date, existing);
  }

  const photosByDate = new Map<string, TimelinePhotoItem[]>();
  for (const photo of photos) {
    if (photo.log_date < monthStart || photo.log_date > monthEnd) {
      continue;
    }
    const existing = photosByDate.get(photo.log_date) ?? [];
    existing.push(photo);
    photosByDate.set(photo.log_date, existing);
  }

  let monthRenderedHours = 0;
  let monthPhotoCount = 0;

  const weeks: WeekGroupModel[] = slices.map((slice) => {
    const days: DayBucketModel[] = [];
    const spanDays = calendarDaysBetween(slice.clippedStart, slice.clippedEnd);

    for (let offset = spanDays; offset >= 0; offset -= 1) {
      const date = addCalendarDays(slice.clippedStart, offset);
      const dayLogs = logsByDate.get(date) ?? [];
      const dayPhotos = (photosByDate.get(date) ?? []).sort((a, b) =>
        a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0,
      );

      if (dayLogs.length === 0 && dayPhotos.length === 0) {
        continue;
      }

      const renderedHours = roundHours(
        dayLogs.reduce((sum, item) => sum + Number(item.rendered_hours), 0),
      );
      days.push({
        date,
        logs: dayLogs,
        photos: dayPhotos,
        renderedHours,
        photoCount: dayPhotos.length,
      });
    }

    const weekRenderedHours = roundHours(
      days.reduce((sum, day) => sum + day.renderedHours, 0),
    );
    const weekPhotoCount = days.reduce((sum, day) => sum + day.photoCount, 0);

    monthRenderedHours = roundHours(monthRenderedHours + weekRenderedHours);
    monthPhotoCount += weekPhotoCount;

    return {
      isoWeekStart: slice.isoWeekStart,
      isoWeekEnd: slice.isoWeekEnd,
      clippedStart: slice.clippedStart,
      clippedEnd: slice.clippedEnd,
      isPartial: slice.isPartial,
      ojtWeekNumber: slice.ojtWeekNumber,
      renderedHours: weekRenderedHours,
      photoCount: weekPhotoCount,
      days,
    };
  });

  // Newest week first for rapid mobile scanning during OJT
  weeks.reverse();

  return {
    yearMonth,
    monthStart,
    monthEnd,
    monthRenderedHours,
    monthPhotoCount,
    weeks,
  };
}

export function groupWeekTimeline(
  weekDate: string,
  ojtStartDate: string | null | undefined,
  dailyLogs: DailyLogSummaryItem[],
  photos: TimelinePhotoItem[],
): WeekTimelineModel {
  const { weekStart, weekEnd } = getIsoWeekBounds(weekDate);

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  for (const log of dailyLogs) {
    if (log.log_date < weekStart || log.log_date > weekEnd) {
      continue;
    }
    const existing = logsByDate.get(log.log_date) ?? [];
    existing.push(log);
    logsByDate.set(log.log_date, existing);
  }

  const photosByDate = new Map<string, TimelinePhotoItem[]>();
  for (const photo of photos) {
    if (photo.log_date < weekStart || photo.log_date > weekEnd) {
      continue;
    }
    const existing = photosByDate.get(photo.log_date) ?? [];
    existing.push(photo);
    photosByDate.set(photo.log_date, existing);
  }

  const days: DayBucketModel[] = [];
  let weekRenderedHours = 0;
  let weekPhotoCount = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const date = addCalendarDays(weekStart, offset);
    const dayLogs = logsByDate.get(date) ?? [];
    const dayPhotos = (photosByDate.get(date) ?? []).sort((a, b) =>
      a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0,
    );
    const renderedHours = roundHours(
      dayLogs.reduce((sum, item) => sum + Number(item.rendered_hours), 0),
    );

    weekRenderedHours = roundHours(weekRenderedHours + renderedHours);
    weekPhotoCount += dayPhotos.length;

    days.push({
      date,
      logs: dayLogs,
      photos: dayPhotos,
      renderedHours,
      photoCount: dayPhotos.length,
    });
  }

  return {
    weekStart,
    weekEnd,
    ojtWeekNumber: getOjtWeekNumber(ojtStartDate, weekEnd),
    weekRenderedHours,
    weekPhotoCount,
    days,
  };
}

export function groupPhotosByHour(
  photos: TimelinePhotoItem[],
): HourBucketModel[] {
  const buckets = new Map<number, TimelinePhotoItem[]>();

  for (const photo of photos) {
    const hour = Math.max(0, Math.min(23, Math.floor(photo.captured_hour)));
    const existing = buckets.get(hour) ?? [];
    existing.push(photo);
    buckets.set(hour, existing);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([hour, items]) => ({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      photos: items.sort((a, b) =>
        a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0,
      ),
    }));
}

export function groupMonthFolders(
  logs: Array<{ log_date: string; rendered_hours: number; summary: string }>,
  photos: Array<{
    log_date: string;
    thumb_r2_key: string;
    caption: string;
    status?: PhotoApprovalStatus;
  }>,
  maxPreviewThumbs = 3,
): MonthFolderSummary[] {
  interface MutableFolder {
    days: Set<string>;
    renderedHours: number;
    photoCount: number;
    noteCount: number;
    pendingCount: number;
    rejectedCount: number;
    previewThumbKeys: string[];
  }

  const byMonth = new Map<string, MutableFolder>();

  function getOrCreate(yearMonth: string): MutableFolder {
    let entry = byMonth.get(yearMonth);
    if (!entry) {
      entry = {
        days: new Set<string>(),
        renderedHours: 0,
        photoCount: 0,
        noteCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
        previewThumbKeys: [],
      };
      byMonth.set(yearMonth, entry);
    }
    return entry;
  }

  for (const log of logs) {
    const ym = log.log_date.slice(0, 7);
    const folder = getOrCreate(ym);
    folder.days.add(log.log_date);
    folder.renderedHours = roundHours(
      folder.renderedHours + Number(log.rendered_hours),
    );
    if (log.summary.trim().length > 0) {
      folder.noteCount += 1;
    }
  }

  for (const photo of photos) {
    const ym = photo.log_date.slice(0, 7);
    const folder = getOrCreate(ym);
    folder.days.add(photo.log_date);
    folder.photoCount += 1;
    if (photo.caption.trim().length > 0) {
      folder.noteCount += 1;
    }
    if (photo.status === "pending") {
      folder.pendingCount += 1;
    } else if (photo.status === "rejected") {
      folder.rejectedCount += 1;
    }
    if (
      photo.thumb_r2_key &&
      folder.previewThumbKeys.length < maxPreviewThumbs
    ) {
      folder.previewThumbKeys.push(photo.thumb_r2_key);
    }
  }

  return [...byMonth.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([yearMonth, folder]) => ({
      yearMonth,
      label: formatMonthHeading(yearMonth),
      dayCount: folder.days.size,
      renderedHours: folder.renderedHours,
      photoCount: folder.photoCount,
      noteCount: folder.noteCount,
      pendingCount: folder.pendingCount,
      rejectedCount: folder.rejectedCount,
      previewThumbKeys: folder.previewThumbKeys,
      previewThumbUrls: [],
    }));
}
