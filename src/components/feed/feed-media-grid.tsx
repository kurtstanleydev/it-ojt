"use client";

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
        ? "max-w-[440px]"
        : ratio < 1.25
          ? "max-w-[580px]"
          : "max-w-[860px]";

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
          src={item.fullUrl ?? item.thumbUrl}
          alt={`Photo by ${authorName}`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Photo"
          className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-95"
        />
      </button>
    );
  }

  if (media.length === 2) {
    return (
      <div className="grid max-w-[920px] grid-cols-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
        {media.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenMedia(media, idx)}
            className="group relative aspect-[4/5] w-full overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:aspect-[4/3]"
          >
            <PhotoImage
              src={item.thumbUrl ?? item.fullUrl}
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
  }

  if (media.length === 3) {
    return (
      <div className="grid max-h-[480px] max-w-[920px] aspect-[16/10] grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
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
              src={
                idx === 0
                  ? (item.fullUrl ?? item.thumbUrl)
                  : (item.thumbUrl ?? item.fullUrl)
              }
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
  }

  // 4+ photos: balanced 2x2 mosaic with a clean +N overlay on the 4th tile
  const visible = media.slice(0, 4);
  const overflowCount = media.length - 4;

  return (
    <div className="grid max-w-[920px] grid-cols-2 gap-1 overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
      {visible.map((item, idx) => {
        const showOverflow = idx === 3 && overflowCount > 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenMedia(media, idx)}
            className="group relative aspect-[16/10] w-full overflow-hidden bg-subtle text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:aspect-[4/3]"
          >
            <PhotoImage
              src={item.thumbUrl ?? item.fullUrl}
              alt={`Photo ${idx + 1} by ${authorName}`}
              loading="lazy"
              decoding="async"
              fallbackLabel="Photo"
              className="transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-92"
            />
            {showOverflow ? (
              <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/55 font-mono text-lg font-semibold tracking-tight text-white backdrop-blur-[2px]">
                +{overflowCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
