"use client";

import { ArrowUpRight, Clock, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { Button } from "@/components/ui/button";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface TodayLogNudgeProps {
  todayManila: string;
  defaultBreakMinutes: number;
}

const DISMISS_STORAGE_KEY = "it-ojt:dismissed-log-nudge-date";
const dismissListeners = new Set<() => void>();

function subscribeDismiss(listener: () => void): () => void {
  dismissListeners.add(listener);
  return () => {
    dismissListeners.delete(listener);
  };
}

function getDismissedDateSnapshot(): string | null {
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerDismissedSnapshot(): string | null {
  return null;
}

export function TodayLogNudge({
  todayManila,
  defaultBreakMinutes,
}: TodayLogNudgeProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dismissedDate = useSyncExternalStore(
    subscribeDismiss,
    getDismissedDateSnapshot,
    getServerDismissedSnapshot,
  );
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  function handleDismiss() {
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, todayManila);
    } catch {
      // ignore storage errors
    }
    dismissListeners.forEach((listener) => listener());
  }

  if (dismissedDate === todayManila) {
    return null;
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs sm:px-4">
        <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
          <Clock
            className="h-3.5 w-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="truncate">
            No shift hours logged yet for{" "}
            <strong className="font-medium text-foreground">
              {formatDayHeading(todayManila)}
            </strong>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setIsOpen(true)}
            className="h-7 px-2.5 text-xs"
          >
            Quick log
          </Button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss today's log reminder"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="quick-log-today-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            setIsOpen(false);
          }
        }}
        className="m-auto w-[min(100%-1.5rem,460px)] max-h-[88dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground shadow-[var(--shadow-popover)] backdrop:bg-black/55 dark:border-white/[0.1] dark:backdrop:bg-black/75"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2
              id="quick-log-today-title"
              className="text-sm font-semibold tracking-[-0.015em] text-foreground"
            >
              Log today&apos;s shift
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
              {formatDayHeading(todayManila)} · {todayManila}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={`/day/${todayManila}`}
              onClick={() => setIsOpen(false)}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground"
            >
              Day view
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close quick log"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {isOpen ? (
            <DailyLogForm
              logDate={todayManila}
              initialLog={null}
              defaultBreakMinutes={defaultBreakMinutes}
              defaultCollapsed={false}
              onSaved={() => setIsOpen(false)}
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
