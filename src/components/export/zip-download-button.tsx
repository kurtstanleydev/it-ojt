"use client";

import { AlertCircle, Download, Loader2 } from "lucide-react";
import { useZipPhotoDownload } from "@/components/export/use-zip-download";
import { Button } from "@/components/ui/button";
import type { ZipPhotoDescriptor } from "@/lib/media/zip-builder";

interface ZipDownloadButtonProps {
  photos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
  onErrorChange?: (message: string) => void;
}

export function ZipDownloadButton({
  photos,
  zipFilename,
  ojtStartDate,
  onErrorChange,
}: ZipDownloadButtonProps) {
  const { isDownloading, progress, errorMessage, startDownload } =
    useZipPhotoDownload({
      photos,
      zipFilename,
      ojtStartDate,
      onErrorChange,
    });

  let buttonLabel = `Photos ZIP (${photos.length})`;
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
    <div className="flex w-full flex-col items-stretch gap-1.5 sm:w-auto sm:items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={photos.length === 0 || isDownloading}
        onClick={() => void startDownload()}
        className="h-9 w-full min-w-0 overflow-hidden sm:h-8 sm:w-auto"
      >
        {isDownloading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span className="truncate tabular-nums">{buttonLabel}</span>
      </Button>

      {!onErrorChange && errorMessage ? (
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
