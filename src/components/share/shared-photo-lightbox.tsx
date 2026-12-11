"use client";

import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  downloadSignedPhoto,
  fetchSignedFullUrls,
} from "@/lib/media/download-photo";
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
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const inFlightSignRef = useRef<Set<string>>(new Set());
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>(
    {},
  );
  const [failedSrcById, setFailedSrcById] = useState<
    Record<string, "full" | "all">
  >({});

  const activePhoto =
    activeIndex !== null ? (allPhotos[activeIndex] ?? null) : null;

  const activeFullUrl = activePhoto
    ? (signedFullById[activePhoto.id] ?? activePhoto.fullUrl)
    : undefined;
  const activeFailedState = activePhoto
    ? failedSrcById[activePhoto.id]
    : undefined;
  const activeDisplaySrc = activePhoto
    ? activeFailedState === "all"
      ? undefined
      : activeFailedState === "full"
        ? activePhoto.thumbUrl
        : (activeFullUrl ?? activePhoto.thumbUrl)
    : undefined;

  async function refreshSharedUrl(photoId: string): Promise<string | null> {
    if (inFlightSignRef.current.has(photoId)) {
      return null;
    }
    inFlightSignRef.current.add(photoId);
    try {
      const resolved = await fetchSignedFullUrls([photoId], { shareToken });
      const url = resolved[photoId] ?? null;
      if (url) {
        setSignedFullById((prev) => ({ ...prev, [photoId]: url }));
        setFailedSrcById((prev) => {
          if (!prev[photoId]) return prev;
          const next = { ...prev };
          delete next[photoId];
          return next;
        });
      }
      return url;
    } catch {
      return null;
    } finally {
      inFlightSignRef.current.delete(photoId);
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (activePhoto && !dialog.open) {
      dialog.showModal();
    } else if (!activePhoto && dialog.open) {
      dialog.close();
    }
  }, [activePhoto]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) {
      return;
    }

    function handleBackdropClick(event: MouseEvent) {
      if (!dialog || event.target !== dialog) {
        return;
      }
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    }

    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const candidates = [
      allPhotos[activeIndex],
      allPhotos[activeIndex - 1],
      allPhotos[activeIndex + 1],
    ].filter((p): p is TimelinePhotoItem => Boolean(p));

    const idsNeedingSign = candidates
      .filter((p) => !p.fullUrl && !signedFullById[p.id])
      .map((p) => p.id);

    const controller = new AbortController();
    if (idsNeedingSign.length > 0) {
      fetchSignedFullUrls(idsNeedingSign, {
        shareToken,
        signal: controller.signal,
      })
        .then((resolved) => {
          if (!controller.signal.aborted && Object.keys(resolved).length > 0) {
            setSignedFullById((prev) => ({ ...prev, ...resolved }));
          }
        })
        .catch(() => {
          // Soft fallback to already-rendered thumbnails.
        });
    }

    for (const neighbor of [
      allPhotos[activeIndex - 1],
      allPhotos[activeIndex + 1],
    ]) {
      const url = neighbor
        ? (signedFullById[neighbor.id] ?? neighbor.fullUrl)
        : undefined;
      if (url) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = url;
      }
    }

    return () => controller.abort();
  }, [activeIndex, allPhotos, shareToken, signedFullById]);

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft" && activeIndex !== null && activeIndex > 0) {
        const prev = allPhotos[activeIndex - 1];
        if (prev) {
          event.preventDefault();
          onSelectPhotoId(prev.id);
        }
      } else if (
        event.key === "ArrowRight" &&
        activeIndex !== null &&
        activeIndex < allPhotos.length - 1
      ) {
        const next = allPhotos[activeIndex + 1];
        if (next) {
          event.preventDefault();
          onSelectPhotoId(next.id);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, allPhotos, onSelectPhotoId]);

  const activeParts = activePhoto
    ? toManilaDateParts(activePhoto.captured_at)
    : null;
  const activeTime = activeParts
    ? `${activeParts.timeHHmm.slice(0, 2)}:${activeParts.timeHHmm.slice(2, 4)}`
    : "";

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    if ((window.visualViewport?.scale ?? 1) > 1.05) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || activeIndex === null) {
      return;
    }
    if ((window.visualViewport?.scale ?? 1) > 1.05) {
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch) {
      return;
    }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = Math.abs(dx) / elapsed;
    if (
      Math.abs(dx) > Math.abs(dy) * 1.2 &&
      (Math.abs(dx) >= 48 || (Math.abs(dx) >= 28 && velocity > 0.35))
    ) {
      const nextIndex = activeIndex + (dx < 0 ? 1 : -1);
      const target = allPhotos[nextIndex];
      if (target) {
        onSelectPhotoId(target.id);
      }
    }
  }

  async function handleDownloadActive() {
    if (!activePhoto) {
      return;
    }
    const targetUrl =
      activeFullUrl ??
      (await refreshSharedUrl(activePhoto.id)) ??
      activePhoto.thumbUrl;
    if (!targetUrl) {
      return;
    }
    const filename = `${activeParts?.logDate ?? activePhoto.log_date}_${activeParts?.timeHHmm ?? "photo"}.webp`;
    try {
      await downloadSignedPhoto({
        initialUrl: targetUrl,
        filename,
        refreshUrl: () => refreshSharedUrl(activePhoto.id),
      });
    } catch {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => onSelectPhotoId(null)}
      aria-label="Shared photo viewer"
      className="m-auto max-h-[92dvh] w-[min(calc(100vw-1rem-env(safe-area-inset-left)-env(safe-area-inset-right)),54rem)] overflow-y-auto rounded-2xl border border-border/80 bg-surface p-0 text-foreground shadow-2xl"
    >
      {activePhoto ? (
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5 sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {activePhoto.authorName ?? "Intern"}
              </p>
              <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                {activeParts?.logDate} · {activeTime} PHT
                {activeIndex !== null
                  ? ` · ${activeIndex + 1}/${allPhotos.length}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {activeFullUrl || activePhoto.thumbUrl ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => void handleDownloadActive()}
                  aria-label="Download photo"
                  title="Download photo"
                  className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={activeIndex === null || activeIndex <= 0}
                onClick={() => {
                  if (activeIndex !== null && activeIndex > 0) {
                    const prev = allPhotos[activeIndex - 1];
                    if (prev) onSelectPhotoId(prev.id);
                  }
                }}
                aria-label="Previous photo"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={
                  activeIndex === null || activeIndex >= allPhotos.length - 1
                }
                onClick={() => {
                  if (
                    activeIndex !== null &&
                    activeIndex < allPhotos.length - 1
                  ) {
                    const next = allPhotos[activeIndex + 1];
                    if (next) onSelectPhotoId(next.id);
                  }
                }}
                aria-label="Next photo"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close photo viewer"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex max-h-[60dvh] min-h-[160px] items-center justify-center bg-zinc-950 p-2 [touch-action:pan-y_pinch-zoom] sm:min-h-[240px] sm:p-3"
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
                    setFailedSrcById((prev) => ({
                      ...prev,
                      [activePhoto.id]: "full",
                    }));
                    void refreshSharedUrl(activePhoto.id);
                  } else {
                    setFailedSrcById((prev) => ({
                      ...prev,
                      [activePhoto.id]: "all",
                    }));
                  }
                }}
                className="max-h-[56dvh] w-auto max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="py-12 text-sm text-zinc-400">
                Image unavailable
              </div>
            )}
          </div>

          <div className="space-y-2 p-4">
            <p className="[overflow-wrap:anywhere] text-sm text-foreground">
              {activePhoto.caption || (
                <span className="text-muted-foreground">No caption</span>
              )}
            </p>
            {activePhoto.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {activePhoto.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border bg-secondary px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
