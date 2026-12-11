"use client";

import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PhotoLightboxHeaderProps {
  authorName: string;
  logDate?: string;
  displayTime: string;
  activeIndex: number | null;
  totalPhotos: number;
  canDownload: boolean;
  onDownload: () => void;
  onStep: (delta: -1 | 1) => void;
  onClose: () => void;
}

export function PhotoLightboxHeader({
  authorName,
  logDate,
  displayTime,
  activeIndex,
  totalPhotos,
  canDownload,
  onDownload,
  onStep,
  onClose,
}: PhotoLightboxHeaderProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border/80 sm:py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white sm:text-foreground">
          {authorName}
        </p>
        <p className="font-mono text-xs text-zinc-300 tabular-nums sm:text-muted-foreground">
          {logDate} · {displayTime} PHT
          {activeIndex !== null ? ` · ${activeIndex + 1}/${totalPhotos}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {canDownload ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onDownload}
            aria-label="Download photo"
            title="Download photo"
            className="hidden h-9 w-9 rounded-xl sm:inline-flex"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={activeIndex === null || activeIndex <= 0}
          onClick={() => onStep(-1)}
          aria-label="Previous photo"
          className="hidden h-9 w-9 rounded-xl sm:inline-flex"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={activeIndex === null || activeIndex >= totalPhotos - 1}
          onClick={() => onStep(1)}
          aria-label="Next photo"
          className="hidden h-9 w-9 rounded-xl sm:inline-flex"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close lightbox"
          className="h-11 w-11 rounded-xl text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/80 sm:h-9 sm:w-9 sm:text-foreground sm:hover:bg-subtle sm:hover:text-foreground sm:focus-visible:ring-ring"
        >
          <X className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
