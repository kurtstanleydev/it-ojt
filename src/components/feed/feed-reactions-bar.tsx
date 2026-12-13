"use client";

import { MessageCircle, ThumbsUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  buildOptimisticReactionState,
  FEED_REACTIONS,
  FeedReactionTray,
  FeedReactorsPopover,
  getFeedReactionMeta,
} from "@/components/feed/feed-reaction-tray";
import { useReactionTrayGestures } from "@/components/feed/use-reaction-tray-gestures";
import type { FeedReactionSummary } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";
import type { FeedReactionType } from "@/types/database.types";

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
  const reactionGroupRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const reactorsRef = useRef<HTMLDivElement | null>(null);

  const topReactionTypes = useMemo(
    () =>
      [...FEED_REACTIONS]
        .filter((r) => reactions.counts[r.type] > 0)
        .sort((a, b) => reactions.counts[b.type] - reactions.counts[a.type])
        .slice(0, 3),
    [reactions.counts],
  );

  async function removeReaction() {
    if (isMutating || !reactions.viewerReaction) return;
    setIsMutating(true);
    onError("");
    const prev = reactions;
    onReactionsUpdated(
      postId,
      buildOptimisticReactionState(reactions, null, currentUserId, currentUserName),
    );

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
        if (payload.reactions.totalCount === 0) gestures.setShowReactors(false);
      }
    } catch {
      onReactionsUpdated(postId, prev);
      onError("Network error while removing reaction.");
    } finally {
      setIsMutating(false);
    }
  }

  async function selectReaction(type: FeedReactionType) {
    gestures.setTrayOpen(false);
    gestures.setHoveredType(null);
    if (isMutating) return;
    if (reactions.viewerReaction === type) {
      await removeReaction();
      return;
    }

    setIsMutating(true);
    onError("");
    const prev = reactions;
    onReactionsUpdated(
      postId,
      buildOptimisticReactionState(reactions, type, currentUserId, currentUserName),
    );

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

  const gestures = useReactionTrayGestures({
    isMutating,
    viewerReaction: reactions.viewerReaction,
    reactionGroupRef,
    triggerBtnRef,
    trayRef,
    reactorsRef,
    onSelectReaction: selectReaction,
    onRemoveReaction: removeReaction,
  });

  const activeMeta = reactions.viewerReaction
    ? getFeedReactionMeta(reactions.viewerReaction)
    : null;

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border/65 pt-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <div
          ref={reactionGroupRef}
          onPointerEnter={gestures.handleGroupPointerEnter}
          onPointerLeave={gestures.handleGroupPointerLeave}
          className="relative"
        >
          {gestures.trayOpen ? (
            <FeedReactionTray
              trayRef={trayRef}
              viewerReaction={reactions.viewerReaction}
              hoveredType={gestures.hoveredType}
              onHoverChange={gestures.setHoveredType}
              onSelect={(type) => void selectReaction(type)}
            />
          ) : null}

          <button
            ref={triggerBtnRef}
            type="button"
            disabled={isMutating}
            aria-pressed={Boolean(activeMeta)}
            aria-haspopup="menu"
            aria-expanded={gestures.trayOpen}
            aria-label={
              activeMeta
                ? `${activeMeta.label} reacted. Tap to remove, or hold for more reactions.`
                : "Like post. Hold or hover for more reactions."
            }
            onPointerDown={gestures.handlePrimaryPointerDown}
            onPointerMove={gestures.handlePrimaryPointerMove}
            onPointerUp={gestures.handlePrimaryPointerUp}
            onPointerCancel={gestures.handlePrimaryPointerCancel}
            onContextMenu={(event) => event.preventDefault()}
            onClick={gestures.handlePrimaryClick}
            onKeyDown={gestures.handlePrimaryKeyDown}
            className={cn(
              "inline-flex h-8 select-none items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-55 [touch-action:pan-y]",
              activeMeta
                ? activeMeta.activeClass
                : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            {activeMeta ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeMeta.src}
                alt=""
                width={20}
                height={20}
                draggable={false}
                className="h-5 w-5 shrink-0 object-contain"
              />
            ) : (
              <ThumbsUp className="h-[15px] w-[15px] shrink-0" aria-hidden="true" />
            )}
            <span>{activeMeta ? activeMeta.label : "Like"}</span>
          </button>
        </div>

        {reactions.totalCount > 0 ? (
          <div ref={reactorsRef} className="relative">
            <button
              type="button"
              onClick={() => {
                gestures.setTrayOpen(false);
                gestures.setShowReactors((prev) => !prev);
              }}
              aria-expanded={gestures.showReactors}
              aria-label={`View ${reactions.totalCount} reaction${reactions.totalCount === 1 ? "" : "s"}`}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-subtle/60 px-2 text-[11.5px] font-medium text-muted-foreground transition-colors duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <span className="flex items-center -space-x-1">
                {topReactionTypes.map((item) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={item.type}
                    src={item.src}
                    alt=""
                    width={18}
                    height={18}
                    loading="lazy"
                    decoding="async"
                    className="h-[18px] w-[18px] object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]"
                  />
                ))}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {reactions.totalCount}
              </span>
            </button>

            {gestures.showReactors ? (
              <FeedReactorsPopover
                reactions={reactions}
                currentUserId={currentUserId}
                onClose={() => gestures.setShowReactors(false)}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        aria-expanded={commentsOpen}
        onClick={onToggleComments}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors duration-150 active:scale-95",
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
  );
}
