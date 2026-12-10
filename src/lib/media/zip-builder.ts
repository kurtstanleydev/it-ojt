import { zipSync, type Zippable } from "fflate";
import {
  getIsoWeekBounds,
  getOjtWeekNumber,
  toManilaDateParts,
} from "@/lib/time";

const SIGN_BATCH_SIZE = 100;
const FETCH_CONCURRENCY = 5;

export interface ZipPhotoDescriptor {
  id: string;
  logDate: string;
  capturedAt: string;
  caption: string;
}

export interface ZipProgressState {
  phase: "signing" | "fetching" | "archiving" | "done";
  completed: number;
  total: number;
  failed: number;
}

function slugifyCaption(caption: string): string {
  return caption
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Deterministic archive path matching GEMINI.md §7:
 * {YYYY-MM}/Week-{N}_{start}_to_{end}/{YYYY-MM-DD}/{HHmm}_{slug-or-id}.webp
 */
export function buildArchivePath(
  photo: ZipPhotoDescriptor,
  ojtStartDate: string | null | undefined,
  usedPaths?: Set<string>,
): string {
  const yearMonth = photo.logDate.slice(0, 7);
  const { weekStart, weekEnd } = getIsoWeekBounds(photo.logDate);
  const ojtWeek = getOjtWeekNumber(ojtStartDate, photo.logDate);
  const weekFolder = ojtWeek
    ? `Week-${ojtWeek}_${weekStart}_to_${weekEnd}`
    : `Pre-OJT_${weekStart}_to_${weekEnd}`;

  const { timeHHmm } = toManilaDateParts(photo.capturedAt);
  const shortId = photo.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "photo";
  const slug = slugifyCaption(photo.caption);
  const baseName = slug ? `${timeHHmm}_${slug}` : `${timeHHmm}_${shortId}`;

  const dir = `${yearMonth}/${weekFolder}/${photo.logDate}`;
  let candidate = `${dir}/${baseName}.webp`;

  if (usedPaths) {
    if (usedPaths.has(candidate)) {
      candidate = `${dir}/${baseName}_${shortId}.webp`;
    }
    let counter = 2;
    while (usedPaths.has(candidate)) {
      candidate = `${dir}/${baseName}_${shortId}_${counter}.webp`;
      counter += 1;
    }
    usedPaths.add(candidate);
  }

  return candidate;
}

export async function downloadPhotosAsZip(params: {
  photos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null | undefined;
  onProgress?: (state: ZipProgressState) => void;
}): Promise<{ downloaded: number; failed: number }> {
  const { photos, zipFilename, ojtStartDate, onProgress } = params;
  if (photos.length === 0) {
    return { downloaded: 0, failed: 0 };
  }

  onProgress?.({
    phase: "signing",
    completed: 0,
    total: photos.length,
    failed: 0,
  });

  const signedUrlById = new Map<string, string>();
  for (let i = 0; i < photos.length; i += SIGN_BATCH_SIZE) {
    const batch = photos.slice(i, i + SIGN_BATCH_SIZE);
    const response = await fetch("/api/media/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        photoIds: batch.map((p) => p.id),
        variant: "full",
      }),
    });

    if (!response.ok) {
      throw new Error("Unable to prepare photo download links.");
    }

    const payload = (await response.json()) as {
      urls?: Record<string, { fullUrl?: string }>;
    };

    for (const [id, entry] of Object.entries(payload.urls ?? {})) {
      if (entry.fullUrl) {
        signedUrlById.set(id, entry.fullUrl);
      }
    }
  }

  const archiveMap: Zippable = {};
  const usedPaths = new Set<string>();
  let completed = 0;
  let failed = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < photos.length) {
      const current = photos[cursor];
      cursor += 1;
      if (!current) {
        continue;
      }

      const url = signedUrlById.get(current.id);
      if (!url) {
        failed += 1;
        onProgress?.({
          phase: "fetching",
          completed,
          total: photos.length,
          failed,
        });
        continue;
      }

      try {
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        const archivePath = buildArchivePath(current, ojtStartDate, usedPaths);
        archiveMap[archivePath] = [bytes, { level: 0 }];
        completed += 1;
      } catch {
        failed += 1;
      }

      onProgress?.({
        phase: "fetching",
        completed,
        total: photos.length,
        failed,
      });
    }
  }

  const workerCount = Math.min(FETCH_CONCURRENCY, photos.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  if (completed === 0) {
    throw new Error(
      "No photos could be downloaded. Check your connection and try again.",
    );
  }

  onProgress?.({
    phase: "archiving",
    completed,
    total: photos.length,
    failed,
  });

  // Store-only mode (level: 0) since WebP images are already compressed
  const zipped = zipSync(archiveMap, { level: 0 });
  const blob = new Blob([zipped.slice()], { type: "application/zip" });
  const downloadUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = zipFilename.endsWith(".zip")
    ? zipFilename
    : `${zipFilename}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);

  onProgress?.({
    phase: "done",
    completed,
    total: photos.length,
    failed,
  });

  return { downloaded: completed, failed };
}
