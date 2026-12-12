"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  TimelineFilterPopover,
  TimelineFilterSheet,
} from "@/components/timeline/timeline-filter-panel";
import { Button } from "@/components/ui/button";
import { addCalendarDays } from "@/lib/time";
import { shiftYearMonth } from "@/lib/timeline/grouping";
import type {
  TimelineScope,
  TimelineViewMode,
  WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface ScopeToolbarProps {
  view: TimelineViewMode;
  yearMonth: string;
  weekDate: string;
  periodLabel: string;
  periodHours: number;
  periodPhotos: number;
  scope: TimelineScope;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  tag: string | null;
  availableTags: string[];
  todayManila: string;
}

function PeriodStepper({
  view,
  onStep,
  onToday,
  compact = false,
}: {
  view: TimelineViewMode;
  onStep: (direction: -1 | 1) => void;
  onToday: () => void;
  compact?: boolean;
}) {
  const btnHeight = compact ? "h-7" : "h-full";
  const iconBtnWidth = compact ? "w-7" : "w-9";
  const iconSize = compact ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border border-border bg-canvas",
        !compact && "h-9",
      )}
    >
      <button
        type="button"
        onClick={() => onStep(-1)}
        aria-label={view === "month" ? "Previous month" : "Previous week"}
        className={cn(
          "inline-flex items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          btnHeight,
          iconBtnWidth,
        )}
      >
        <ChevronLeft className={iconSize} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onToday}
        className={cn(
          "inline-flex items-center border-x border-border text-xs font-medium transition-colors duration-120 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          btnHeight,
          compact ? "px-2 text-muted-foreground" : "px-2.5 text-foreground",
        )}
      >
        Today
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label={view === "month" ? "Next month" : "Next week"}
        className={cn(
          "inline-flex items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          btnHeight,
          iconBtnWidth,
        )}
      >
        <ChevronRight className={iconSize} aria-hidden="true" />
      </button>
    </div>
  );
}

