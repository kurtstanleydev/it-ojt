import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";

export interface ReviewDateGroup {
  logDate: string;
  label: string;
  items: ReviewQueuePhotoItem[];
}

export function formatReviewTimePht(iso: string): string {
  const { timeHHmm } = toManilaDateParts(iso);
  return `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
}

export function formatReviewFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 KB";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
}

export function formatReviewedTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  const parts = toManilaDateParts(iso);
  const time = `${parts.timeHHmm.slice(0, 2)}:${parts.timeHHmm.slice(2, 4)}`;
  return `${formatDayHeading(parts.logDate)} · ${time} PHT`;
}

export function groupReviewItemsByDate(
  items: ReviewQueuePhotoItem[],
): ReviewDateGroup[] {
  const groups = new Map<string, ReviewQueuePhotoItem[]>();
  for (const item of items) {
    const existing = groups.get(item.log_date);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(item.log_date, [item]);
    }
  }

  return Array.from(groups.entries()).map(([logDate, groupItems]) => ({
    logDate,
    label: formatDayHeading(logDate),
    items: groupItems,
  }));
}

export function getNextActiveReviewId(
  visibleItems: ReviewQueuePhotoItem[],
  removedIds: ReadonlySet<string>,
  currentActiveId: string | null,
): string | null {
  if (visibleItems.length === 0) return null;
  const currentIndex = currentActiveId
    ? visibleItems.findIndex((item) => item.id === currentActiveId)
    : -1;

  if (currentIndex === -1) {
    return visibleItems.find((item) => !removedIds.has(item.id))?.id ?? null;
  }

  for (let i = currentIndex + 1; i < visibleItems.length; i += 1) {
    const candidate = visibleItems[i];
    if (candidate && !removedIds.has(candidate.id)) {
      return candidate.id;
    }
  }

  for (let i = currentIndex - 1; i >= 0; i -= 1) {
    const candidate = visibleItems[i];
    if (candidate && !removedIds.has(candidate.id)) {
      return candidate.id;
    }
  }

  return null;
}
