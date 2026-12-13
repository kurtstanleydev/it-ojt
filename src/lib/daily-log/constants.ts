import type { DailyLogStatus } from "@/types/database.types";

export const DAILY_LOG_STATUSES = [
  "regular",
  "wfh",
  "holiday",
  "leave",
  "absent",
  "suspended",
] as const;

export const DAY_STATUS_META: Record<
  DailyLogStatus,
  { label: string; shortLabel: string; nonWorking: boolean }
> = {
  regular: { label: "On-site", shortLabel: "On-site", nonWorking: false },
  wfh: { label: "WFH", shortLabel: "WFH", nonWorking: false },
  holiday: { label: "Holiday", shortLabel: "Holiday", nonWorking: true },
  leave: { label: "Leave", shortLabel: "Leave", nonWorking: true },
  absent: { label: "Absent", shortLabel: "Absent", nonWorking: true },
  suspended: { label: "Suspended", shortLabel: "Suspended", nonWorking: true },
};

export function normalizeDayStatus(raw: unknown): DailyLogStatus {
  if (
    typeof raw === "string" &&
    (DAILY_LOG_STATUSES as readonly string[]).includes(raw)
  ) {
    return raw as DailyLogStatus;
  }
  return "regular";
}

export function isNonWorkingDayStatus(status: DailyLogStatus): boolean {
  return DAY_STATUS_META[status].nonWorking;
}

export function buildSummaryFromPhotoNotes(
  captions: readonly string[],
  existingSummary: string,
  maxLength = 2000,
): string {
  const existingLines = new Set(
    existingSummary
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, "").trim().toLowerCase())
      .filter(Boolean),
  );

  const uniqueNew: string[] = [];
  for (const raw of captions) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (existingLines.has(key)) continue;
    existingLines.add(key);
    uniqueNew.push(cleaned);
  }

  if (uniqueNew.length === 0) {
    return existingSummary;
  }

  const formatted =
    uniqueNew.length === 1 && !existingSummary.trim()
      ? uniqueNew[0]!
      : uniqueNew.map((line) => `- ${line}`).join("\n");

  const combined = existingSummary.trim()
    ? `${existingSummary.trim()}\n${formatted}`
    : formatted;

  return combined.slice(0, maxLength);
}
