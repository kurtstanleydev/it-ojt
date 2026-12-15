"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PhotoImage } from "@/components/ui/photo-image";
import type { FeedMediaItem } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";

interface FeedMediaGridProps {
  media: FeedMediaItem[];
  authorName: string;
  onOpenMedia: (media: FeedMediaItem[], startIndex: number) => void;
}

function getSingleAspectRatio(item: FeedMediaItem): number {
  if (item.width && item.height && item.width > 0 && item.height > 0) {
    return Math.min(16 / 9, Math.max(4 / 5, item.width / item.height));
  }
  return 4 / 3;
}

function MobilePhotoCarousel({
  media,
  authorName,
  onOpenMedia,
}: FeedMediaGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const safeSlide = Math.min(activeSlide, Math.max(0, media.length - 1));

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  function handleScroll() {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const el = scrollRef.current;
      if (!el || el.clientWidth <= 0) return;
      const nextIdx = Math.max(
        0,
        Math.min(media.length - 1, Math.round(el.scrollLeft / el.clientWidth)),
      );
      setActiveSlide((prev) => (prev === nextIdx ? prev : nextIdx));
    });
  }

  function scrollToSlide(index: number) {
    const el = scrollRef.current;
    if (!el) return;
    setActiveSlide(index);
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <div className="sm:hidden">
      <div className="relative overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {media.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenMedia(media, idx)}
              aria-label={`Open photo ${idx + 1} of ${media.length} by ${authorName}`}
              className="relative aspect-[4/3] w-full shrink-0 snap-center snap-always overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <PhotoImage
                src={item.thumbUrl ?? item.fullUrl}
                photoId={item.id}
                mediaSource="feed"
                alt={`Photo ${idx + 1} by ${authorName}`}
                loading="lazy"
                decoding="async"
                fallbackLabel="Photo"
              />
            </button>
          ))}
        </div>

        {/* 1/N pill counter badge */}
        <span
          aria-live="polite"
          className="pointer-events-none absolute top-2.5 right-2.5 rounded-full bg-zinc-950/82 px-2 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums"
        >
          {safeSlide + 1}/{media.length}
        </span>
      </div>

      {/* Carousel dot indicators */}
      <div
        role="tablist"
        aria-label="Photo slides"
        className="mt-2 flex items-center justify-center gap-1.5"
      >
        {media.map((item, idx) => {
          const active = idx === safeSlide;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`View photo ${idx + 1} of ${media.length}`}
              onClick={() => scrollToSlide(idx)}
              className={cn(
                "h-1.5 rounded-full transition-[width,background-color] duration-200 ease-[var(--ease-out)]",
                active
                  ? "w-4 bg-primary"
                  : "w-1.5 bg-foreground/22 dark:bg-white/25",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

export function FeedMediaGrid({
  media,
  authorName,
  onOpenMedia,
}: FeedMediaGridProps) {
  if (media.length === 0) {
    return null;
  }

  if (media.length === 1) {
    const item = media[0]!;
    const ratio = getSingleAspectRatio(item);
    const widthConstraint =
      ratio < 0.95
        ? "max-w-[400px]"
        : ratio < 1.25
          ? "max-w-[480px]"
          : "max-w-[560px]";

    return (
      <button
        type="button"
        onClick={() => onOpenMedia(media, 0)}
        style={{ aspectRatio: String(ratio) }}
        className={cn(
          "group relative block max-h-[520px] w-full overflow-hidden rounded-xl bg-subtle text-left ring-1 ring-inset ring-black/6 transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:ring-white/10",
          widthConstraint,
        )}
      >
        <PhotoImage
          src={item.thumbUrl ?? item.fullUrl}
          photoId={item.id}
          mediaSource="feed"
          alt={`Photo by ${authorName}`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Photo"
          className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-95"
        />
      </button>
    );
  }

  // Multi-photo posts: swipeable scroll-snap carousel on mobile + balanced mosaic grids on >= sm
  let desktopGrid: ReactNode;

  if (media.length === 2) {
    desktopGrid = (
      <div className="hidden max-w-[920px] grid-cols-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10 sm:grid">
        {media.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenMedia(media, idx)}
            className="group relative aspect-[4/3] w-full overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <PhotoImage
              src={item.thumbUrl ?? item.fullUrl}
              photoId={item.id}
              mediaSource="feed"
              alt={`Photo ${idx + 1} by ${authorName}`}
              loading="lazy"
              decoding="async"
              fallbackLabel="Photo"
              className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-92"
            />
          </button>
        ))}
      </div>
    );
  } else if (media.length === 3) {
    desktopGrid = (
      <div className="hidden aspect-[16/10] max-h-[480px] max-w-[920px] grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10 sm:grid">
        {media.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenMedia(media, idx)}
            className={cn(
              "group relative h-full w-full overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              idx === 0 ? "row-span-2" : "",
            )}
          >
            <PhotoImage
              src={item.thumbUrl ?? item.fullUrl}
              photoId={item.id}
              mediaSource="feed"
              alt={`Photo ${idx + 1} by ${authorName}`}
              loading="lazy"
              decoding="async"
              fallbackLabel="Photo"
              className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-92"
            />
          </button>
        ))}
      </div>
    );
  } else {
    const visible = media.slice(0, 4);
    const overflowCount = media.length - 4;

    desktopGrid = (
      <div className="hidden max-w-[920px] grid-cols-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10 sm:grid">
        {visible.map((item, idx) => {
          const showOverflow = idx === 3 && overflowCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenMedia(media, idx)}
              className="group relative aspect-[4/3] w-full overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <PhotoImage
                photoId={item.id}
                mediaSource="feed"
                src={item.thumbUrl ?? item.fullUrl}
                alt={`Photo ${idx + 1} by ${authorName}`}
                loading="lazy"
                decoding="async"
                fallbackLabel="Photo"
                className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-92"
              />
              {showOverflow ? (
                <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/68 font-mono text-lg font-semibold tracking-tight text-white">
                  +{overflowCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <MobilePhotoCarousel
        media={media}
        authorName={authorName}
        onOpenMedia={onOpenMedia}
      />
      {desktopGrid}
    </>
  );
}
