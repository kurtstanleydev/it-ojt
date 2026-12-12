"use client";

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
      <div className="py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No photos for {date}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Upload shift documentation photos to populate this day&apos;s hourly timeline.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href={`/upload?date=${date}`}>Upload photos</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-7">
        {hourBuckets.map((bucket, bucketIndex) => (
          <section key={bucket.hour} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {bucket.label}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {bucket.photos.length} photo
                {bucket.photos.length === 1 ? "" : "s"}
              </span>
              <div className="h-px flex-1 bg-border" aria-hidden="true" />
            </div>

            <div
              className={
                bucket.photos.length === 1
                  ? "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3"
                  : "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3"
              }
            >
              {bucket.photos.map((photo, photoIndex) => {
                const { timeHHmm } = toManilaDateParts(photo.captured_at);
                const formattedTime = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                const isSingle = bucket.photos.length === 1;
                const isAboveFold = bucketIndex === 0 && photoIndex < 4;
                const hasMeta =
                  Boolean(photo.caption) ||
                  photo.tags.length > 0 ||
                  Boolean(photo.review_note && photo.status === "rejected") ||
                  (scope === "team" && Boolean(photo.authorName));

                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoId(photo.id)}
                    className="group flex min-w-0 flex-col text-left transition-opacity duration-120 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-lg border border-border/75 bg-subtle transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-foreground/30 ${
                        isSingle ? "aspect-[16/10] sm:aspect-[4/3]" : "aspect-[4/3]"
                      }`}
                    >
                      <PhotoImage
                        src={photo.thumbUrl}
                        alt={
                          photo.caption || `Photo captured at ${formattedTime}`
                        }
                        loading={isAboveFold ? "eager" : "lazy"}
                        fetchPriority={
                          bucketIndex === 0 && photoIndex < 2
                            ? "high"
                            : undefined
                        }
                        decoding="async"
                      />

                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-[2px] tabular-nums">
                        {formattedTime}
                      </span>

                      {photo.status === "pending" ? (
                        <span className="pointer-events-none absolute top-1.5 right-1.5 rounded bg-amber-950/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-200 backdrop-blur-[2px]">
                          Pending
                        </span>
                      ) : photo.status === "rejected" ? (
                        <span className="pointer-events-none absolute top-1.5 right-1.5 rounded bg-red-950/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-red-200 backdrop-blur-[2px]">
                          Needs edit
                        </span>
                      ) : null}
                    </div>

                    {hasMeta ? (
                      <div className="mt-1.5 space-y-0.5 px-0.5">
                        {scope === "team" && photo.authorName ? (
                          <p className="truncate text-[11px] font-medium text-muted-foreground">
                            {photo.authorName}
                          </p>
                        ) : null}
                        {photo.status === "rejected" && photo.review_note ? (
                          <p className="line-clamp-2 [overflow-wrap:anywhere] text-[11px] font-medium text-destructive">
                            Admin: {photo.review_note}
                          </p>
                        ) : null}
                        {photo.caption ? (
                          <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-snug text-foreground">
                            {photo.caption}
                          </p>
                        ) : null}
                        {photo.tags.length > 0 ? (
                          <p className="truncate font-mono text-[10.5px] text-muted-foreground">
                            {photo.tags.slice(0, 3).join(" · ")}
                            {photo.tags.length > 3
                              ? ` +${photo.tags.length - 3}`
                              : ""}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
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
