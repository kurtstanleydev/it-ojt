"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  clampSidebarWidth,
  SIDEBAR_COLLAPSE_SNAP_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_STORAGE_KEY,
  SIDEBAR_WIDTH_STORAGE_KEY,
} from "@/lib/preferences/constants";

const sidebarListeners = new Set<() => void>();

export function notifySidebarListeners(): void {
  sidebarListeners.forEach((listener) => listener());
}

export function subscribeSidebar(listener: () => void): () => void {
  sidebarListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === SIDEBAR_STORAGE_KEY ||
      event.key === SIDEBAR_WIDTH_STORAGE_KEY
    ) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    sidebarListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getSidebarSnapshot(fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export function getSidebarWidthSnapshot(fallback: number): number {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return clampSidebarWidth(parsed);
  } catch {
    return fallback;
  }
}

interface UseSidebarResizeOptions {
  collapsed: boolean;
  width: number;
  onToggleSidebar: () => void;
  onResizeCommit: (next: { collapsed: boolean; width?: number }) => void;
}

export function useSidebarResize({
  collapsed,
  width,
  onToggleSidebar,
  onResizeCommit,
}: UseSidebarResizeOptions) {
  const [dragState, setDragState] = useState<{
    width: number;
    collapsed: boolean;
  } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startWidth: number;
    moved: boolean;
  } | null>(null);

  const isDragging = dragState !== null;
  const effectiveCollapsed = dragState ? dragState.collapsed : collapsed;
  const effectiveWidth = effectiveCollapsed
    ? SIDEBAR_COLLAPSED_WIDTH
    : dragState
      ? dragState.width
      : clampSidebarWidth(width);

  function handleResizePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const startW = collapsed
      ? SIDEBAR_COLLAPSED_WIDTH
      : clampSidebarWidth(width);
    dragRef.current = { startX: event.clientX, startWidth: startW, moved: false };
    setDragState({ width: startW, collapsed });
  }

  function handleResizePointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = dragRef.current;
    if (!active) return;
    const dx = event.clientX - active.startX;
    if (Math.abs(dx) > 2) active.moved = true;
    const rawNext = active.startWidth + dx;
    if (rawNext < SIDEBAR_COLLAPSE_SNAP_WIDTH) {
      setDragState({ width: SIDEBAR_COLLAPSED_WIDTH, collapsed: true });
    } else {
      setDragState({ width: clampSidebarWidth(rawNext), collapsed: false });
    }
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const active = dragRef.current;
    if (!active) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const finalState = dragState;
    dragRef.current = null;
    setDragState(null);
    if (!active.moved || !finalState) return;
    if (finalState.collapsed) {
      onResizeCommit({ collapsed: true });
    } else {
      onResizeCommit({ collapsed: false, width: finalState.width });
    }
  }

  function handleSeparatorKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (collapsed) return;
      const next = width - 12;
      if (next < SIDEBAR_MIN_WIDTH) {
        onResizeCommit({ collapsed: true });
      } else {
        onResizeCommit({ collapsed: false, width: clampSidebarWidth(next) });
      }
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (collapsed) {
        onResizeCommit({ collapsed: false, width: clampSidebarWidth(width) });
      } else {
        onResizeCommit({
          collapsed: false,
          width: clampSidebarWidth(width + 12),
        });
      }
    } else if (event.key === "Home") {
      event.preventDefault();
      onResizeCommit({ collapsed: false, width: SIDEBAR_MIN_WIDTH });
    } else if (event.key === "End") {
      event.preventDefault();
      onResizeCommit({ collapsed: false, width: SIDEBAR_MAX_WIDTH });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggleSidebar();
    }
  }

  return {
    isDragging,
    effectiveCollapsed,
    effectiveWidth,
    handleResizePointerDown,
    handleResizePointerMove,
    finishDrag,
    handleSeparatorKeyDown,
  };
}
