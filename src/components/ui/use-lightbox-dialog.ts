"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";

const MAX_PRELOADED_URLS = 24;

export function useBoundedImagePreloader() {
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  return useCallback((url: string) => {
    const cache = preloadedUrlsRef.current;
    if (cache.has(url)) return;
    if (cache.size >= MAX_PRELOADED_URLS) {
      const oldest = cache.values().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.add(url);
    const img = new window.Image();
    img.decoding = "async";
    img.src = url;
  }, []);
}

interface UseLightboxDialogOptions {
  open: boolean;
  activeIndex: number | null;
  totalCount: number;
  disabled?: boolean;
  onStep: (delta: -1 | 1) => void;
}

export function useLightboxDialog({
  open,
  activeIndex,
  totalCount,
  disabled = false,
  onStep,
}: UseLightboxDialogOptions): {
  dialogRef: RefObject<HTMLDialogElement | null>;
  closeDialog: () => void;
  handleTouchStart: (event: ReactTouchEvent<HTMLDivElement>) => void;
  handleTouchEnd: (event: ReactTouchEvent<HTMLDivElement>) => void;
} {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for light-dismiss when <dialog closedby="any"> is unsupported
  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (disabled || activeIndex === null) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      const delta =
        event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const next = activeIndex + delta;
      if (delta === 0 || next < 0 || next >= totalCount) return;
      event.preventDefault();
      onStep(delta);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, activeIndex, totalCount, disabled, onStep]);

  const closeDialog = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (
      disabled ||
      event.touches.length !== 1 ||
      (window.visualViewport?.scale ?? 1) > 1.05
    ) {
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
    if (
      disabled ||
      !start ||
      activeIndex === null ||
      event.changedTouches.length === 0 ||
      (window.visualViewport?.scale ?? 1) > 1.05
    ) {
      return;
    }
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
    if (Math.abs(dx) >= 52 || (Math.abs(dx) >= 28 && velocity > 0.3)) {
      const delta: -1 | 1 = dx < 0 ? 1 : -1;
      const next = activeIndex + delta;
      if (next >= 0 && next < totalCount) {
        onStep(delta);
      }
    }
  }

  return { dialogRef, closeDialog, handleTouchStart, handleTouchEnd };
}
