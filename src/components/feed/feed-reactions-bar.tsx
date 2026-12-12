"use client";

import {
  Flame,
  Heart,
  MessageCircle,
  Smile,
  ThumbsUp,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FeedReactionSummary } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";
import type { FeedReactionType } from "@/types/database.types";

const REACTIONS: ReadonlyArray<{
  type: FeedReactionType;
  label: string;
  icon: typeof ThumbsUp;
  activeClass: string;
  iconTint: string;
  filledWhenActive: boolean;
}> = [
  {
    type: "like",
    label: "Like",
    icon: ThumbsUp,
    activeClass: "bg-accent-soft text-primary ring-1 ring-inset ring-primary/25",
    iconTint: "text-primary",
    filledWhenActive: false,
  },
  {
    type: "heart",
    label: "Heart",
    icon: Heart,
    activeClass:
      "bg-rose-500/12 text-rose-600 ring-1 ring-inset ring-rose-500/25 dark:bg-rose-400/15 dark:text-rose-400",
    iconTint: "text-rose-500",
    filledWhenActive: true,
  },
  {
    type: "laugh",
    label: "Haha",
    icon: Smile,
    activeClass:
      "bg-amber-500/14 text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300",
    iconTint: "text-amber-600 dark:text-amber-400",
    filledWhenActive: false,
  },
  {
    type: "fire",
    label: "Fire",
    icon: Flame,
    activeClass:
      "bg-orange-500/12 text-orange-600 ring-1 ring-inset ring-orange-500/25 dark:bg-orange-400/15 dark:text-orange-400",
    iconTint: "text-orange-500",
    filledWhenActive: true,
  },
];

function getReactionMeta(type: FeedReactionType) {
  return REACTIONS.find((r) => r.type === type) ?? REACTIONS[0]!;
}

