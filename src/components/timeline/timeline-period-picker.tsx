"use client";

import { ChevronDown, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { addCalendarDays, getIsoWeekBounds } from "@/lib/time";
import { formatMonthHeading, shiftYearMonth } from "@/lib/timeline/grouping";
import type { TimelineViewMode } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAY_HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

interface TimelinePeriodPickerProps {
  view: TimelineViewMode;
  yearMonth: string;
  weekDate: string;
  periodLabel: string;
  todayManila: string;
  isPending?: boolean;
  onStep: (direction: -1 | 1) => void;
  onSelectMonth: (yearMonth: string) => void;
  onSelectWeek: (weekDate: string) => void;
  onJumpToday: () => void;
}

function buildCalendarMonthWeeks(displayYearMonth: string): string[][] {
  const firstDay = `${displayYearMonth}-01`;
  const { weekStart } = getIsoWeekBounds(firstDay);
  const weeks: string[][] = [];
  let cursor = weekStart;
  for (let w = 0; w < 6; w += 1) {
    const row: string[] = [];
    for (let d = 0; d < 7; d += 1) {
      row.push(addCalendarDays(cursor, d));
    }
    weeks.push(row);
    cursor = addCalendarDays(cursor, 7);
    if (w >= 4 && row[6] && row[6].slice(0, 7) !== displayYearMonth) {
      break;
    }
  }
  return weeks;
}

function formatMobilePeriodLabel(
  view: TimelineViewMode,
  yearMonth: string,
  periodLabel: string,
): string {
  if (view === "week") {
    return periodLabel.replace(/,\s*\d{4}/g, "");
  }
  const [y = "2026", m = "01"] = yearMonth.split("-");
  const shortMonth = SHORT_MONTHS[Number(m) - 1] ?? m;
  return `${shortMonth} ${y}`;
}

export function TimelinePeriodPicker({
  view,
  yearMonth,
  weekDate,
  periodLabel,
  todayManila,
  isPending = false,
  onStep,
  onSelectMonth,
  onSelectWeek,
  onJumpToday,
}: TimelinePeriodPickerProps) {
  const [open, setOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(
    () => Number(yearMonth.slice(0, 4)) || 2026,
  );
  const [calendarMonth, setCalendarMonth] = useState(() =>
    weekDate.slice(0, 7),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  const todayMonth = todayManila.slice(0, 7);
  const activeWeekBounds = getIsoWeekBounds(weekDate);
  const todayWeekBounds = getIsoWeekBounds(todayManila);
  const isOnCurrentPeriod =
    view === "week"
      ? activeWeekBounds.weekStart === todayWeekBounds.weekStart
      : yearMonth === todayMonth;

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function handleToggleOpen() {
    if (!open) {
      setPickerYear(Number(yearMonth.slice(0, 4)) || 2026);
      setCalendarMonth(weekDate.slice(0, 7));
    }
    setOpen((prev) => !prev);
  }

  const mobileLabel = formatMobilePeriodLabel(view, yearMonth, periodLabel);

  return (
    <div ref={containerRef} className="relative flex min-w-0 items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onStep(-1);
        }}
        aria-label={view === "week" ? "Previous week" : "Previous month"}
        className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-8 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <h1 className="min-w-0">
        <button
          type="button"
          onClick={handleToggleOpen}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            view === "week"
              ? `Choose week (${periodLabel})`
              : `Choose month (${periodLabel})`
          }
          className="inline-flex h-9 max-w-full items-center gap-1 rounded-lg px-1.5 text-[17px] font-semibold leading-tight tracking-[-0.025em] text-foreground tabular-nums transition-colors duration-120 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:gap-1.5 sm:px-2 sm:text-[21px] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
        >
          <span className="truncate sm:hidden">{mobileLabel}</span>
          <span className="hidden truncate sm:inline">{periodLabel}</span>
          {isPending ? (
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          )}
        </button>
      </h1>

      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onStep(1);
        }}
        aria-label={view === "week" ? "Next week" : "Next month"}
        className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-8 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>

      {!isOnCurrentPeriod ? (
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onJumpToday();
          }}
          className="hidden h-8 shrink-0 items-center rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-primary transition-colors duration-120 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
        >
          Today
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label={view === "week" ? "Select week" : "Select month"}
          className="popover-enter absolute top-full left-0 z-40 mt-2 w-[276px] max-w-[calc(100vw-2rem)] origin-top-left rounded-xl border border-border bg-surface p-3 shadow-[var(--shadow-popover)]"
        >
          {view === "week" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) => shiftYearMonth(prev, -1))
                  }
                  aria-label="Previous calendar month"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {formatMonthHeading(calendarMonth)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) => shiftYearMonth(prev, 1))
                  }
                  aria-label="Next calendar month"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[10.5px] font-medium text-muted-foreground">
                {WEEKDAY_HEADERS.map((wd) => (
                  <span key={wd} className="py-1">
                    {wd}
                  </span>
                ))}
              </div>

              <div className="space-y-0.5">
                {buildCalendarMonthWeeks(calendarMonth).map((weekRow) => {
                  const rowStart = weekRow[0]!;
                  const isSelectedWeek =
                    rowStart === activeWeekBounds.weekStart;
                  return (
                    <button
                      key={rowStart}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectWeek(rowStart);
                      }}
                      className={cn(
                        "grid w-full grid-cols-7 rounded-lg py-1 text-center font-mono text-[11.5px] tabular-nums transition-colors duration-120",
                        isSelectedWeek
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "text-foreground hover:bg-subtle",
                      )}
                    >
                      {weekRow.map((dayStr) => {
                        const inMonth = dayStr.slice(0, 7) === calendarMonth;
                        const isToday = dayStr === todayManila;
                        return (
                          <span
                            key={dayStr}
                            className={cn(
                              "flex h-6 items-center justify-center rounded",
                              !inMonth &&
                                !isSelectedWeek &&
                                "text-muted-foreground/45",
                              isToday &&
                                !isSelectedWeek &&
                                "font-bold text-primary underline underline-offset-2",
                            )}
                          >
                            {Number(dayStr.slice(8, 10))}
                          </span>
                        );
                      })}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-border pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onJumpToday();
                  }}
                  className="w-full rounded-md py-1.5 text-center text-xs font-medium text-primary transition-colors hover:bg-subtle"
                >
                  Jump to this week
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => Math.max(2020, y - 1))}
                  aria-label="Previous year"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {pickerYear}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => Math.min(2035, y + 1))}
                  aria-label="Next year"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SHORT_MONTHS.map((label, idx) => {
                  const candidate = `${pickerYear}-${String(idx + 1).padStart(2, "0")}`;
                  const isSelected = candidate === yearMonth;
                  const isCurrent = candidate === todayMonth;
                  return (
                    <button
                      key={candidate}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectMonth(candidate);
                      }}
                      className={cn(
                        "h-8 rounded-lg text-xs font-medium transition-colors duration-120",
                        isSelected
                          ? "bg-primary font-semibold text-primary-foreground"
                          : isCurrent
                            ? "border border-primary/40 bg-accent-soft text-primary"
                            : "text-foreground hover:bg-subtle",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-border pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onJumpToday();
                  }}
                  className="w-full rounded-md py-1.5 text-center text-xs font-medium text-primary transition-colors hover:bg-subtle"
                >
                  Jump to this month
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
