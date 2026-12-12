"use client";

import { MessageCircle, ThumbsUp } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  FEED_REACTIONS,
  FeedReactionTray,
  FeedReactorsPopover,
  getFeedReactionMeta,
} from "@/components/feed/feed-reaction-tray";
import type { FeedReactionSummary } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";
import type { FeedReactionType } from "@/types/database.types";

const LONG_PRESS_MS = 320;
const HOVER_OPEN_MS = 240;
const HOVER_CLOSE_MS = 220;
const MOVE_CANCEL_PX = 10;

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
  const [trayOpen, setTrayOpen] = useState(false);
  const [hoveredType, setHoveredType] = useState<FeedReactionType | null>(null);
  const [showReactors, setShowReactors] = useState(false);

  const reactionGroupRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const reactorsRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; id: number } | null>(
    null,
  );
  const didLongPressRef = useRef(false);
  const isTouchDraggingRef = useRef(false);
  const draggedTypeRef = useRef<FeedReactionType | null>(null);

  const clearAllTimers = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  useEffect(() => {
    if (!trayOpen && !showReactors) return;
    function handleOutside(event: PointerEvent) {
      const target = event.target as Node;
      if (trayOpen && !reactionGroupRef.current?.contains(target)) {
        setTrayOpen(false);
        setHoveredType(null);
      }
      if (showReactors && !reactorsRef.current?.contains(target)) {
        setShowReactors(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setTrayOpen(false);
        setHoveredType(null);
        setShowReactors(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [trayOpen, showReactors]);

  useEffect(() => {
    if (!trayOpen) return;
    function preventDragScroll(event: TouchEvent) {
      if (isTouchDraggingRef.current) event.preventDefault();
    }
    window.addEventListener("touchmove", preventDragScroll, { passive: false });
    return () => window.removeEventListener("touchmove", preventDragScroll);
  }, [trayOpen]);

  const topReactionTypes = useMemo(
    () =>
      [...FEED_REACTIONS]
        .filter((r) => reactions.counts[r.type] > 0)
        .sort((a, b) => reactions.counts[b.type] - reactions.counts[a.type])
        .slice(0, 3),
    [reactions.counts],
  );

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
    if (nextReaction) counts[nextReaction] += 1;
    const others = reactions.reactors.filter(
      (r) => r.user_id !== currentUserId,
    );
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

  async function removeReaction() {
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
        if (payload.reactions.totalCount === 0) setShowReactors(false);
      }
    } catch {
      onReactionsUpdated(postId, prev);
      onError("Network error while removing reaction.");
    } finally {
      setIsMutating(false);
    }
  }

  async function selectReaction(type: FeedReactionType) {
    setTrayOpen(false);
    setHoveredType(null);
    if (isMutating) return;
    if (reactions.viewerReaction === type) {
      await removeReaction();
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

  function hitTestTrayReaction(
    clientX: number,
    clientY: number,
  ): FeedReactionType | null {
    const tray = trayRef.current;
    if (!tray) return null;
    const trayRect = tray.getBoundingClientRect();
    if (clientY < trayRect.top - 52 || clientY > trayRect.bottom + 36) {
      return null;
    }
    const buttons = tray.querySelectorAll<HTMLElement>("[data-reaction-type]");
    for (const btn of buttons) {
      const rect = btn.getBoundingClientRect();
      if (clientX >= rect.left - 4 && clientX <= rect.right + 4) {
        return btn.dataset.reactionType as FeedReactionType;
      }
    }
    return null;
  }

  function handlePrimaryPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (isMutating || event.pointerType === "mouse") return;
    didLongPressRef.current = false;
    isTouchDraggingRef.current = false;
    draggedTypeRef.current = null;
    pointerStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
    };

    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      didLongPressRef.current = true;
      isTouchDraggingRef.current = true;
      if (pointerStartRef.current) {
        try {
          triggerBtnRef.current?.setPointerCapture(pointerStartRef.current.id);
        } catch {
          // Pointer capture may fail if pointer already lifted
        }
      }
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(10);
      }
      setShowReactors(false);
      setTrayOpen(true);
    }, LONG_PRESS_MS);
  }

  function handlePrimaryPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType === "mouse") return;
    if (!isTouchDraggingRef.current) {
      const start = pointerStartRef.current;
      if (!start) return;
      if (
        Math.hypot(event.clientX - start.x, event.clientY - start.y) >
          MOVE_CANCEL_PX &&
        longPressTimerRef.current !== null
      ) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      return;
    }
    const match = hitTestTrayReaction(event.clientX, event.clientY);
    if (match !== draggedTypeRef.current) {
      draggedTypeRef.current = match;
      setHoveredType(match);
    }
  }

  function handlePrimaryPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType === "mouse") return;
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    try {
      if (triggerBtnRef.current?.hasPointerCapture(event.pointerId)) {
        triggerBtnRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      // ignore
    }
    pointerStartRef.current = null;

    if (isTouchDraggingRef.current) {
      isTouchDraggingRef.current = false;
      const picked = draggedTypeRef.current;
      draggedTypeRef.current = null;
      if (picked) void selectReaction(picked);
    }
  }

  function handlePrimaryPointerCancel() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
    isTouchDraggingRef.current = false;
    draggedTypeRef.current = null;
  }

  function handlePrimaryClick() {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    clearAllTimers();
    setTrayOpen(false);
    if (reactions.viewerReaction) {
      void removeReaction();
    } else {
      void selectReaction("like");
    }
  }

  function handlePrimaryKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setTrayOpen(true);
    }
  }

  function handleGroupPointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (trayOpen) return;
    hoverOpenTimerRef.current = window.setTimeout(() => {
      hoverOpenTimerRef.current = null;
      setShowReactors(false);
      setTrayOpen(true);
    }, HOVER_OPEN_MS);
  }

  function handleGroupPointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    hoverCloseTimerRef.current = window.setTimeout(() => {
      hoverCloseTimerRef.current = null;
      setTrayOpen(false);
      setHoveredType(null);
    }, HOVER_CLOSE_MS);
  }

  const activeMeta = reactions.viewerReaction
    ? getFeedReactionMeta(reactions.viewerReaction)
    : null;

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border/65 pt-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <div
          ref={reactionGroupRef}
          onPointerEnter={handleGroupPointerEnter}
          onPointerLeave={handleGroupPointerLeave}
          className="relative"
        >
          {trayOpen ? (
            <FeedReactionTray
              trayRef={trayRef}
              viewerReaction={reactions.viewerReaction}
              hoveredType={hoveredType}
              onHoverChange={setHoveredType}
              onSelect={(type) => void selectReaction(type)}
            />
          ) : null}

          <button
            ref={triggerBtnRef}
            type="button"
            disabled={isMutating}
            aria-pressed={Boolean(activeMeta)}
            aria-haspopup="menu"
            aria-expanded={trayOpen}
            aria-label={
              activeMeta
                ? `${activeMeta.label} reacted. Tap to remove, or hold for more reactions.`
                : "Like post. Hold or hover for more reactions."
            }
            onPointerDown={handlePrimaryPointerDown}
            onPointerMove={handlePrimaryPointerMove}
            onPointerUp={handlePrimaryPointerUp}
            onPointerCancel={handlePrimaryPointerCancel}
            onContextMenu={(event) => event.preventDefault()}
            onClick={handlePrimaryClick}
            onKeyDown={handlePrimaryKeyDown}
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
                width={18}
                height={18}
                draggable={false}
                className="h-[18px] w-[18px] shrink-0 object-contain"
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
                setTrayOpen(false);
                setShowReactors((prev) => !prev);
              }}
              aria-expanded={showReactors}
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
                    width={16}
                    height={16}
                    loading="lazy"
                    decoding="async"
                    className="h-4 w-4 rounded-full bg-surface object-contain ring-[1.5px] ring-surface"
                  />
                ))}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {reactions.totalCount}
              </span>
            </button>

            {showReactors ? (
              <FeedReactorsPopover
                reactions={reactions}
                currentUserId={currentUserId}
                onClose={() => setShowReactors(false)}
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
