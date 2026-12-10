"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PhotoLightbox } from "@/components/timeline/photo-lightbox";
import { Button } from "@/components/ui/button";
import { toManilaDateParts } from "@/lib/time";
import {
  groupPhotosByHour,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";

interface HourTimelineProps {
  initialPhotos: TimelinePhotoItem[];
  currentUserId: string;
  scope: TimelineScope;
  date: string;
  presetTags?: readonly string[];
}

export function HourTimeline({
  initialPhotos,
  currentUserId,
  scope,
  date,
  presetTags,
}: HourTimelineProps) {
  const [photos, setPhotos] = useState<TimelinePhotoItem[]>(initialPhotos);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const hourBuckets = useMemo(() => groupPhotosByHour(photos), [photos]);
  const orderedPhotos = useMemo(
    () => hourBuckets.flatMap((bucket) => bucket.photos),
    [hourBuckets],
  );

  const activeIndex = useMemo(() => {
    if (!activePhotoId) {
      return null;
    }
    const idx = orderedPhotos.findIndex((p) => p.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, orderedPhotos]);

  function handlePhotoUpdated(updated: TimelinePhotoItem) {
    setPhotos((prev) =>
      updated.log_date !== date
        ? prev.filter((item) => item.id !== updated.id)
        : prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    if (updated.log_date !== date) {
      setActivePhotoId(null);
    }
  }

  function handlePhotoDeleted(deletedId: string) {
    setPhotos((prev) => prev.filter((item) => item.id !== deletedId));
    setActivePhotoId(null);
  }

  if (hourBuckets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
          <Camera className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-medium text-foreground">
          No photos for {date}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3 min-h-11 sm:min-h-9">
          <Link href="/upload">Upload photos</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {hourBuckets.map((bucket) => (
          <section
            key={bucket.hour}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-[4.75rem_1fr] sm:gap-4"
          >
            <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5 sm:pt-1">
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {bucket.label}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {bucket.photos.length}
              </span>
            </div>

            <div className="relative border-l border-border pl-3.5 sm:pl-5">
              <span
                aria-hidden="true"
                className="absolute -left-[4.5px] top-2 hidden h-2 w-2 rounded-full border border-primary bg-background sm:block"
              />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {bucket.photos.map((photo) => {
                  const { timeHHmm } = toManilaDateParts(photo.captured_at);
                  const formattedTime = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActivePhotoId(photo.id)}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-secondary text-left transition-[transform,border-color] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/50"
                    >
                      {photo.thumbUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo.thumbUrl}
                          alt={
                            photo.caption || `Photo captured at ${formattedTime}`
                          }
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          Photo
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
                        <span className="rounded bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums">
                          {formattedTime}
                        </span>
                        {scope === "team" && photo.authorName ? (
                          <span className="max-w-28 truncate rounded bg-zinc-950/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
                            {photo.authorName}
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ))}
      </div>

      <PhotoLightbox
        photos={orderedPhotos}
        activeIndex={activeIndex}
        currentUserId={currentUserId}
        presetTags={presetTags}
        onClose={() => setActivePhotoId(null)}
        onNavigate={(nextIndex) => {
          const target = orderedPhotos[nextIndex];
          if (target) {
            setActivePhotoId(target.id);
          }
        }}
        onPhotoUpdated={handlePhotoUpdated}
        onPhotoDeleted={handlePhotoDeleted}
      />
    </>
  );
}