function summarizeReactorNames(
  reactions: FeedReactionSummary,
  currentUserId: string,
): string {
  const { reactors, totalCount } = reactions;
  if (totalCount === 0) return "";
  const labels = reactors.map((r) =>
    r.user_id === currentUserId ? "You" : r.authorName.split(" ")[0] ?? r.authorName,
  );
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels[0]}, ${labels[1]}, and ${labels.length - 2} other${labels.length - 2 === 1 ? "" : "s"}`;
}

interface FeedReactionsBarProps {
  postId: string;
  reactions: FeedReactionSummary;
  commentCount: number;
  commentsOpen: boolean;
  currentUserId: string;
  currentUserName: string;
  onToggleComments: () => void;
  onReactionsUpdated: (postId: string, reactions: FeedReactionSummary) => void;
  onError: (message: string) => void;
}

export function FeedReactionsBar({
  postId,
  reactions,
  commentCount,
  commentsOpen,
  currentUserId,
  currentUserName,
  onToggleComments,
  onReactionsUpdated,
  onError,
}: FeedReactionsBarProps) {
  const [isMutating, setIsMutating] = useState(false);
  const [showReactors, setShowReactors] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showReactors) return;
    function handleOutside(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setShowReactors(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setShowReactors(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [showReactors]);

  function buildOptimisticState(
    nextReaction: FeedReactionType | null,
  ): FeedReactionSummary {
    const counts = { ...reactions.counts };
    if (reactions.viewerReaction) {
      counts[reactions.viewerReaction] = Math.max(
        0,
        counts[reactions.viewerReaction] - 1,
      );
    }
    if (nextReaction) {
      counts[nextReaction] += 1;
    }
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

    return {
      counts,
      totalCount: counts.like + counts.heart + counts.laugh + counts.fire,
      viewerReaction: nextReaction,
      reactors,
    };
  }

  async function handleUnreact() {
    if (isMutating || !reactions.viewerReaction) return;
    setIsMutating(true);
    onError("");
    const prev = reactions;
    onReactionsUpdated(postId, buildOptimisticState(null));

    try {
      const response = await fetch(`/api/feed/${postId}/reactions`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        reactions?: FeedReactionSummary;
        error?: string;
      };
      if (!response.ok || !payload.reactions) {
        onReactionsUpdated(postId, prev);
        onError(payload.error ?? "Unable to remove reaction.");
      } else {
        onReactionsUpdated(postId, payload.reactions);
        if (payload.reactions.totalCount === 0) {
          setShowReactors(false);
        }
      }
    } catch {
      onReactionsUpdated(postId, prev);
      onError("Network error while removing reaction.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleReactionClick(type: FeedReactionType) {
    if (isMutating) return;
    if (reactions.viewerReaction === type) {
      await handleUnreact();
      return;
    }

    setIsMutating(true);
    onError("");
    const prev = reactions;
    onReactionsUpdated(postId, buildOptimisticState(type));

    try {
      const response = await fetch(`/api/feed/${postId}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: type }),
      });
      const payload = (await response.json()) as {
        reactions?: FeedReactionSummary;
        error?: string;
      };
      if (!response.ok || !payload.reactions) {
        onReactionsUpdated(postId, prev);
        onError(payload.error ?? "Unable to save reaction.");
      } else {
        onReactionsUpdated(postId, payload.reactions);
      }
    } catch {
      onReactionsUpdated(postId, prev);
      onError("Network error while updating reaction.");
    } finally {
      setIsMutating(false);
    }
  }

  const reactorSummaryText = summarizeReactorNames(reactions, currentUserId);

  return (
    <div className="space-y-2 border-t border-border/65 pt-2.5">
      {reactions.totalCount > 0 ? (
        <div ref={popoverRef} className="relative flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowReactors((prev) => !prev)}
            className="text-[11.5px] text-muted-foreground transition-colors hover:text-foreground hover:underline"
          >
            {reactorSummaryText}
          </button>

          {reactions.viewerReaction ? (
            <button
              type="button"
              disabled={isMutating}
              onClick={() => void handleUnreact()}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-45"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Unreact
            </button>
          ) : null}

          {showReactors ? (
            <div
              role="dialog"
              aria-label="People who reacted"
              className="popover-enter absolute bottom-full left-0 z-20 mb-1.5 w-60 max-w-[calc(100vw-3rem)] origin-bottom-left rounded-xl border border-border bg-surface p-2.5 shadow-[var(--shadow-popover)]"
            >
              <div className="mb-1.5 flex items-center justify-between border-b border-border/70 pb-1.5">
                <span className="text-[11px] font-semibold text-foreground">
                  Reactions ({reactions.totalCount})
                </span>
                <button
                  type="button"
                  onClick={() => setShowReactors(false)}
                  aria-label="Close reactions list"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <ul className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
                {reactions.reactors.map((reactor) => {
                  const meta = getReactionMeta(reactor.reaction);
                  const Icon = meta.icon;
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
                      <span className={cn("inline-flex shrink-0 items-center gap-1 text-[11px]", meta.iconTint)}>
                        <Icon
                          className={cn(
                            "h-3 w-3",
                            meta.filledWhenActive ? "fill-current" : "",
                          )}
                          aria-hidden="true"
                        />
                        {meta.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {REACTIONS.map(
            ({ type, label, icon: Icon, activeClass, filledWhenActive }) => {
              const active = reactions.viewerReaction === type;
              const count = reactions.counts[type];
              return (
                <button
                  key={type}
                  type="button"
                  aria-label={active ? `Remove ${label}` : label}
                  title={active ? `Click to remove ${label}` : label}
                  aria-pressed={active}
                  disabled={isMutating}
                  onClick={() => void handleReactionClick(type)}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    count > 0 ? "px-2.5" : "w-8 px-0",
                    active
                      ? activeClass
                      : count > 0
                        ? "bg-subtle/75 text-foreground/85 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
                        : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[15px] w-[15px]",
                      active && filledWhenActive ? "fill-current" : "",
                    )}
                    aria-hidden="true"
                  />
                  {count > 0 ? (
                    <span className="font-mono text-[11.5px] tabular-nums">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            },
          )}
        </div>

        <button
          type="button"
          aria-expanded={commentsOpen}
          onClick={onToggleComments}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors duration-150 active:scale-95",
            commentsOpen
              ? "bg-subtle text-foreground"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          <MessageCircle className="h-[15px] w-[15px]" aria-hidden="true" />
          <span className="tabular-nums">
            {commentCount > 0 ? commentCount : "Comment"}
          </span>
        </button>
      </div>
    </div>
  );
}