function GranularitySwitch({
  view,
  onSelect,
  compact = false,
}: {
  view: TimelineViewMode;
  onSelect: (nextView: TimelineViewMode) => void;
  compact?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Timeline granularity"
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-canvas p-0.5",
        !compact && "h-9",
      )}
    >
      {(["month", "week"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          onClick={() => onSelect(option)}
          className={cn(
            "inline-flex items-center rounded-sm text-xs font-medium capitalize transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            compact ? "h-6 px-2" : "h-full px-2.5",
            view === option
              ? "bg-subtle text-foreground"
              : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function ScopeToolbar({
  view,
  yearMonth,
  weekDate,
  periodLabel,
  periodHours,
  periodPhotos,
  scope,
  memberId,
  members,
  tag,
  availableTags,
  todayManila,
}: ScopeToolbarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterOpen, setFilterOpen] = useState(false);
  const desktopFilterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!filterOpen) {
      return;
    }
    function handlePointerDown(event: PointerEvent) {
      if (
        window.matchMedia("(min-width: 768px)").matches &&
        desktopFilterRef.current &&
        !desktopFilterRef.current.contains(event.target as Node)
      ) {
        setFilterOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFilterOpen(false);
      }
    }
    const isMobileViewport = !window.matchMedia("(min-width: 768px)").matches;
    const prevOverflow = document.body.style.overflow;
    if (isMobileViewport) {
      document.body.style.overflow = "hidden";
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      if (isMobileViewport) {
        document.body.style.overflow = prevOverflow;
      }
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [filterOpen]);

  function navigate(next: {
    view?: TimelineViewMode;
    yearMonth?: string;
    weekDate?: string;
    scope?: TimelineScope;
    memberId?: string | null;
    tag?: string | null;
  }) {
    const targetView = next.view ?? view;
    const targetScope = next.scope ?? scope;
    const targetMember =
      targetScope === "mine"
        ? null
        : next.memberId !== undefined
          ? next.memberId
          : memberId;
    const targetTag = next.tag !== undefined ? next.tag : tag;

    const params = new URLSearchParams();
    params.set("view", targetView);
    if (targetView === "month") {
      params.set("month", next.yearMonth ?? yearMonth);
    } else {
      params.set("week", next.weekDate ?? weekDate);
    }
    params.set("scope", targetScope);
    if (targetMember) {
      params.set("member", targetMember);
    }
    if (targetTag) {
      params.set("tag", targetTag);
    }

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  }

  function handleStep(direction: -1 | 1) {
    if (view === "month") {
      navigate({ yearMonth: shiftYearMonth(yearMonth, direction) });
    } else {
      navigate({ weekDate: addCalendarDays(weekDate, direction * 7) });
    }
  }

  function handleJumpToday() {
    navigate({
      yearMonth: todayManila.slice(0, 7),
      weekDate: todayManila,
    });
  }

  const hasMemberFilter = scope === "team" && members.length > 1;
  const hasAnyFilterOptions =
    hasMemberFilter || availableTags.length > 0 || Boolean(tag);
  const activeFilterCount =
    (tag ? 1 : 0) + (scope === "team" && memberId ? 1 : 0);
  const activeMemberName =
    scope === "team" && memberId
      ? members.find((m) => m.id === memberId)?.full_name ?? null
      : null;

  const mobilePeriodLabel =
    view === "week" ? periodLabel.replace(/,\s*\d{4}/g, "") : periodLabel;

  const filterProps = {
    hasMemberFilter,
    memberId,
    members,
    tag,
    availableTags,
    activeFilterCount,
    onSelectMember: (nextMemberId: string | null) => {
      navigate({ memberId: nextMemberId });
      setFilterOpen(false);
    },
    onSelectTag: (nextTag: string | null) => {
      navigate({ tag: nextTag });
      setFilterOpen(false);
    },
    onClearAll: () => {
      navigate({ memberId: null, tag: null });
      setFilterOpen(false);
    },
  };

  return (
    <header
      aria-busy={isPending}
      className={cn(
        "space-y-3 transition-opacity duration-120",
        isPending && "opacity-75",
      )}
    >
      {/* Tier 1: Period title (+ desktop stepper/stats) & Log today CTA */}
      <div className="flex items-start justify-between gap-3 md:items-center">
        <div className="min-w-0 flex-1 md:flex md:flex-wrap md:items-center md:gap-x-3 md:gap-y-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-[20px] font-semibold leading-tight tracking-[-0.025em] text-foreground tabular-nums md:text-xl">
              <span className="sm:hidden">{mobilePeriodLabel}</span>
              <span className="hidden sm:inline">{periodLabel}</span>
            </h1>

            <div className="hidden md:inline-flex">
              <PeriodStepper
                view={view}
                onStep={handleStep}
                onToday={handleJumpToday}
                compact
              />
            </div>

            {isPending ? (
              <Loader2
                className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : null}
          </div>

          <p className="mt-0.5 font-mono text-[11.5px] text-muted-foreground tabular-nums md:mt-0 md:text-xs">
            {periodHours.toFixed(1)}h · {periodPhotos} photo
            {periodPhotos === 1 ? "" : "s"}
          </p>
        </div>

        <Button asChild size="sm" className="shrink-0">
          <Link href={`/day/${todayManila}`}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Log today
          </Link>
        </Button>
      </div>

      {/* Mobile Uniform h-9 Utility Bar */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <PeriodStepper
          view={view}
          onStep={handleStep}
          onToday={handleJumpToday}
        />

        <div className="flex items-center gap-1.5">
          <GranularitySwitch
            view={view}
            onSelect={(nextView) => navigate({ view: nextView })}
          />

          {hasAnyFilterOptions ? (
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-haspopup="dialog"
              aria-label={
                activeFilterCount > 0
                  ? `Filters (${activeFilterCount} active)`
                  : "Filter timeline"
              }
              onClick={() => setFilterOpen(true)}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-120 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeFilterCount > 0 || filterOpen
                  ? "border-foreground/30 bg-subtle text-foreground"
                  : "border-border bg-canvas text-muted-foreground",
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden min-[400px]:inline">Filter</span>
              {activeFilterCount > 0 ? (
                <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>
      </div>

      {/* Tier 2: Full-bleed Hairline Scope Tabs (+ Desktop View Switch & Filter Popover) */}
      <div className="-mx-4 flex items-center justify-between gap-2 border-b border-border px-4 sm:mx-0 sm:px-0">
        <div
          role="group"
          aria-label="Gallery scope"
          className="flex items-center gap-5 md:gap-4"
        >
          {(
            [
              { value: "mine", label: "My Docs" },
              { value: "team", label: "All Team" },
            ] as const
          ).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={scope === value}
              onClick={() =>
                navigate(
                  value === "mine"
                    ? { scope: "mine", memberId: null }
                    : { scope: "team" },
                )
              }
              className={cn(
                "relative -mb-px inline-flex h-10 items-center border-b-2 text-[13.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-[13px]",
                scope === value
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-2 pb-1.5 md:flex">
          <GranularitySwitch
            view={view}
            onSelect={(nextView) => navigate({ view: nextView })}
            compact
          />

          {hasAnyFilterOptions ? (
            <div ref={desktopFilterRef} className="relative">
              <button
                type="button"
                aria-expanded={filterOpen}
                aria-haspopup="dialog"
                onClick={() => setFilterOpen((prev) => !prev)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  activeFilterCount > 0 || filterOpen
                    ? "border-foreground/30 bg-subtle text-foreground"
                    : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filter</span>
                {activeFilterCount > 0 ? (
                  <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>

              {filterOpen ? <TimelineFilterPopover {...filterProps} /> : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Active filter chips (only shown when a filter is applied) */}
      {activeMemberName || tag ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeMemberName ? (
            <button
              type="button"
              onClick={() => navigate({ memberId: null })}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-subtle px-2.5 text-xs font-medium text-foreground transition-colors duration-120 active:bg-border/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:px-2"
            >
              <span>{activeMemberName}</span>
              <X className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            </button>
          ) : null}
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-subtle px-2.5 text-xs font-medium text-foreground transition-colors duration-120 active:bg-border/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:px-2"
            >
              <span>{tag}</span>
              <X className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Mobile Native-Feel Filter Bottom Sheet */}
      {filterOpen && hasAnyFilterOptions ? (
        <TimelineFilterSheet
          {...filterProps}
          onClose={() => setFilterOpen(false)}
        />
      ) : null}
    </header>
  );
}
