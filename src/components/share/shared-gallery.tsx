"use client";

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
      <div className="py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No logs or photos in this shared range.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {days.map((day, dayIndex) => (
          <article
            key={day.date}
            className={`print-break-avoid space-y-4 py-6 first:pt-0 ${dayIndex >= 2 ? "cv-auto" : ""}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
                {formatDayHeading(day.date)}
              </h2>
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                <span className="font-medium text-foreground">
                  {day.renderedHours.toFixed(1)}h
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {day.photoCount} photo{day.photoCount === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            {day.logs.length > 0 ? (
              <div className="space-y-2.5 border-l-2 border-border pl-3.5">
                {day.logs.map((log) => (
                  <div key={log.id} className="space-y-0.5 text-[13px]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground">
                        {log.authorName ?? "Intern"}
                      </span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {log.time_in && log.time_out
                          ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)} · `
                          : ""}
                        {log.rendered_hours.toFixed(1)}h
                      </span>
                    </div>
                    {log.summary ? (
                      <p className="[overflow-wrap:anywhere] leading-relaxed text-muted-foreground">
                        {log.summary}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {day.hourBuckets.length > 0 ? (
              <div className="space-y-5">
                {day.hourBuckets.map((bucket, bucketIndex) => (
                  <div key={bucket.hour} className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                        {bucket.label}
                      </span>
                      <div
                        className="h-px flex-1 bg-border/70"
                        aria-hidden="true"
                      />
                    </div>

                    <div
                      className={
                        bucket.photos.length === 1
                          ? "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3"
                          : "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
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
                            className="group min-w-0 text-left transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                          >
                            <div
                              className={`relative overflow-hidden rounded-lg border border-border/75 bg-subtle transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-foreground/30 ${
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
                              />
                              <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/78 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
                                {timeLabel}
                              </span>
                            </div>
                            {photo.caption ||
                            (scopeType === "team" && photo.authorName) ? (
                              <div className="mt-1.5 space-y-0.5 px-0.5">
                                {scopeType === "team" && photo.authorName ? (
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
                ))}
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
