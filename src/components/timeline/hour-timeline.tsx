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
}

export function HourTimeline({
  initialPhotos,
  currentUserId,
  scope,
  date,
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
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
          <Camera className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-foreground">
          No photos for {date}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Upload photos from your shift and they will group automatically by
          hour taken.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-4 min-h-11">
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
            className="grid grid-cols-1 gap-3 sm:grid-cols-[5.5rem_1fr]"
          >
            <div className="flex items-center gap-2 sm:flex-col sm:items-start sm:pt-1">
              <span className="rounded-md border border-border bg-secondary px-2 py-1 font-mono text-xs font-semibold text-foreground tabular-nums">
                {bucket.label}
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {bucket.photos.length} photo
                {bucket.photos.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 border-l border-border pl-3 sm:grid-cols-3 sm:pl-5 lg:grid-cols-4">
              {bucket.photos.map((photo) => {
                const { timeHHmm } = toManilaDateParts(photo.captured_at);
                const formattedTime = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoId(photo.id)}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-secondary text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {photo.thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.thumbUrl}
                        alt={
                          photo.caption || `Documentation photo at ${formattedTime}`
                        }
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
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
          </section>
        ))}
      </div>

      <PhotoLightbox
        photos={orderedPhotos}
        activeIndex={activeIndex}
        currentUserId={currentUserId}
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
