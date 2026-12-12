"use client";

import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { cn } from "@/lib/utils";

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  keepMounted?: boolean;
  maxWidthClass?: string;
  bodyClassName?: string;
  children: ReactNode;
}

export function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  keepMounted = false,
  maxWidthClass = "sm:max-w-[480px]",
  bodyClassName,
  children,
}: MobileSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    startY: number;
    startTime: number;
    lastDelta: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.style.transform = "";
      dialog.style.transition = "";
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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
      if (!inside) {
        dialog.close();
      }
    }
    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  function handleHandleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) {
      dragRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    dragRef.current = {
      startY: touch.clientY,
      startTime: Date.now(),
      lastDelta: 0,
    };
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.style.transition = "none";
    }
  }

  function handleHandleTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    const state = dragRef.current;
    const dialog = dialogRef.current;
    if (!state || !dialog || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    const rawDelta = touch.clientY - state.startY;
    // Apply rubber-band damping if pulling upward past 0
    const offset = rawDelta < 0 ? rawDelta * 0.18 : rawDelta;
    state.lastDelta = rawDelta;
    dialog.style.transform = `translateY(${offset}px)`;
  }

  function handleHandleTouchEnd() {
    const state = dragRef.current;
    const dialog = dialogRef.current;
    dragRef.current = null;
    if (!state || !dialog) return;

    const elapsed = Math.max(1, Date.now() - state.startTime);
    const velocity = state.lastDelta / elapsed;
    const shouldDismiss =
      state.lastDelta >= 92 || (state.lastDelta >= 36 && velocity > 0.25);

    if (shouldDismiss) {
      dialog.style.transition = "";
      dialog.style.transform = "";
      dialog.close();
      return;
    }

    dialog.style.transition = "transform 220ms var(--ease-drawer)";
    dialog.style.transform = "translateY(0)";
    snapTimerRef.current = window.setTimeout(() => {
      snapTimerRef.current = null;
      if (dialogRef.current) {
        dialogRef.current.style.transition = "";
        dialogRef.current.style.transform = "";
      }
    }, 230);
  }

  const shouldRenderContent = open || keepMounted;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        // Ensure clean state sync on Escape across browsers
        event.preventDefault();
        dialogRef.current?.close();
      }}
      className={cn(
        "no-print sheet-dialog fixed hidden max-h-[90dvh] w-full max-w-none flex-col overflow-hidden border-border bg-surface p-0 text-foreground shadow-[var(--shadow-popover)] open:flex dark:border-white/[0.1] max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:m-0 max-sm:rounded-t-[20px] max-sm:border-t sm:inset-0 sm:m-auto sm:max-h-[86dvh] sm:w-[calc(100%-2rem)] sm:rounded-2xl sm:border",
        maxWidthClass,
      )}
    >
      {/* iOS Drag Handle (mobile only) */}
      <div
        onTouchStart={handleHandleTouchStart}
        onTouchMove={handleHandleTouchMove}
        onTouchEnd={handleHandleTouchEnd}
        onTouchCancel={handleHandleTouchEnd}
        className="flex shrink-0 cursor-grab touch-none items-center justify-center pt-2.5 pb-1 sm:hidden"
      >
        <span
          aria-hidden="true"
          className="h-1 w-9 rounded-full bg-foreground/18 dark:bg-white/22"
        />
      </div>

      {/* Sheet Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="min-w-0">
          <h2
            id={titleId}
            className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground tabular-nums">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {headerAction}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={`Close ${title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle/75 text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5",
          !footer && "pb-[max(1.25rem,env(safe-area-inset-bottom))]",
          bodyClassName,
        )}
      >
        {shouldRenderContent ? children : null}
      </div>

      {/* Optional Sticky Footer */}
      {footer ? (
        <div className="shrink-0 border-t border-border bg-surface px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
