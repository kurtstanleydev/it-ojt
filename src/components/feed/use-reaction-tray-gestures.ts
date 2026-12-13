"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { FeedReactionType } from "@/types/database.types";

const LONG_PRESS_MS = 320;
const HOVER_OPEN_MS = 240;
const HOVER_CLOSE_MS = 220;
const MOVE_CANCEL_PX = 10;

export function useReactionTrayGestures(options: {
  isMutating: boolean;
  viewerReaction: FeedReactionType | null;
  reactionGroupRef: RefObject<HTMLDivElement | null>;
  triggerBtnRef: RefObject<HTMLButtonElement | null>;
  trayRef: RefObject<HTMLDivElement | null>;
  reactorsRef: RefObject<HTMLDivElement | null>;
  onSelectReaction: (type: FeedReactionType) => Promise<void>;
  onRemoveReaction: () => Promise<void>;
}) {
  const {
    isMutating,
    viewerReaction,
    reactionGroupRef,
    triggerBtnRef,
    trayRef,
    reactorsRef,
    onSelectReaction,
    onRemoveReaction,
  } = options;

  const [trayOpen, setTrayOpen] = useState(false);
  const [hoveredType, setHoveredType] = useState<FeedReactionType | null>(null);
  const [showReactors, setShowReactors] = useState(false);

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
    for (const ref of [longPressTimerRef, hoverOpenTimerRef, hoverCloseTimerRef]) {
      if (ref.current !== null) {
        window.clearTimeout(ref.current);
        ref.current = null;
      }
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
  }, [trayOpen, showReactors, reactionGroupRef, reactorsRef]);

  useEffect(() => {
    if (!trayOpen) return;
    function preventDragScroll(event: TouchEvent) {
      if (isTouchDraggingRef.current) event.preventDefault();
    }
    window.addEventListener("touchmove", preventDragScroll, { passive: false });
    return () => window.removeEventListener("touchmove", preventDragScroll);
  }, [trayOpen]);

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
      if (picked) {
        setTrayOpen(false);
        setHoveredType(null);
        void onSelectReaction(picked);
      }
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
    if (viewerReaction) {
      void onRemoveReaction();
    } else {
      void onSelectReaction("like");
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

  return {
    trayOpen,
    setTrayOpen,
    hoveredType,
    setHoveredType,
    showReactors,
    setShowReactors,
    handlePrimaryPointerDown,
    handlePrimaryPointerMove,
    handlePrimaryPointerUp,
    handlePrimaryPointerCancel,
    handlePrimaryClick,
    handlePrimaryKeyDown,
    handleGroupPointerEnter,
    handleGroupPointerLeave,
  };
}
