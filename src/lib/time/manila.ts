export const WORKSPACE_TIMEZONE = "Asia/Manila";
export const MANILA_UTC_OFFSET = "+08:00";

export interface ManilaDateParts {
  logDate: string;
  yearMonth: string;
  capturedHour: number;
  timeHHmm: string;
}

export interface ExifCaptureInput {
  dateTimeOriginal?: string | Date | null;
  offsetTimeOriginal?: string | null;
  fallbackTimestampMs?: number | null;
  now?: Date;
}

const manilaPartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: WORKSPACE_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const EXIF_NAIVE_REGEX =
  /^(\d{4})[:-](\d{2})[:-](\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/;

const EXIF_WITH_TZ_REGEX =
  /^(\d{4})[:-](\d{2})[:-](\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|z|[+-]\d{2}:?\d{2})$/;

const OFFSET_REGEX = /^([+-])(\d{2}):?(\d{2})$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function isValidClockTime(hour: number, minute: number, second: number): boolean {
  return (
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    second >= 0 &&
    second <= 59
  );
}

function normalizeUtcOffset(offset: string | null | undefined): string | null {
  if (!offset) {
    return null;
  }
  const trimmed = offset.trim();
  if (trimmed === "Z" || trimmed === "z") {
    return "Z";
  }
  const match = OFFSET_REGEX.exec(trimmed);
  if (!match) {
    return null;
  }
  const [, sign, hhStr, mmStr] = match;
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (hh > 14 || mm > 59) {
    return null;
  }
  return `${sign}${hhStr}:${mmStr}`;
}

export function toManilaDateParts(instant: Date | string): ManilaDateParts {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Invalid timestamp provided to toManilaDateParts");
  }

  const parts = manilaPartsFormatter.formatToParts(date);
  const lookup = new Map<string, string>();
  for (const part of parts) {
    if (part.type !== "literal") {
      lookup.set(part.type, part.value);
    }
  }

  const year = lookup.get("year");
  const month = lookup.get("month");
  const day = lookup.get("day");
  const rawHour = lookup.get("hour");
  const minute = lookup.get("minute");

  if (!year || !month || !day || !rawHour || !minute) {
    throw new Error("Failed to extract Asia/Manila date parts");
  }

  const capturedHour = Number(rawHour) % 24;
  const hourPadded = String(capturedHour).padStart(2, "0");

  return {
    logDate: `${year}-${month}-${day}`,
    yearMonth: `${year}-${month}`,
    capturedHour,
    timeHHmm: `${hourPadded}${minute}`,
  };
}

export function getTodayInManila(now: Date = new Date()): string {
  return toManilaDateParts(now).logDate;
}

export function getCurrentManilaTimeHHmm(now: Date = new Date()): string {
  const { timeHHmm } = toManilaDateParts(now);
  return `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
}

export function getManilaGreeting(
  now: Date = new Date(),
): "Good morning" | "Good afternoon" | "Good evening" {
  const { capturedHour } = toManilaDateParts(now);
  if (capturedHour < 12) {
    return "Good morning";
  }
  if (capturedHour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

export type ExifCaptureSource = "exif" | "file" | "now";

export function parseExifCaptureInstantWithSource(input: ExifCaptureInput): {
  date: Date;
  source: ExifCaptureSource;
} {
  const { dateTimeOriginal, offsetTimeOriginal, fallbackTimestampMs, now } =
    input;

  if (dateTimeOriginal instanceof Date && !Number.isNaN(dateTimeOriginal.getTime())) {
    return { date: dateTimeOriginal, source: "exif" };
  }

  if (typeof dateTimeOriginal === "string") {
    const trimmed = dateTimeOriginal.trim();

    const tzMatch = EXIF_WITH_TZ_REGEX.exec(trimmed);
    if (tzMatch) {
      const [, y, m, d, hh, mm, ss = "00", ms, rawTz] = tzMatch;
      const offset = normalizeUtcOffset(rawTz);
      if (
        y &&
        m &&
        d &&
        hh &&
        mm &&
        offset &&
        isValidCalendarDate(Number(y), Number(m), Number(d)) &&
        isValidClockTime(Number(hh), Number(mm), Number(ss))
      ) {
        const frac = ms ? `.${ms.slice(0, 3)}` : "";
        const parsed = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}${frac}${offset}`);
        if (!Number.isNaN(parsed.getTime())) {
          return { date: parsed, source: "exif" };
        }
      }
    }

    const naiveMatch = EXIF_NAIVE_REGEX.exec(trimmed);
    if (naiveMatch) {
      const [, y, m, d, hh, mm, ss = "00", ms] = naiveMatch;
      if (
        y &&
        m &&
        d &&
        hh &&
        mm &&
        isValidCalendarDate(Number(y), Number(m), Number(d)) &&
        isValidClockTime(Number(hh), Number(mm), Number(ss))
      ) {
        const offset = normalizeUtcOffset(offsetTimeOriginal) ?? MANILA_UTC_OFFSET;
        const frac = ms ? `.${ms.slice(0, 3)}` : "";
        const parsed = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}${frac}${offset}`);
        if (!Number.isNaN(parsed.getTime())) {
          return { date: parsed, source: "exif" };
        }
      }
    }
  }

  if (
    typeof fallbackTimestampMs === "number" &&
    Number.isFinite(fallbackTimestampMs) &&
    fallbackTimestampMs > 0
  ) {
    const fallbackDate = new Date(fallbackTimestampMs);
    if (!Number.isNaN(fallbackDate.getTime())) {
      return { date: fallbackDate, source: "file" };
    }
  }

  return { date: now ?? new Date(), source: "now" };
}

export function parseExifCaptureInstant(input: ExifCaptureInput): Date {
  return parseExifCaptureInstantWithSource(input).date;
}
