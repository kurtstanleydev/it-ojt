"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ToastItem } from "@/components/ui/toast-item";
import {
  getServerToastsSnapshot,
  getToastsSnapshot,
  subscribeToasts,
  TOAST_MAX_VISIBLE,
  type ToastRecord,
} from "@/lib/ui/toast";
import { cn } from "@/lib/utils";

const EXPANDED_GAP_PX = 10;
const FALLBACK_HEIGHT_PX = 48;

function subscribeMobileViewport(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(max-width: 767px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getMobileViewportSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px)").matches;
}

function getServerMobileSnapshot(): boolean {
  return false;
}

function ToastStack({
  toasts,
  isMobile,
}: {
  toasts: readonly ToastRecord[];
  isMobile: boolean;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDraggingAny, setIsDraggingAny] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const sectionRef = useRef<HTMLElement | null>(null);

  const handleMeasure = useCallback((id: string, height: number) => {
    setHeights((prev) =>
      prev[id] === height ? prev : { ...prev, [id]: height },
    );
  }, []);

  const expanded = !isMobile && (isHovered || isFocused);
  const paused = isHovered || isFocused || isDraggingAny;

  const offsets = useMemo(() => {
    const map: Record<string, number> = {};
    let acc = 0;
    for (const item of toasts) {
      map[item.id] = acc;
      acc += (heights[item.id] ?? FALLBACK_HEIGHT_PX) + EXPANDED_GAP_PX;
    }
    return map;
  }, [toasts, heights]);

  const visibleSlice = toasts.slice(0, TOAST_MAX_VISIBLE);
  const frontHeight = heights[toasts[0]?.id ?? ""] ?? FALLBACK_HEIGHT_PX;
  const stackHeight = expanded
    ? visibleSlice.reduce(
        (sum, item, idx) =>
          sum +
          (heights[item.id] ?? FALLBACK_HEIGHT_PX) +
          (idx > 0 ? EXPANDED_GAP_PX : 0),
        0,
      )
    : frontHeight + Math.max(0, visibleSlice.length - 1) * (isMobile ? 10 : 12);

  return (
    <section
      ref={sectionRef}
      aria-label="Notifications"
      tabIndex={-1}
      data-toaster=""
      onMouseEnter={() => {
        if (!isMobile) setIsHovered(true);
      }}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!sectionRef.current?.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className={cn(
        "no-print pointer-events-none fixed z-[70] outline-none",
        isMobile
          ? "inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] mx-auto max-w-[360px]"
          : "right-5 bottom-5 w-[356px]",
      )}
    >
      <ol
        style={{ height: `${stackHeight}px` }}
        className="relative m-0 w-full list-none p-0"
      >
        {toasts.map((item, index) => (
          <ToastItem
            key={item.id}
            item={item}
            index={index}
            expanded={expanded}
            paused={paused}
            isMobile={isMobile}
            offsetY={offsets[item.id] ?? 0}
            frontHeight={frontHeight}
            onMeasure={handleMeasure}
            onDragStateChange={setIsDraggingAny}
          />
        ))}
      </ol>
    </section>
  );
}

export function Toaster() {
  const toasts = useSyncExternalStore(
    subscribeToasts,
    getToastsSnapshot,
    getServerToastsSnapshot,
  );
  const isMobile = useSyncExternalStore(
    subscribeMobileViewport,
    getMobileViewportSnapshot,
    getServerMobileSnapshot,
  );

  if (toasts.length === 0) {
    return null;
  }

  return <ToastStack toasts={toasts} isMobile={isMobile} />;
}
