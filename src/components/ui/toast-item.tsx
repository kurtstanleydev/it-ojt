"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  dismissToast,
  TOAST_MAX_VISIBLE,
  type ToastRecord,
  type ToastTone,
} from "@/lib/ui/toast";
import { cn } from "@/lib/utils";

const SWIPE_DISTANCE_PX = 48;
const SWIPE_VELOCITY_THRESHOLD = 0.14;

const TONE_ICON_STYLES: Record<ToastTone, string> = {
  default: "text-muted-foreground",
  success: "text-status-success",
  error: "text-status-danger",
  warning: "text-amber-600 dark:text-amber-400",
  info: "text-primary",
};

function ToastToneIcon({ tone }: { tone: ToastTone }) {
  const cls = cn("h-4 w-4 shrink-0", TONE_ICON_STYLES[tone]);
  switch (tone) {
    case "success":
      return <CheckCircle2 className={cls} aria-hidden="true" />;
    case "error":
      return <AlertCircle className={cls} aria-hidden="true" />;
    case "warning":
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case "info":
      return <Info className={cls} aria-hidden="true" />;
    default:
      return (
        <span
          aria-hidden="true"
          className="h-2 w-2 shrink-0 rounded-full bg-primary"
        />
      );
  }
}

interface ToastItemProps {
  item: ToastRecord;
  index: number;
  expanded: boolean;
  paused: boolean;
  isMobile: boolean;
  offsetY: number;
  frontHeight: number;
  onMeasure: (id: string, height: number) => void;
  onDragStateChange: (dragging: boolean) => void;
}

