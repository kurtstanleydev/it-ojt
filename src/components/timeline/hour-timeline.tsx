"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PhotoLightbox } from "@/components/timeline/photo-lightbox";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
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
  const [optimisticState, setOptimisticState] = useState<{
    source: TimelinePhotoItem[];
    deletedIds: string[];
    patchedById: Record<string, TimelinePhotoItem>;
  }>({
    source: initialPhotos,
    deletedIds: [],
    patchedById: {},
  });
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const photos = useMemo(() => {
    if (optimisticState.source !== initialPhotos) {
      return initialPhotos;
    }
    const deletedSet = new Set(optimisticState.deletedIds);
    return initialPhotos
      .filter((item) => !deletedSet.has(item.id))
      .map((item) => optimisticState.patchedById[item.id] ?? item);
  }, [initialPhotos, optimisticState]);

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
    setOptimisticState((prev) => {
      const base =
        prev.source === initialPhotos
          ? prev
          : { source: initialPhotos, deletedIds: [], patchedById: {} };
      if (updated.log_date !== date) {
        return {
          ...base,
          deletedIds: base.deletedIds.includes(updated.id)
            ? base.deletedIds
            : [...base.deletedIds, updated.id],
        };
      }
      return {
        ...base,
        patchedById: { ...base.patchedById, [updated.id]: updated },
      };
    });
    if (updated.log_date !== date) {
      setActivePhotoId(null);
    }
  }

  function handlePhotoDeleted(deletedId: string) {
    setOptimisticState((prev) => {
      const base =
        prev.source === initialPhotos
          ? prev
          : { source: initialPhotos, deletedIds: [], patchedById: {} };
      return {
        ...base,
        deletedIds: base.deletedIds.includes(deletedId)
          ? base.deletedIds
          : [...base.deletedIds, deletedId],
      };
    });
    setActivePhotoId(null);
  }

  if (hourBuckets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-subtle/40 px-6 py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-primary">
          <Camera className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-3.5 text-sm font-semibold text-foreground">
          No photos for {date}
        </p>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="mt-4 min-h-11 rounded-xl sm:min-h-9"
        >
          <Link href={`/upload?date=${date}`}>Upload photos</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div>
        {hourBuckets.map((bucket, bucketIndex) => {
          const isLast = bucketIndex === hourBuckets.length - 1;
          return (
            <section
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
                    : "sm:border-border/85 pb-6"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[5px] top-1.5 hidden h-2.5 w-2.5 rounded-full border-2 border-primary bg-canvas sm:block"
                />
                <div
                  className={
                    bucket.photos.length === 1
                      ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                      : "grid grid-cols-2 gap-3 lg:grid-cols-3"
                  }
                >
                  {bucket.photos.map((photo, photoIndex) => {
                    const { timeHHmm } = toManilaDateParts(photo.captured_at);
                    const formattedTime = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                    const isSingle = bucket.photos.length === 1;
                    const isAboveFold = bucketIndex === 0 && photoIndex < 4;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setActivePhotoId(photo.id)}
                        className="pressable group flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-surface text-left shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--shadow-card-hover)]"
                      >
                        <div
                          className={`relative w-full overflow-hidden bg-subtle ${
                            isSingle ? "aspect-[16/10] sm:aspect-[4/3]" : "aspect-[4/3]"
                          }`}
                        >
                          <PhotoImage
                            src={photo.thumbUrl}
                            alt={
                              photo.caption ||
                              `Photo captured at ${formattedTime}`
                            }
                            loading={isAboveFold ? "eager" : "lazy"}
                            fetchPriority={
                              bucketIndex === 0 && photoIndex < 2
                                ? "high"
                                : undefined
                            }
                            decoding="async"
                            className="transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                          />

                          <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-md bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-[2px] tabular-nums">
                            {formattedTime}
                          </span>
                        </div>

                        {photo.caption ||
                        photo.tags.length > 0 ||
                        (scope === "team" && photo.authorName) ? (
                          <div className="space-y-1 px-2.5 py-2">
                            {scope === "team" && photo.authorName ? (
                              <p className="truncate text-[11px] font-medium text-muted-foreground">
                                {photo.authorName}
                              </p>
                            ) : null}
                            {photo.caption ? (
                              <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-snug text-foreground">
                                {photo.caption}
                              </p>
                            ) : null}
                            {photo.tags.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1">
                                {photo.tags.slice(0, 2).map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-md bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                {photo.tags.length > 2 ? (
                                  <span className="font-mono text-[10px] text-muted-foreground">
                                    +{photo.tags.length - 2}
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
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
