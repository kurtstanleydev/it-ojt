"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, type TouchEvent as ReactTouchEvent } from "react";
import { formatExactManilaTime } from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import type { FeedMediaItem } from "@/lib/feed/feed-service";

export interface FeedLightboxState {
  media: FeedMediaItem[];
  index: number;
  authorName: string;
  createdAt: string;
}

interface FeedPhotoLightboxProps {
  state: FeedLightboxState | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function FeedPhotoLightbox({
  state,
  onClose,
  onNavigate,
}: FeedPhotoLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!state) return;
    for (const neighbor of [
      state.media[state.index - 1],
      state.media[state.index + 1],
    ]) {
      const url = neighbor?.fullUrl ?? neighbor?.thumbUrl;
      if (url && !preloadedUrlsRef.current.has(url)) {
        preloadedUrlsRef.current.add(url);
        const img = new window.Image();
        img.decoding = "async";
        img.src = url;
      }
    }
  }, [state]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (state && !dialog.open) dialog.showModal();
    else if (!state && dialog.open) dialog.close();
  }, [state]);

  // Safari fallback for light-dismiss when <dialog closedby="any"> is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    function handleBackdropClick(event: MouseEvent) {
      if (!dialog || event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    }
    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  useEffect(() => {
    if (!state) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (!state) return;
      if (event.key === "ArrowLeft" && state.index > 0) {
        event.preventDefault();
        onNavigate(state.index - 1);
      } else if (
        event.key === "ArrowRight" &&
        state.index < state.media.length - 1
      ) {
        event.preventDefault();
        onNavigate(state.index + 1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state, onNavigate]);

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.05) {
      swipeRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    swipeRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!state || !start || event.changedTouches.length === 0) return;
    if ((window.visualViewport?.scale ?? 1) > 1.05) return;
    const end = event.changedTouches[0];
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const elapsed = Math.max(1, Date.now() - start.time);
    if (dy > 0 && dy > Math.abs(dx) * 1.4) {
      const verticalVelocity = dy / elapsed;
      if (dy >= 96 || (dy >= 48 && verticalVelocity > 0.35)) {
        dialogRef.current?.close();
      }
      return;
    }
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(dx) >= 56 || (Math.abs(dx) >= 28 && velocity > 0.3)) {
      const next = state.index + (dx < 0 ? 1 : -1);
      if (next >= 0 && next < state.media.length) {
        onNavigate(next);
      }
    }
  }

  const activeMedia = state ? (state.media[state.index] ?? null) : null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      aria-label="Feed photo viewer"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[min(94vw,54rem)] sm:rounded-xl sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      {state && activeMedia ? (
        <div className="flex min-h-full flex-col sm:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border sm:py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white sm:text-foreground">
                {state.authorName}
              </p>
              <p className="truncate text-[11px] text-zinc-400 sm:text-muted-foreground">
                {formatExactManilaTime(state.createdAt)}
                {state.media.length > 1
                  ? ` · ${state.index + 1} / ${state.media.length}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {state.media.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={state.index <= 0}
                    onClick={() => onNavigate(state.index - 1)}
                    aria-label="Previous photo"
                    className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={state.index >= state.media.length - 1}
                    onClick={() => onNavigate(state.index + 1)}
                    aria-label="Next photo"
                    className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close photo"
                className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex flex-1 items-center justify-center bg-zinc-950 p-0 pb-[env(safe-area-inset-bottom)] [touch-action:pan-y_pinch-zoom] sm:max-h-[72dvh] sm:min-h-[300px] sm:p-4"
          >
            {activeMedia.fullUrl ?? activeMedia.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={activeMedia.id}
                src={activeMedia.fullUrl ?? activeMedia.thumbUrl}
                alt={`Photo ${state.index + 1} by ${state.authorName}`}
                decoding="async"
                className="max-h-[82dvh] w-auto max-w-full object-contain sm:max-h-[66dvh] sm:rounded-lg"
              />
            ) : (
              <p className="py-12 text-sm text-zinc-400">Image unavailable</p>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
