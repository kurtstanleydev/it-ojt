"use client";

import { ArrowUpRight, Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { Button } from "@/components/ui/button";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface QuickLogTodayButtonProps {
  todayManila: string;
  defaultBreakMinutes: number;
  todayRenderedHours?: number | null;
}

export function QuickLogTodayButton({
  todayManila,
  defaultBreakMinutes,
  todayRenderedHours = null,
}: QuickLogTodayButtonProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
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

  if (todayRenderedHours !== null) {
    return (
      <Button
        asChild
        size="sm"
        variant="outline"
        data-tour="log-today"
        className="h-9 shrink-0 sm:h-8"
      >
        <Link href={`/day/${todayManila}`}>
          <Check className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            Today · {todayRenderedHours.toFixed(1)}h
          </span>
        </Link>
      </Button>
    );
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        data-tour="log-today"
        onClick={() => setIsOpen(true)}
        className="h-9 shrink-0 sm:h-8"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Log today
      </Button>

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
