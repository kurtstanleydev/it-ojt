"use client";

import { X } from "lucide-react";
import type { RefObject } from "react";
import type { FeedReactionSummary } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";
import type { FeedReactionType } from "@/types/database.types";

export const FEED_REACTIONS: ReadonlyArray<{
  type: FeedReactionType;
  label: string;
  src: string;
  activeClass: string;
  labelTone: string;
}> = [
  {
    type: "like",
    label: "Like",
    src: "/reactions/like.webp",
    activeClass: "bg-accent-soft text-primary",
    labelTone: "text-primary",
  },
  {
    type: "heart",
    label: "Love",
    src: "/reactions/heart.webp",
    activeClass:
      "bg-rose-500/12 text-rose-600 dark:bg-rose-400/15 dark:text-rose-400",
    labelTone: "text-rose-600 dark:text-rose-400",
  },
  {
    type: "care",
    label: "Care",
    src: "/reactions/care.webp",
    activeClass:
      "bg-amber-500/14 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    labelTone: "text-amber-700 dark:text-amber-300",
  },
  {
    type: "laugh",
    label: "Haha",
    src: "/reactions/laugh.webp",
    activeClass:
      "bg-amber-500/14 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    labelTone: "text-amber-700 dark:text-amber-300",
  },
  {
    type: "wow",
    label: "Wow",
    src: "/reactions/wow.webp",
    activeClass:
      "bg-amber-500/14 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    labelTone: "text-amber-700 dark:text-amber-300",
  },
  {
    type: "sad",
    label: "Sad",
    src: "/reactions/sad.webp",
    activeClass:
      "bg-sky-500/12 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400",
    labelTone: "text-sky-600 dark:text-sky-400",
  },
  {
    type: "angry",
    label: "Angry",
    src: "/reactions/angry.webp",
    activeClass:
      "bg-red-500/12 text-red-600 dark:bg-red-400/15 dark:text-red-400",
    labelTone: "text-red-600 dark:text-red-400",
  },
];

export function getFeedReactionMeta(type: FeedReactionType) {
  return FEED_REACTIONS.find((r) => r.type === type) ?? FEED_REACTIONS[0]!;
}

export function buildOptimisticReactionState(
  reactions: FeedReactionSummary,
  nextReaction: FeedReactionType | null,
  currentUserId: string,
  currentUserName: string,
): FeedReactionSummary {
  const counts = { ...reactions.counts };
  if (reactions.viewerReaction) {
    counts[reactions.viewerReaction] = Math.max(
      0,
      counts[reactions.viewerReaction] - 1,
    );
  }
  if (nextReaction) counts[nextReaction] += 1;

  const others = reactions.reactors.filter((r) => r.user_id !== currentUserId);
  const reactors = nextReaction
    ? [
        {
          user_id: currentUserId,
          authorName: currentUserName,
          reaction: nextReaction,
        },
        ...others,
      ]
    : others;

  const totalCount = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return {
    counts,
    totalCount,
    viewerReaction: nextReaction,
    reactors,
  };
}

interface FeedReactionTrayProps {
  trayRef: RefObject<HTMLDivElement | null>;
  viewerReaction: FeedReactionType | null;
  hoveredType: FeedReactionType | null;
  onHoverChange: (type: FeedReactionType | null) => void;
  onSelect: (type: FeedReactionType) => void;
}

export function FeedReactionTray({
  trayRef,
  viewerReaction,
  hoveredType,
  onHoverChange,
  onSelect,
}: FeedReactionTrayProps) {
  return (
    <div className="absolute bottom-full left-0 z-30 pb-2">
      <div
        ref={trayRef}
        role="menu"
        aria-label="Choose a reaction"
        className="popover-enter flex origin-bottom-left items-center gap-0.5 rounded-full border border-border bg-surface/95 px-1.5 py-1.5 shadow-[var(--shadow-popover)] backdrop-blur-md sm:gap-1 sm:px-2"
      >
        {FEED_REACTIONS.map((item) => {
          const isHighlighted = hoveredType === item.type;
          const isSelected = viewerReaction === item.type;
          return (
            <button
              key={item.type}
              type="button"
              role="menuitem"
              data-reaction-type={item.type}
              aria-label={item.label}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") onHoverChange(item.type);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") onHoverChange(null);
              }}
              onClick={() => onSelect(item.type)}
              className="relative flex h-9 w-9 select-none items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:w-10"
            >
              {isHighlighted ? (
                <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-950 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950">
                  {item.label}
                </span>
              ) : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt=""
                width={36}
                height={36}
                draggable={false}
                className={cn(
                  "h-[34px] w-[34px] select-none object-contain transition-transform duration-150 ease-[var(--ease-out)] will-change-transform sm:h-9 sm:w-9",
                  isHighlighted ? "-translate-y-2 scale-[1.36]" : "scale-100",
                )}
              />
              {isSelected ? (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-primary"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface FeedReactorsPopoverProps {
  reactions: FeedReactionSummary;
  currentUserId: string;
  onClose: () => void;
}

export function FeedReactorsPopover({
  reactions,
  currentUserId,
  onClose,
}: FeedReactorsPopoverProps) {
  return (
    <div
      role="dialog"
      aria-label="People who reacted"
      className="popover-enter absolute bottom-full left-0 z-30 mb-1.5 w-60 max-w-[calc(100vw-3rem)] origin-bottom-left rounded-xl border border-border bg-surface p-2.5 shadow-[var(--shadow-popover)]"
    >
      <div className="mb-1.5 flex items-center justify-between border-b border-border/70 pb-1.5">
        <span className="text-[11px] font-semibold text-foreground">
          Reactions ({reactions.totalCount})
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reactions list"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <ul className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
        {reactions.reactors.map((reactor) => {
          const meta = getFeedReactionMeta(reactor.reaction);
          return (
            <li
              key={reactor.user_id}
              className="flex items-center justify-between gap-2"
            >
              <span className="truncate text-foreground">
                {reactor.user_id === currentUserId
                  ? `${reactor.authorName} (You)`
                  : reactor.authorName}
              </span>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium",
                  meta.labelTone,
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={meta.src}
                  alt=""
                  width={18}
                  height={18}
                  className="h-[18px] w-[18px] object-contain"
                />
                {meta.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
