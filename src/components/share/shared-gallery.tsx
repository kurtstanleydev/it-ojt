"use client";

import { ChevronLeft, ChevronRight, Clock3, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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

  return (
    <>
      <div className="space-y-5">
        {days.map((day) => (
          <article
            key={day.date}
            className="surface-card print-break-avoid space-y-4 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/75 pb-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-semibold tracking-[-0.015em] text-foreground">
                  {formatDayHeading(day.date)}
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {day.date}
                </span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-xs text-muted-foreground tabular-nums">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-primary">
                  <Clock3
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  {day.renderedHours.toFixed(2)} hrs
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
                        {log.rendered_hours.toFixed(2)} hrs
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
              <div className="space-y-4">
                {day.hourBuckets.map((bucket) => (
                  <div
                    key={bucket.hour}
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-[4.5rem_1fr]"
                  >
                    <span className="h-fit w-fit rounded border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                      {bucket.label}
                    </span>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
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
                            className="pressable group overflow-hidden rounded-xl border border-border/80 bg-canvas text-left shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--shadow-card-hover)]"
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
                                {scopeType === "team" && photo.authorName ? (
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
                ))}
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
                  className="h-11 w-11 active:scale-[0.97]"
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
                  className="h-11 w-11 active:scale-[0.97]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => dialogRef.current?.close()}
                  aria-label="Close photo viewer"
                  className="h-11 w-11 active:scale-[0.97]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="flex max-h-[64vh] items-center justify-center bg-zinc-950 p-3">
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
