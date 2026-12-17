"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ZipPhotoDescriptor,
  ZipProgressState,
} from "@/lib/media/zip-builder";
import { toast } from "@/lib/ui/toast";

export function promoteReportImagesToEager(): void {
  const imgs = document.querySelectorAll<HTMLImageElement>(
    "img[data-report-photo]",
  );
  imgs.forEach((img) => {
    if (img.loading === "lazy") {
      img.loading = "eager";
    }
  });
}

/**
 * Promotes report/shared images to eager loading and waits (up to 3.5s) for
 * them to finish downloading & decoding before triggering window.print().
 */
export async function prepareReportImagesForPrint(
  timeoutMs = 3_500,
): Promise<void> {
  const imgs = Array.from(
    document.querySelectorAll<HTMLImageElement>("img[data-report-photo], main img"),
  );
  if (imgs.length === 0) return;

  const pending: Promise<void>[] = [];
  for (const img of imgs) {
    if (img.loading === "lazy") {
      img.loading = "eager";
    }
    if (img.complete) {
      if (img.naturalWidth > 0 && typeof img.decode === "function") {
        pending.push(img.decode().catch(() => undefined));
      }
      continue;
    }
    pending.push(
      new Promise<void>((resolve) => {
        const done = () => {
          img.removeEventListener("load", done);
          img.removeEventListener("error", done);
          resolve();
        };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }),
    );
  }
  if (pending.length === 0) return;

  await Promise.race([
    Promise.allSettled(pending),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, timeoutMs);
    }),
  ]);
}

interface UseZipPhotoDownloadOptions {
  photos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
  onErrorChange?: (message: string) => void;
}

export function useZipPhotoDownload({
  photos,
  zipFilename,
  ojtStartDate,
  onErrorChange,
}: UseZipPhotoDownloadOptions) {
  const [progress, setProgress] = useState<ZipProgressState | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const reportError = useCallback(
    (message: string) => {
      setErrorMessage(message);
      onErrorChange?.(message);
    },
    [onErrorChange],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const startDownload = useCallback(async () => {
    if (photos.length === 0 || isDownloading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsDownloading(true);
    reportError("");
    setProgress(null);

    try {
      const { downloadPhotosAsZip } = await import("@/lib/media/zip-builder");
      const result = await downloadPhotosAsZip({
        photos,
        zipFilename,
        ojtStartDate,
        onProgress: (state) => {
          if (!controller.signal.aborted) {
            setProgress(state);
          }
        },
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        if (result.failed > 0) {
          const msg = `Downloaded ${result.downloaded} photos; ${result.failed} failed.`;
          reportError(msg);
          toast.warning("ZIP archive downloaded with errors", {
            description: msg,
            id: "zip-download",
          });
        } else {
          toast.success("ZIP archive downloaded", {
            description: `${result.downloaded} photo${result.downloaded === 1 ? "" : "s"}`,
            id: "zip-download",
          });
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        reportError(
          error instanceof Error
            ? error.message
            : "Unable to create ZIP archive.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsDownloading(false);
      }
    }
  }, [photos, zipFilename, ojtStartDate, isDownloading, reportError]);

  return {
    isDownloading,
    progress,
    errorMessage,
    startDownload,
  };
}
