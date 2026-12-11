"use client";

import { ChevronLeft, ChevronRight, Clock3, Download, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import { Button } from "@/components/ui/button";
import type { SharedDayGroup } from "@/lib/share/share-service";
import { toManilaDateParts } from "@/lib/time";
import {
  formatDayHeading,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";

interface SharedGalleryProps {
  days: SharedDayGroup[];
  allPhotos: TimelinePhotoItem[];
  scopeType: "intern" | "team";
}

export function SharedGallery({
  days,
  allPhotos,
  scopeType,
}: SharedGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const activeIndex = useMemo(() => {
    if (!activePhotoId) {
      return null;
    }
    const idx = allPhotos.findIndex((p) => p.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, allPhotos]);

  const activePhoto =
    activeIndex !== null ? (allPhotos[activeIndex] ?? null) : null;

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
    const neighbors = [allPhotos[activeIndex - 1], allPhotos[activeIndex + 1]];
    for (const neighbor of neighbors) {
      if (neighbor?.fullUrl) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = neighbor.fullUrl;
      }
    }
  }, [activeIndex, allPhotos]);

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft" && activeIndex !== null && activeIndex > 0) {
        const prev = allPhotos[activeIndex - 1];
        if (prev) {
          event.preventDefault();
          setActivePhotoId(prev.id);
        }
      } else if (
        event.key === "ArrowRight" &&
        activeIndex !== null &&
        activeIndex < allPhotos.length - 1
      ) {
        const next = allPhotos[activeIndex + 1];
        if (next) {
          event.preventDefault();
          setActivePhotoId(next.id);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, allPhotos]);

  if (days.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/90 bg-subtle/40 px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No logs or photos in this shared range.
        </p>
      </div>
    );
  }

  const activeParts = activePhoto
    ? toManilaDateParts(activePhoto.captured_at)
    : null;
  const activeTime = activeParts
    ? `${activeParts.timeHHmm.slice(0, 2)}:${activeParts.timeHHmm.slice(2, 4)}`
    : "";

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) {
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
      (Math.abs(dx) >= 48 || velocity > 0.35)
    ) {
      const nextIndex = activeIndex + (dx < 0 ? 1 : -1);
      const target = allPhotos[nextIndex];
      if (target) {
        setActivePhotoId(target.id);
      }
    }
  }

  async function handleDownloadActive() {
    const url = activePhoto?.fullUrl ?? activePhoto?.thumbUrl;
    if (!url || !activePhoto) {
      return;
    }
    const filename = `${activeParts?.logDate ?? activePhoto.log_date}_${activeParts?.timeHHmm ?? "photo"}.webp`;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <>
      <div className="space-y-5">
        {days.map((day) => (
          <article
            key={day.date}
            className="surface-card print-break-avoid space-y-4 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/75 pb-3">
              <h2 className="text-base font-semibold tracking-[-0.015em] text-foreground">
                {formatDayHeading(day.date)}
              </h2>
              <div className="flex items-center gap-2.5 font-mono text-xs text-muted-foreground tabular-nums">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-primary">
                  <Clock3
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  {day.renderedHours.toFixed(1)} hrs
                </span>
                <span>
                  {day.photoCount} photo{day.photoCount === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            {day.logs.length > 0 ? (
              <div className="space-y-2">
                {day.logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-border bg-background px-3.5 py-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-foreground">
                        {log.authorName ?? "Intern"}
                      </span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {log.time_in && log.time_out
                          ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)} · `
                          : ""}
                        {log.rendered_hours.toFixed(1)} hrs
                      </span>
                    </div>
                    {log.summary ? (
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {log.summary}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {day.hourBuckets.length > 0 ? (
              <div>
                {day.hourBuckets.map((bucket, bucketIndex) => {
                  const isLast = bucketIndex === day.hourBuckets.length - 1;
                  return (
                    <div
                      key={bucket.hour}
                      className="grid grid-cols-1 gap-2 sm:grid-cols-[5rem_1fr] sm:gap-4"
                    >
                      <div className="flex items-baseline gap-2 pt-0.5 sm:flex-col sm:items-end sm:gap-0.5">
                        <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                          {bucket.label}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {bucket.photos.length} photo
                          {bucket.photos.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      <div
                        className={`relative border-l-0 pl-0 sm:border-l sm:pl-5 ${
                          isLast
                            ? "sm:border-transparent pb-1"
                            : "sm:border-border/85 pb-5"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[5px] top-1.5 hidden h-2.5 w-2.5 rounded-full border-2 border-primary bg-surface sm:block"
                        />
                        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                          {bucket.photos.map((photo) => {
                            const { timeHHmm } = toManilaDateParts(
                              photo.captured_at,
                            );
                            const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                            return (
                              <button
                                key={photo.id}
                                type="button"
                                onClick={() => setActivePhotoId(photo.id)}
                                className="pressable group overflow-hidden rounded-xl border border-border/80 bg-subtle/40 text-left shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--shadow-card-hover)]"
                              >
                                <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
                                  {photo.thumbUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={photo.thumbUrl}
                                      alt={
                                        photo.caption ||
                                        `Photo from ${day.date} at ${timeLabel}`
                                      }
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                                    />
                                  ) : null}
                                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-[2px] tabular-nums">
                                    {timeLabel}
                                  </span>
                                </div>
                                {photo.caption || scopeType === "team" ? (
                                  <div className="space-y-0.5 p-2">
                                    {scopeType === "team" &&
                                    photo.authorName ? (
                                      <p className="truncate text-[11px] font-medium text-muted-foreground">
                                        {photo.authorName}
                                      </p>
                                    ) : null}
                                    {photo.caption ? (
                                      <p className="line-clamp-2 text-xs text-foreground">
                                        {photo.caption}
                                      </p>
                                    ) : null}
                                  </div>
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => setActivePhotoId(null)}
        aria-label="Shared photo viewer"
        className="m-auto max-h-[92vh] w-[min(96vw,54rem)] overflow-y-auto rounded-2xl border border-border/80 bg-surface p-0 text-foreground shadow-2xl"
      >
        {activePhoto ? (
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {activePhoto.authorName ?? "Intern"}
                </p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {activeParts?.logDate} · {activeTime} PHT
                  {activeIndex !== null
                    ? ` · ${activeIndex + 1}/${allPhotos.length}`
                    : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {activePhoto.fullUrl || activePhoto.thumbUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => void handleDownloadActive()}
                    aria-label="Download photo"
                    title="Download photo"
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
                      if (prev) setActivePhotoId(prev.id);
                    }
                  }}
                  aria-label="Previous photo"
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
                      if (next) setActivePhotoId(next.id);
                    }
                  }}
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => dialogRef.current?.close()}
                  aria-label="Close photo viewer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="flex max-h-[64vh] touch-pan-y items-center justify-center bg-zinc-950 p-3"
            >
              {activePhoto.fullUrl || activePhoto.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={activePhoto.id}
                  src={activePhoto.fullUrl ?? activePhoto.thumbUrl}
                  alt={activePhoto.caption || "Shared documentation photo"}
                  decoding="async"
                  className="max-h-[60vh] w-auto max-w-full rounded-lg object-contain"
                />
              ) : null}
            </div>

            <div className="space-y-2 p-4">
              <p className="text-sm text-foreground">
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
    </>
  );
}
