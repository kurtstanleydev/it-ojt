"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import type { PhotoApprovalStatus } from "@/types/database.types";

export interface ReviewUndoToastState {
  id: number;
  items: ReviewQueuePhotoItem[];
  previousStatus: PhotoApprovalStatus;
  appliedDecision: "approved" | "rejected";
  label: string;
}

interface ReviewUndoToastProps {
  toast: ReviewUndoToastState | null;
  isUndoing: boolean;
  durationMs?: number;
  onDismiss: () => void;
  onUndo: () => void;
}

export function ReviewUndoToast({
  toast,
  isUndoing,
  durationMs = 4000,
  onDismiss,
  onUndo,
}: ReviewUndoToastProps) {
  const remainingRef = useRef<number>(durationMs);
  const startedAtRef = useRef<number>(0);

  // Auto-dismiss after durationMs, pausing cleanly while tab is hidden
  useEffect(() => {
    if (!toast) return;
    remainingRef.current = durationMs;
    startedAtRef.current = Date.now();
    let timerId: number | null = null;

    function arm(delay: number) {
      startedAtRef.current = Date.now();
      timerId = window.setTimeout(() => {
        onDismiss();
      }, Math.max(0, delay));
    }

    function handleVisibility() {
      if (document.visibilityState === "hidden") {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      } else if (remainingRef.current > 0) {
        arm(remainingRef.current);
      } else {
        onDismiss();
      }
    }

    if (document.visibilityState !== "hidden") {
      arm(remainingRef.current);
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [toast, durationMs, onDismiss]);

  if (!toast) {
    return null;
  }

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="toast-enter fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xs items-center justify-between gap-3 rounded-full bg-zinc-950/95 px-4 py-2.5 text-xs text-zinc-50 shadow-[0_12px_32px_-8px_rgb(0_0_0_/_0.55)] ring-1 ring-white/10 backdrop-blur-md dark:bg-zinc-100/95 dark:text-zinc-950 dark:ring-black/10 md:bottom-6"
    >
      <span className="truncate font-medium">{toast.label}</span>
      <button
        type="button"
        disabled={isUndoing}
        onClick={onUndo}
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/14 px-2.5 py-1 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 hover:bg-white/22 dark:bg-black/10 dark:text-zinc-950 dark:hover:bg-black/18"
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
        Undo
      </button>
    </div>
  );
}
