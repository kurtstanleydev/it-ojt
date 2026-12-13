"use client";

import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useCallback } from "react";
import { PhotoLightboxHeader } from "@/components/timeline/photo-lightbox-header";
import { useLightboxMediaUrls } from "@/components/timeline/use-photo-replacement";
import { useLightboxDialog } from "@/components/ui/use-lightbox-dialog";
import { downloadSignedPhoto } from "@/lib/media/download-photo";
import { toManilaDateParts } from "@/lib/time";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";

interface SharedPhotoLightboxProps {
  allPhotos: TimelinePhotoItem[];
  activeIndex: number | null;
  shareToken: string;
  onSelectPhotoId: (photoId: string | null) => void;
}

export function SharedPhotoLightbox({
  allPhotos,
  activeIndex,
  shareToken,
  onSelectPhotoId,
}: SharedPhotoLightboxProps) {
  const activePhoto =
    activeIndex !== null ? (allPhotos[activeIndex] ?? null) : null;
  const media = useLightboxMediaUrls(allPhotos, activeIndex, shareToken);

  const stepPhoto = useCallback(
    (delta: -1 | 1) => {
      if (activeIndex === null) return;
      const target = allPhotos[activeIndex + delta];
      if (target) onSelectPhotoId(target.id);
    },
    [activeIndex, allPhotos, onSelectPhotoId],
  );

  const { dialogRef, closeDialog, handleTouchStart, handleTouchEnd } =
    useLightboxDialog({
      open: Boolean(activePhoto),
      activeIndex,
      totalCount: allPhotos.length,
      onStep: stepPhoto,
    });

  const activeFullUrl = activePhoto
    ? (media.signedFullById[activePhoto.id] ?? activePhoto.fullUrl)
    : undefined;
  const activeFailedState = activePhoto
    ? media.failedSrcById[activePhoto.id]
    : undefined;
  const activeDisplaySrc = activePhoto
    ? activeFailedState === "all"
      ? undefined
      : activeFailedState === "full"
        ? activePhoto.thumbUrl
        : (activeFullUrl ?? activePhoto.thumbUrl)
    : undefined;

  const activeParts = activePhoto
    ? toManilaDateParts(activePhoto.captured_at)
    : null;
  const activeTime = activeParts
    ? `${activeParts.timeHHmm.slice(0, 2)}:${activeParts.timeHHmm.slice(2, 4)}`
    : "";

  async function handleDownloadActive() {
    if (!activePhoto) return;
    const targetUrl =
      activeFullUrl ??
      (await media.requestFreshFullUrl(activePhoto.id)) ??
      activePhoto.thumbUrl;
    if (!targetUrl) return;
    const filename = `${activeParts?.logDate ?? activePhoto.log_date}_${activeParts?.timeHHmm ?? "photo"}.webp`;
    try {
      await downloadSignedPhoto({
        initialUrl: targetUrl,
        filename,
        refreshUrl: () => media.requestFreshFullUrl(activePhoto.id),
      });
    } catch {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  }

  if (!activePhoto) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => onSelectPhotoId(null)}
      aria-label="Shared photo viewer"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(96vw,54rem)] sm:rounded-lg sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      <div className="flex min-h-full flex-col sm:min-h-0">
          <PhotoLightboxHeader
            authorName={activePhoto.authorName ?? "Intern"}
            logDate={activeParts?.logDate}
            displayTime={activeTime}
            activeIndex={activeIndex}
            totalPhotos={allPhotos.length}
            canDownload={Boolean(activeFullUrl || activePhoto.thumbUrl)}
            onDownload={() => void handleDownloadActive()}
            onStep={stepPhoto}
            onClose={closeDialog}
          />

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex flex-1 items-center justify-center bg-zinc-950 p-0 [touch-action:pan-y_pinch-zoom] sm:max-h-[60dvh] sm:min-h-[260px] sm:flex-initial sm:p-3"
          >
            {activeDisplaySrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${activePhoto.id}-${activeDisplaySrc}`}
                src={activeDisplaySrc}
                alt={activePhoto.caption || "Shared documentation photo"}
                decoding="async"
                onError={() => {
                  if (
                    activeDisplaySrc === activeFullUrl &&
                    activePhoto.thumbUrl &&
                    activeDisplaySrc !== activePhoto.thumbUrl
                  ) {
                    media.markFailed(activePhoto.id, "full");
                    void media.requestFreshFullUrl(activePhoto.id);
                  } else {
                    media.markFailed(activePhoto.id, "all");
                  }
                }}
                className="max-h-[64dvh] w-auto max-w-full rounded-none object-contain sm:max-h-[56dvh] sm:rounded-lg"
              />
            ) : (
              <div className="py-12 text-sm text-zinc-400">
                Image unavailable
              </div>
            )}
          </div>

          <div className="shrink-0 space-y-3 border-t border-white/10 bg-zinc-950 px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] text-zinc-100 sm:border-border sm:bg-surface sm:p-4 sm:text-foreground">
            <div className="space-y-2">
              <p className="[overflow-wrap:anywhere] text-sm text-zinc-100 sm:text-foreground">
                {activePhoto.caption || (
                  <span className="text-zinc-400 sm:text-muted-foreground">
                    No caption
                  </span>
                )}
              </p>
              {activePhoto.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activePhoto.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-white/15 bg-white/10 px-2 py-0.5 text-xs text-zinc-200 sm:border-border sm:bg-secondary sm:text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 sm:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeIndex === null || activeIndex <= 0}
                  onClick={() => stepPhoto(-1)}
                  aria-label="Previous photo"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={
                    activeIndex === null || activeIndex >= allPhotos.length - 1
                  }
                  onClick={() => stepPhoto(1)}
                  aria-label="Next photo"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {activeFullUrl || activePhoto.thumbUrl ? (
                <button
                  type="button"
                  onClick={() => void handleDownloadActive()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 text-xs font-medium text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download
                </button>
              ) : null}
            </div>
          </div>
        </div>
    </dialog>
  );
}
