"use client";

import { Clock3 } from "lucide-react";
import { useMemo, useState } from "react";
import { SharedPhotoLightbox } from "@/components/share/shared-photo-lightbox";
import { PhotoImage } from "@/components/ui/photo-image";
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
  shareToken: string;
}

export function SharedGallery({
  days,
  allPhotos,
  scopeType,
  shareToken,
}: SharedGalleryProps) {
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const activeIndex = useMemo(() => {
    if (!activePhotoId) {
      return null;
    }
    const idx = allPhotos.findIndex((p) => p.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, allPhotos]);

  if (days.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/90 bg-subtle/40 px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No logs or photos in this shared range.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {days.map((day, dayIndex) => (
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
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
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
                      <p className="mt-1.5 [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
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
                        <div
                          className={
                            bucket.photos.length === 1
                              ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
                              : "grid grid-cols-2 gap-2.5 lg:grid-cols-3"
                          }
                        >
                          {bucket.photos.map((photo, photoIndex) => {
                            const { timeHHmm } = toManilaDateParts(
                              photo.captured_at,
                            );
                            const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                            const isAboveFold =
                              dayIndex === 0 &&
                              bucketIndex === 0 &&
                              photoIndex < 4;
                            return (
                              <button
                                key={photo.id}
                                type="button"
                                onClick={() => setActivePhotoId(photo.id)}
                                className="pressable group min-w-0 overflow-hidden rounded-xl border border-border/80 bg-subtle/40 text-left shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--shadow-card-hover)]"
                              >
                                <div
                                  className={`relative overflow-hidden bg-subtle ${
                                    bucket.photos.length === 1
                                      ? "aspect-[16/10] sm:aspect-[4/3]"
                                      : "aspect-[4/3]"
                                  }`}
                                >
                                  <PhotoImage
                                    src={photo.thumbUrl}
                                    alt={
                                      photo.caption ||
                                      `Photo from ${day.date} at ${timeLabel}`
                                    }
                                    loading={isAboveFold ? "eager" : "lazy"}
                                    fetchPriority={
                                      dayIndex === 0 &&
                                      bucketIndex === 0 &&
                                      photoIndex < 2
                                        ? "high"
                                        : undefined
                                    }
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                                  />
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
                                      <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs text-foreground">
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

      <SharedPhotoLightbox
        allPhotos={allPhotos}
        activeIndex={activeIndex}
        shareToken={shareToken}
        onSelectPhotoId={setActivePhotoId}
      />
    </>
  );
}
