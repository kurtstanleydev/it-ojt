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
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:border-border sm:bg-transparent sm:py-2.5 sm:backdrop-blur-none">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-white sm:text-foreground">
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
            className="hidden h-8 w-8 sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={activeIndex === null || activeIndex <= 0}
          onClick={() => onStep(-1)}
          aria-label="Previous photo"
          className="hidden h-8 w-8 sm:inline-flex"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={activeIndex === null || activeIndex >= totalPhotos - 1}
          onClick={() => onStep(1)}
          aria-label="Next photo"
          className="hidden h-8 w-8 sm:inline-flex"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close lightbox"
          className="h-10 w-10 text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/80 sm:h-8 sm:w-8 sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground sm:focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
