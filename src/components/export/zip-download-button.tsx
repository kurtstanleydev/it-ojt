"use client";

import { AlertCircle, Download, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ZipPhotoDescriptor,
  ZipProgressState,
} from "@/lib/media/zip-builder";

interface ZipDownloadButtonProps {
  photos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
}

export function ZipDownloadButton({
  photos,
  zipFilename,
  ojtStartDate,
}: ZipDownloadButtonProps) {
  const [progress, setProgress] = useState<ZipProgressState | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function handleDownload() {
    if (photos.length === 0 || isDownloading) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsDownloading(true);
    setErrorMessage("");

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
        setErrorMessage(
          `Downloaded ${result.downloaded} photos; ${result.failed} failed.`,
        );
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setErrorMessage(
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
  }

  let buttonLabel = `Download ZIP (${photos.length})`;
  if (isDownloading && progress) {
    if (progress.phase === "signing") {
      buttonLabel = "Preparing…";
    } else if (progress.phase === "fetching") {
      buttonLabel = `Fetching ${progress.completed}/${progress.total}…`;
    } else if (progress.phase === "archiving") {
      buttonLabel = "Archiving…";
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={photos.length === 0 || isDownloading}
        onClick={() => void handleDownload()}
        className="min-h-11 rounded-xl sm:min-h-9"
      >
        {isDownloading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        <span className="tabular-nums">{buttonLabel}</span>
      </Button>

      {errorMessage ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
