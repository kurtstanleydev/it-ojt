"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ZipPhotoDescriptor,
  ZipProgressState,
} from "@/lib/media/zip-builder";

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

      if (!controller.signal.aborted && result.failed > 0) {
        reportError(
          `Downloaded ${result.downloaded} photos; ${result.failed} failed.`,
        );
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
