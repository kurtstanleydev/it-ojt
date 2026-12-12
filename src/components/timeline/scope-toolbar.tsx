"use client";

import {
  ChevronLeft,
  ChevronRight,
  Folder,
  Loader2,
  Plus,
  SlidersHorizontal,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  TimelineFilterPopover,
  TimelineFilterSheet,
  TimelineSearchInput,
} from "@/components/timeline/timeline-filter-panel";
import { Button } from "@/components/ui/button";
import { persistUserUiPreferences } from "@/lib/preferences/client";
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
  hasFolderMonth?: boolean;
  searchQuery?: string;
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
  hasFolderMonth = false,
  searchQuery = "",
}: ScopeToolbarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchDraftState, setSearchDraftState] = useState<{
    value: string;
    forQuery: string;
  }>({ value: searchQuery, forQuery: searchQuery });
  const draftSearch =
    searchDraftState.forQuery === searchQuery
      ? searchDraftState.value
      : searchQuery;
  const desktopFilterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!filterOpen) return;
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
      if (event.key === "Escape") setFilterOpen(false);
    }
    const isMobileViewport = !window.matchMedia("(min-width: 768px)").matches;
    const prevOverflow = document.body.style.overflow;
    if (isMobileViewport) document.body.style.overflow = "hidden";
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      if (isMobileViewport) document.body.style.overflow = prevOverflow;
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
    searchQuery?: string;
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
    const targetQuery = (
      next.searchQuery !== undefined ? next.searchQuery : searchQuery
    ).trim();

    const params = new URLSearchParams();
    params.set("view", targetView);
    if (targetView === "month") {
      params.set("month", next.yearMonth ?? yearMonth);
    } else if (targetView === "week") {
      params.set("week", next.weekDate ?? weekDate);
    } else if (next.yearMonth) {
      params.set("month", next.yearMonth);
    }
    params.set("scope", targetScope);
    if (targetMember) params.set("member", targetMember);
    if (targetTag) params.set("tag", targetTag);
    if (targetQuery) params.set("q", targetQuery);

    if (next.view && next.view !== view) {
      persistUserUiPreferences({ timelineView: next.view });
    }
    if (next.scope && next.scope !== scope) {
      persistUserUiPreferences({ timelineScope: next.scope });
    }

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = draftSearch.trim();
    if (cleaned !== searchQuery) {
      navigate({ searchQuery: cleaned });
    }
  }

  function handleClearSearch() {
    setSearchDraftState({ value: "", forQuery: searchQuery });
    if (searchQuery) {
      navigate({ searchQuery: "" });
    }
  }

  const isSearching = searchQuery.length > 0;
  const showStepper = !isSearching && (view !== "folders" || hasFolderMonth);

  function handleStep(direction: -1 | 1) {
    if (view === "week") {
      navigate({ weekDate: addCalendarDays(weekDate, direction * 7) });
    } else {
      navigate({ yearMonth: shiftYearMonth(yearMonth, direction) });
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
        "space-y-3.5 transition-opacity duration-120",
        isPending && "opacity-75",
      )}
    >
      {/* Top Heading + Primary Action */}
      <div className="flex items-center justify-between gap-3 sm:border-b sm:border-border sm:pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-[20px] font-semibold leading-tight tracking-[-0.025em] text-foreground tabular-nums">
              <span className="sm:hidden">{mobilePeriodLabel}</span>
              <span className="hidden sm:inline">{periodLabel}</span>
            </h1>
            {isPending ? (
              <Loader2
                className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : null}
          </div>
          <p className="mt-0.5 font-mono text-[11.5px] text-muted-foreground tabular-nums sm:text-xs">
            <strong className="font-medium text-foreground">
              {periodHours.toFixed(1)}h
            </strong>{" "}
            rendered · {periodPhotos} photo{periodPhotos === 1 ? "" : "s"}
          </p>
        </div>

        <Button asChild size="sm" className="h-9 shrink-0 sm:h-8">
          <Link href={`/day/${todayManila}`}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Log today
          </Link>
        </Button>
      </div>

      {/* Unified Filter & View Control Card */}
      <section
        aria-label="Timeline controls"
        className="rounded-xl border border-border bg-surface p-2.5 sm:p-3"
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
            {/* Left: Scope + View Mode Segmented Switches */}
            <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-start">
              <div
                role="group"
                aria-label="Gallery scope"
                className="inline-flex h-8 items-center rounded-lg bg-subtle/80 p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={scope === "mine"}
                  onClick={() => navigate({ scope: "mine", memberId: null })}
                  className={cn(
                    "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    scope === "mine"
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  My Docs
                </button>
                <button
                  type="button"
                  aria-pressed={scope === "team"}
                  onClick={() => navigate({ scope: "team" })}
                  className={cn(
                    "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    scope === "team"
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  All Team
                </button>
              </div>

              <div
                role="group"
                aria-label="Timeline view mode"
                className="inline-flex h-8 items-center rounded-lg bg-subtle/80 p-0.5"
              >
                {(["month", "week", "folders"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={!isSearching && view === option}
                    onClick={() => navigate({ view: option, searchQuery: "" })}
                    className={cn(
                      "inline-flex h-full items-center gap-1 rounded-md px-2.5 text-xs font-medium capitalize transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      !isSearching && view === option
                        ? "seg-active"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option === "folders" ? (
                      <Folder className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Period Stepper + Filter Trigger */}
            {showStepper || hasAnyFilterOptions ? (
              <div className="flex items-center justify-between gap-2 lg:justify-end">
                {showStepper ? (
                  <div className="inline-flex h-8 min-w-0 flex-1 items-center justify-between overflow-hidden rounded-lg border border-border bg-canvas lg:flex-initial">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      aria-label={
                        view === "week" ? "Previous week" : "Previous month"
                      }
                      className="inline-flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleJumpToday}
                      className="inline-flex h-full flex-1 items-center justify-center border-x border-border px-3 text-xs font-medium text-foreground transition-colors duration-120 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-initial [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      aria-label={view === "week" ? "Next week" : "Next month"}
                      className="inline-flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                {hasAnyFilterOptions ? (
                  <div
                    ref={desktopFilterRef}
                    className={cn("relative", !showStepper && "ml-auto")}
                  >
                    <button
                      type="button"
                      aria-expanded={filterOpen}
                      aria-haspopup="dialog"
                      aria-label={
                        activeFilterCount > 0
                          ? `Filters (${activeFilterCount} active)`
                          : "Filter timeline"
                      }
                      onClick={() => setFilterOpen((prev) => !prev)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-120 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        activeFilterCount > 0 || filterOpen
                          ? "border-primary/40 bg-accent-soft text-primary"
                          : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
                      )}
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Filter</span>
                      {activeFilterCount > 0 ? (
                        <span className="font-mono text-[11px] font-semibold tabular-nums">
                          {activeFilterCount}
                        </span>
                      ) : null}
                    </button>

                    {filterOpen ? (
                      <div className="hidden md:block">
                        <TimelineFilterPopover {...filterProps} />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Official Docs Search Input */}
          <TimelineSearchInput
            value={draftSearch}
            committedQuery={searchQuery}
            onChange={(nextVal) => {
              setSearchDraftState({ value: nextVal, forQuery: searchQuery });
              if (nextVal === "" && searchQuery) {
                navigate({ searchQuery: "" });
              }
            }}
            onSubmit={handleSearchSubmit}
            onClear={handleClearSearch}
          />
        </div>
      </section>

      {/* Active filter chips */}
      {activeMemberName || tag || isSearching ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {isSearching ? (
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {activeMemberName ? (
            <button
              type="button"
              onClick={() => navigate({ memberId: null })}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{activeMemberName}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{tag}</span>
              <X className="h-3 w-3" aria-hidden="true" />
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
