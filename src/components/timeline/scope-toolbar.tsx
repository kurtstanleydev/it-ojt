"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { QuickLogTodayButton } from "@/components/daily-log/today-log-nudge";
import { ScopeToolbarControls } from "@/components/timeline/scope-toolbar-controls";
import { TimelineFilterSheet } from "@/components/timeline/timeline-filter-panel";
import { TimelinePeriodPicker } from "@/components/timeline/timeline-period-picker";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import { addCalendarDays } from "@/lib/time";
import {
  shiftYearMonth,
  type DailyLogSummaryItem,
} from "@/lib/timeline/grouping";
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
  userId?: string;
  todayManila: string;
  defaultBreakMinutes: number;
  todayLog?: DailyLogSummaryItem | null;
  todayRenderedHours: number | null;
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
  userId,
  todayManila,
  defaultBreakMinutes,
  todayLog = null,
  todayRenderedHours,
  hasFolderMonth = false,
  searchQuery = "",
}: ScopeToolbarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterOpen, setFilterOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchDraftState, setSearchDraftState] = useState<{
    value: string;
    forQuery: string;
  }>({ value: searchQuery, forQuery: searchQuery });

  const draftSearch =
    searchDraftState.forQuery === searchQuery
      ? searchDraftState.value
      : searchQuery;

  const desktopFilterRef = useRef<HTMLDivElement | null>(null);
  const desktopSearchRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);

  const isSearching = searchQuery.length > 0;
  const showMobileSearchRow = mobileSearchOpen || isSearching;
  const showStepper = !isSearching && (view !== "folders" || hasFolderMonth);

  useEffect(() => {
    function handleSlashShortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!window.matchMedia("(min-width: 640px)").matches) return;
      event.preventDefault();
      desktopSearchRef.current?.focus();
    }
    window.addEventListener("keydown", handleSlashShortcut);
    return () => window.removeEventListener("keydown", handleSlashShortcut);
  }, []);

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
    } else if (view === "folders" && hasFolderMonth && next.view !== "folders") {
      params.set("month", yearMonth);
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
    setMobileSearchOpen(false);
    if (searchQuery) {
      navigate({ searchQuery: "" });
    }
  }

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

  return (
    <header
      aria-busy={isPending}
      className={cn(
        "space-y-2.5 transition-opacity duration-120 sm:space-y-3",
        isPending && "opacity-75",
      )}
    >
      {/* Row 1: Merged Interactive Period Masthead + Shift Capsule */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          {showStepper ? (
            <TimelinePeriodPicker
              view={view}
              yearMonth={yearMonth}
              weekDate={weekDate}
              periodLabel={periodLabel}
              todayManila={todayManila}
              isPending={isPending}
              onStep={handleStep}
              onSelectMonth={(nextMonth) => navigate({ yearMonth: nextMonth })}
              onSelectWeek={(nextWeek) => navigate({ weekDate: nextWeek })}
              onJumpToday={handleJumpToday}
            />
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[18px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[21px]">
                {periodLabel}
              </h1>
              {isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                  aria-hidden="true"
                />
              ) : null}
            </div>
          )}
          <p className="mt-0.5 pl-0.5 font-mono text-[11px] text-muted-foreground tabular-nums lg:hidden">
            <strong className="font-medium text-foreground">
              {periodHours.toFixed(1)}h
            </strong>{" "}
            · {periodPhotos} photo{periodPhotos === 1 ? "" : "s"}
          </p>
        </div>

        <QuickLogTodayButton
          userId={userId}
          todayManila={todayManila}
          defaultBreakMinutes={defaultBreakMinutes}
          todayLog={todayLog}
          todayRenderedHours={todayRenderedHours}
        />
      </div>

      {/* Row 2: Hairline Editorial Utility Bar */}
      <ScopeToolbarControls
        scope={scope}
        view={view}
        isSearching={isSearching}
        searchQuery={searchQuery}
        draftSearch={draftSearch}
        showMobileSearchRow={showMobileSearchRow}
        hasAnyFilterOptions={hasAnyFilterOptions}
        hasMemberFilter={hasMemberFilter}
        memberId={memberId}
        members={members}
        tag={tag}
        availableTags={availableTags}
        activeFilterCount={activeFilterCount}
        activeMemberName={activeMemberName}
        filterOpen={filterOpen}
        desktopFilterRef={desktopFilterRef}
        desktopSearchRef={desktopSearchRef}
        mobileSearchRef={mobileSearchRef}
        onChangeScope={(nextScope) =>
          navigate({
            scope: nextScope,
            memberId: nextScope === "mine" ? null : memberId,
          })
        }
        onChangeView={(nextView) =>
          navigate({ view: nextView, searchQuery: "" })
        }
        onDraftSearchChange={(nextVal) => {
          setSearchDraftState({ value: nextVal, forQuery: searchQuery });
          if (nextVal === "" && searchQuery) {
            navigate({ searchQuery: "" });
          }
        }}
        onSearchSubmit={handleSearchSubmit}
        onClearSearch={handleClearSearch}
        onToggleMobileSearch={() => {
          setMobileSearchOpen((prev) => {
            const next = !prev;
            if (next) {
              window.requestAnimationFrame(() =>
                mobileSearchRef.current?.focus(),
              );
            }
            return next;
          });
        }}
        onToggleFilter={() => setFilterOpen((prev) => !prev)}
        onSelectMember={(nextMemberId) => {
          navigate({ memberId: nextMemberId });
          setFilterOpen(false);
        }}
        onSelectTag={(nextTag) => {
          navigate({ tag: nextTag });
          setFilterOpen(false);
        }}
        onClearAllFilters={() => {
          navigate({ memberId: null, tag: null });
          setFilterOpen(false);
        }}
      />

      {/* Mobile Native-Feel Filter Bottom Sheet */}
      {filterOpen && hasAnyFilterOptions ? (
        <TimelineFilterSheet
          hasMemberFilter={hasMemberFilter}
          memberId={memberId}
          members={members}
          tag={tag}
          availableTags={availableTags}
          activeFilterCount={activeFilterCount}
          onSelectMember={(nextMemberId) => {
            navigate({ memberId: nextMemberId });
            setFilterOpen(false);
          }}
          onSelectTag={(nextTag) => {
            navigate({ tag: nextTag });
            setFilterOpen(false);
          }}
          onClearAll={() => {
            navigate({ memberId: null, tag: null });
            setFilterOpen(false);
          }}
          onClose={() => setFilterOpen(false)}
        />
      ) : null}
    </header>
  );
}
