import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import {
  MAX_UPLOAD_BATCH_SIZE,
  validateLogDateBounds,
  type DateGateResult,
} from "@/lib/time/date-gates";

export function isActionableStatus(status: UploadQueueItem["status"]): boolean {
  return status === "ready" || status === "error";
}

export function getFileSignature(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

export function dedupeAndCapUploadFiles(
  incomingFiles: File[],
  existingItems: readonly UploadQueueItem[],
  maxBatchSize = MAX_UPLOAD_BATCH_SIZE,
): {
  accepted: File[];
  skippedDuplicates: number;
  skippedOverflow: number;
  notice: string | null;
} {
  const seen = new Set(existingItems.map((item) => getFileSignature(item.file)));
  const uniqueIncoming: File[] = [];
  let skippedDuplicates = 0;

  for (const file of incomingFiles) {
    const sig = getFileSignature(file);
    if (seen.has(sig)) {
      skippedDuplicates += 1;
      continue;
    }
    seen.add(sig);
    uniqueIncoming.push(file);
  }

  const accepted = uniqueIncoming.slice(0, maxBatchSize);
  const skippedOverflow = Math.max(0, uniqueIncoming.length - accepted.length);

  const parts: string[] = [];
  if (skippedDuplicates > 0) {
    parts.push(
      `Skipped ${skippedDuplicates} duplicate ${skippedDuplicates === 1 ? "file" : "files"}`,
    );
  }
  if (skippedOverflow > 0) {
    parts.push(
      `Added first ${maxBatchSize} photos (${skippedOverflow} left for next batch)`,
    );
  }

  return {
    accepted,
    skippedDuplicates,
    skippedOverflow,
    notice: parts.length > 0 ? parts.join(" · ") : null,
  };
}

export function getItemDateGate(
  item: Pick<UploadQueueItem, "logDate" | "status">,
): DateGateResult {
  if (item.status === "uploaded") {
    return { ok: true };
  }
  return validateLogDateBounds(item.logDate);
}

export function formatShortDateSpan(dates: string[]): string | null {
  if (dates.length === 0) return null;
  const formatShort = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(probe);
  };
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (!first || !last) return null;
  if (first === last) return formatShort(first);
  return `${formatShort(first)}–${formatShort(last)}`;
}