export function ToastItem({
  item,
  index,
  expanded,
  paused,
  isMobile,
  offsetY,
  frontHeight,
  onMeasure,
  onDragStateChange,
}: ToastItemProps) {
  const nodeRef = useRef<HTMLLIElement | null>(null);
  const remainingRef = useRef<number>(item.duration);
  const startedAtRef = useRef<number>(0);
  const timerIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDraggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    axis: "x" | "y" | null;
    deltaX: number;
    deltaY: number;
  } | null>(null);

  const isVisible = index < TOAST_MAX_VISIBLE;
  const isStackedBehind = !expanded && index > 0;

  // Measure natural height whenever toast is front or expanded
  useEffect(() => {
    if (isStackedBehind) return;
    const el = nodeRef.current;
    if (!el) return;
    const report = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0) {
        onMeasure(item.id, Math.round(rect.height));
      }
    };
    report();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [item.id, item.title, item.description, isStackedBehind, onMeasure]);

  // Reset countdown whenever the toast is created or deduplicated/updated
  useEffect(() => {
    remainingRef.current = item.duration;
  }, [item.updatedAt, item.duration]);

  // Auto-dismiss timer that pauses on hover/focus, drag, or hidden tab
  useEffect(() => {
    if (item.closing || !Number.isFinite(item.duration) || item.duration <= 0) {
      return;
    }

    const clearTimer = () => {
      if (timerIdRef.current !== null) {
        clearTimeout(timerIdRef.current);
        timerIdRef.current = null;
      }
    };

    const pauseTimer = () => {
      if (timerIdRef.current !== null) {
        clearTimer();
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      }
    };

    const startTimer = () => {
      if (paused || isDragging || document.visibilityState === "hidden") {
        return;
      }
      if (remainingRef.current <= 0) {
        dismissToast(item.id);
        return;
      }
      clearTimer();
      startedAtRef.current = Date.now();
      timerIdRef.current = setTimeout(() => {
        timerIdRef.current = null;
        dismissToast(item.id);
      }, remainingRef.current);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        pauseTimer();
      } else {
        startTimer();
      }
    };

    if (paused || isDragging) {
      pauseTimer();
    } else {
      startTimer();
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      pauseTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [item.id, item.updatedAt, item.duration, item.closing, paused, isDragging]);

  function computeRestTransform(): string {
    const dir = isMobile ? 1 : -1;
    if (item.closing) {
      const baseY = expanded ? offsetY * dir : index * (isMobile ? 10 : 12) * dir;
      const exitY = isMobile ? -18 : 18;
      return `translate3d(0px, ${baseY + exitY}px, 0) scale(0.96)`;
    }
    if (!isVisible) {
      const hiddenOffset = TOAST_MAX_VISIBLE * 11 * dir;
      return `translate3d(0px, ${hiddenOffset}px, 0) scale(0.86)`;
    }
    if (expanded) {
      return `translate3d(0px, ${offsetY * dir}px, 0) scale(1)`;
    }
    const stackShift = index * (isMobile ? 10 : 12) * dir;
    const scale = 1 - index * 0.045;
    return `translate3d(0px, ${stackShift}px, 0) scale(${scale})`;
  }

  function applyDirectDrag(dx: number, dy: number) {
    const el = nodeRef.current;
    if (!el) return;
    const dir = isMobile ? 1 : -1;
    const baseY = expanded ? offsetY * dir : index * (isMobile ? 10 : 12) * dir;
    const baseScale = expanded ? 1 : 1 - index * 0.045;
    el.style.transform = `translate3d(${dx}px, ${baseY + dy}px, 0) scale(${baseScale})`;
    const primaryDist = Math.max(Math.abs(dx), Math.abs(dy));
    el.style.opacity = String(Math.max(0.25, 1 - primaryDist / 160));
  }

  function clearDirectDrag() {
    const el = nodeRef.current;
    if (!el) return;
    el.style.transform = "";
    el.style.opacity = "";
  }

  function handlePointerDown(event: React.PointerEvent<HTMLLIElement>) {
    if (!item.dismissible || item.closing || isDraggingRef.current) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a")) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: Date.now(),
      axis: null,
      deltaX: 0,
      deltaY: 0,
    };
    isDraggingRef.current = true;
    setIsDragging(true);
    onDragStateChange(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLLIElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const rawX = event.clientX - drag.startX;
    const rawY = event.clientY - drag.startY;

    if (!drag.axis && (Math.abs(rawX) > 4 || Math.abs(rawY) > 4)) {
      drag.axis = Math.abs(rawX) >= Math.abs(rawY) ? "x" : "y";
    }

    let dx = 0;
    let dy = 0;
    if (drag.axis === "x") {
      dx = !isMobile && rawX < 0 ? rawX * 0.22 : rawX;
    } else if (drag.axis === "y") {
      const natural = isMobile ? rawY < 0 : rawY > 0;
      dy = natural ? rawY : rawY * 0.22;
    }

    drag.deltaX = dx;
    drag.deltaY = dy;
    applyDirectDrag(dx, dy);
  }

  function finishDrag(event: React.PointerEvent<HTMLLIElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    isDraggingRef.current = false;
    setIsDragging(false);
    onDragStateChange(false);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore pointer capture release failures
    }

    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const dismissX = isMobile ? Math.abs(drag.deltaX) : Math.max(0, drag.deltaX);
    const dismissY = isMobile ? Math.max(0, -drag.deltaY) : Math.max(0, drag.deltaY);
    const dist = drag.axis === "x" ? dismissX : dismissY;
    const velocity = dist / elapsed;

    if (dist >= SWIPE_DISTANCE_PX || velocity > SWIPE_VELOCITY_THRESHOLD) {
      const el = nodeRef.current;
      if (el) {
        const dir = isMobile ? 1 : -1;
        const baseY = expanded ? offsetY * dir : index * (isMobile ? 10 : 12) * dir;
        const throwX =
          drag.axis === "x" ? (drag.deltaX >= 0 ? 110 : -110) : 0;
        const throwY =
          drag.axis === "y" ? (isMobile ? -72 : 72) : 0;
        el.style.transform = `translate3d(${throwX}px, ${baseY + throwY}px, 0) scale(0.96)`;
        el.style.opacity = "0";
      }
      dismissToast(item.id);
      return;
    }

    clearDirectDrag();
  }

  const restOpacity = item.closing
    ? 0
    : !isVisible
      ? 0
      : expanded
        ? 1
        : Math.max(0.76, 1 - index * 0.08);

  const toastStyle = {
    "--toast-transform": computeRestTransform(),
    "--toast-enter-transform": isMobile
      ? "translate3d(0px, -100%, 0) scale(0.96)"
      : "translate3d(0px, 100%, 0) scale(0.96)",
    "--toast-opacity": restOpacity,
    ...(isStackedBehind ? { maxHeight: `${frontHeight}px` } : {}),
    zIndex: TOAST_MAX_VISIBLE + 10 - index,
  } as CSSProperties;

  return (
    <li
      ref={nodeRef}
      role={item.tone === "error" ? "alert" : "status"}
      aria-live={item.tone === "error" ? "assertive" : "polite"}
      aria-atomic="true"
      data-toast-item=""
      data-tone={item.tone}
      data-closing={item.closing ? "true" : "false"}
      data-front={index === 0 ? "true" : "false"}
      data-dragging={isDragging ? "true" : "false"}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={toastStyle}
      className={cn(
        "app-toast group pointer-events-auto absolute inset-x-0 flex w-full items-center gap-2.5 overflow-hidden rounded-xl border border-border bg-surface/96 px-3.5 py-2.5 text-foreground shadow-[var(--shadow-popover)] backdrop-blur-md select-none dark:border-white/[0.1] dark:bg-surface/95",
        isMobile ? "top-0 origin-top" : "bottom-0 origin-bottom",
        item.closing && "app-toast-closing pointer-events-none",
        !isVisible && "pointer-events-none",
        isDragging && "app-toast-dragging cursor-grabbing",
        !isDragging && item.dismissible && "cursor-grab",
        // Invisible hit-area bridge between expanded toasts so hover never drops
        expanded &&
          "overflow-visible after:pointer-events-auto after:absolute after:inset-x-0 after:h-3 after:content-['']",
        expanded && (isMobile ? "after:-bottom-3" : "after:-top-3"),
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2.5 transition-opacity duration-200 ease-[var(--ease-out)]",
          isStackedBehind ? "opacity-0" : "opacity-100",
        )}
      >
        <ToastToneIcon tone={item.tone} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium leading-snug tracking-[-0.01em] text-foreground">
            {item.title}
          </p>
          {item.description ? (
            <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted-foreground">
              {item.description}
            </p>
          ) : null}
        </div>

        {item.action ? (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              dismissToast(item.id);
            }}
            className="inline-flex h-7 shrink-0 items-center rounded-lg border border-border bg-subtle/75 px-2.5 text-[11.5px] font-medium text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.action.label}
          </button>
        ) : null}

        {item.dismissible ? (
          <button
            type="button"
            onClick={() => dismissToast(item.id)}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[opacity,transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 hover:bg-subtle hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </li>
  );
}
