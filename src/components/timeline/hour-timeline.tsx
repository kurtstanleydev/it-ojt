"use client";

import { Check, CheckSquare } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BulkPhotoToolbar } from "@/components/timeline/bulk-photo-toolbar";
import { PhotoLightbox } from "@/components/timeline/photo-lightbox";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import { toManilaDateParts } from "@/lib/time";
import {
  groupPhotosByHour,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface HourTimelineProps {
  initialPhotos: TimelinePhotoItem[];
  currentUserId: string;
  isAdmin?: boolean;
  scope: TimelineScope;
  date: string;
  presetTags?: readonly string[];
}

export function HourTimeline({
  initialPhotos,
  currentUserId,
  isAdmin = false,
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
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [jumpedHour, setJumpedHour] = useState<number | null>(null);

  const photos = useMemo(() => {
    if (optimisticState.source !== initialPhotos) {
      return initialPhotos;
    }
    const deletedSet = new Set(optimisticState.deletedIds);
    return initialPhotos
      .filter((item) => !deletedSet.has(item.id))
      .map((item) => optimisticState.patchedById[item.id] ?? item);
  }, [initialPhotos, optimisticState]);

  const ownedPhotos = useMemo(
    () => photos.filter((photo) => photo.user_id === currentUserId),
    [photos, currentUserId],
  );
  const photoById = useMemo(
    () => new Map(photos.map((photo) => [photo.id, photo])),
    [photos],
  );
  const activeSelectedIds = useMemo(() => {
    const ownedSet = new Set(ownedPhotos.map((photo) => photo.id));
    return selectedIds.filter((id) => ownedSet.has(id));
  }, [ownedPhotos, selectedIds]);
  const selectedSet = useMemo(
    () => new Set(activeSelectedIds),
    [activeSelectedIds],
  );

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

  function handleBulkUpdated(updatedPhotos: TimelinePhotoItem[]) {
    setOptimisticState((prev) => {
      const base =
        prev.source === initialPhotos
          ? prev
          : { source: initialPhotos, deletedIds: [], patchedById: {} };
      const nextDeleted = new Set(base.deletedIds);
      const nextPatched = { ...base.patchedById };
      for (const photo of updatedPhotos) {
        if (photo.log_date !== date) {
          nextDeleted.add(photo.id);
        } else {
          nextPatched[photo.id] = photo;
        }
      }
      return {
        ...base,
        deletedIds: [...nextDeleted],
        patchedById: nextPatched,
      };
    });
    setSelectedIds([]);
    setIsSelecting(false);
  }

  function handleBulkDeleted(deletedIds: string[]) {
    setOptimisticState((prev) => {
      const base =
        prev.source === initialPhotos
          ? prev
          : { source: initialPhotos, deletedIds: [], patchedById: {} };
      return {
        ...base,
        deletedIds: [...new Set([...base.deletedIds, ...deletedIds])],
      };
    });
    setSelectedIds([]);
    setIsSelecting(false);
  }

  function togglePhotoSelection(photoId: string) {
    setSelectedIds((prev) =>
      prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId],
    );
  }

  if (hourBuckets.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No photos for {date}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3.5">
          <Link href={`/upload?date=${date}`}>Upload photos</Link>
        </Button>
      </div>
    );
  }

  function jumpToHour(hour: number) {
    setJumpedHour(hour);
    const el = document.getElementById(`hour-bucket-${hour}`);
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <>
      <div className="space-y-4 sm:space-y-5">
        {/* Quick Hour Jump Pills when a day has 3+ hour buckets */}
        {hourBuckets.length >= 3 && !isSelecting ? (
          <nav
            aria-label="Jump to hour"
            className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          >
            {hourBuckets.map((bucket) => {
              const active = jumpedHour === bucket.hour;
              return (
                <button
                  key={bucket.hour}
                  type="button"
                  onClick={() => jumpToHour(bucket.hour)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 font-mono text-[11.5px] font-medium tabular-nums transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-foreground active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
                  )}
                >
                  <span>{bucket.label}</span>
                  <span
                    className={cn(
                      "text-[10px]",
                      active ? "opacity-75" : "text-muted-foreground",
                    )}
                  >
                    {bucket.photos.length}
                  </span>
                </button>
              );
            })}
          </nav>
        ) : null}

        {ownedPhotos.length > 0 ? (
          isSelecting ? (
            <BulkPhotoToolbar
              currentDate={date}
              selectedIds={activeSelectedIds}
              ownedCount={ownedPhotos.length}
              presetTags={presetTags}
              photoById={photoById}
              onSelectAll={() =>
                setSelectedIds(ownedPhotos.map((photo) => photo.id))
              }
              onClearSelection={() => setSelectedIds([])}
              onExit={() => {
                setIsSelecting(false);
                setSelectedIds([]);
              }}
              onBulkUpdated={handleBulkUpdated}
              onBulkDeleted={handleBulkDeleted}
            />
          ) : (
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {orderedPhotos.length} photo
                {orderedPhotos.length === 1 ? "" : "s"} across{" "}
                {hourBuckets.length} hour{hourBuckets.length === 1 ? "" : "s"}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsSelecting(true)}
                className="h-7.5 px-2.5 text-xs"
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Select
              </Button>
            </div>
          )
        ) : null}

        <div className="relative space-y-6 pl-5 before:pointer-events-none before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border sm:space-y-7 sm:pl-6">
        {hourBuckets.map((bucket, bucketIndex) => (
          <section
            key={bucket.hour}
            id={`hour-bucket-${bucket.hour}`}
            className="relative scroll-mt-20 space-y-3 md:scroll-mt-8"
          >
            <span
              aria-hidden="true"
              className="absolute top-[6px] -left-[19px] h-[9px] w-[9px] rounded-full bg-primary ring-4 ring-canvas sm:-left-[23px]"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                  {bucket.label}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {bucket.photos.length} photo
                  {bucket.photos.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="h-px flex-1 bg-border/70" aria-hidden="true" />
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

                const isOwned = photo.user_id === currentUserId;
                const isSelected = isSelecting && selectedSet.has(photo.id);
                const isDisabledInSelect = isSelecting && !isOwned;

                return (
                  <button
                    key={photo.id}
                    type="button"
                    disabled={isDisabledInSelect}
                    aria-pressed={isSelecting ? isSelected : undefined}
                    onClick={() => {
                      if (isSelecting) {
                        if (isOwned) togglePhotoSelection(photo.id);
                        return;
                      }
                      setActivePhotoId(photo.id);
                    }}
                    className={cn(
                      "group flex min-w-0 flex-col text-left transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isDisabledInSelect && "cursor-not-allowed opacity-45",
                    )}
                  >
                    <div
                      className={cn(
                        "relative w-full overflow-hidden rounded-lg border bg-subtle transition-colors duration-120",
                        isSelected
                          ? "border-primary ring-2 ring-primary/40"
                          : "border-border/75 [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-foreground/30",
                        isSingle ? "aspect-[16/10] sm:aspect-[4/3]" : "aspect-[4/3]",
                      )}
                    >
                      <PhotoImage
                        src={photo.thumbUrl}
                        photoId={photo.id}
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

                      {isSelecting && isOwned ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-md border text-white transition-colors",
                            isSelected
                              ? "border-primary bg-primary"
                              : "border-white/80 bg-zinc-950/60",
                          )}
                        >
                          {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                      ) : null}

                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/78 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
                        {formattedTime}
                      </span>

                      {photo.status === "pending" ? (
                        <span className="pointer-events-none absolute top-1.5 right-1.5 rounded bg-amber-950/88 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-200">
                          Pending
                        </span>
                      ) : photo.status === "rejected" ? (
                        <span className="pointer-events-none absolute top-1.5 right-1.5 rounded bg-red-950/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-red-200">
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
      </div>

      <PhotoLightbox
        photos={orderedPhotos}
        activeIndex={activeIndex}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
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
