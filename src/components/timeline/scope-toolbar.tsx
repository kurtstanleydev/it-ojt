"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  SlidersHorizontal,
  Tag,
  User,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  scope: TimelineScope;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  tag: string | null;
  availableTags: string[];
  todayManila: string;
}

const VISIBLE_TAG_LIMIT = 6;

export function ScopeToolbar({
  view,
  yearMonth,
  weekDate,
  periodLabel,
  scope,
  memberId,
  members,
  tag,
  availableTags,
  todayManila,
}: ScopeToolbarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const inactiveTags = availableTags.filter((item) => item !== tag);
  const visibleInactiveTags = tagsExpanded
    ? inactiveTags
    : inactiveTags.slice(0, VISIBLE_TAG_LIMIT);
  const hiddenTagCount = Math.max(0, inactiveTags.length - VISIBLE_TAG_LIMIT);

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
    <div
      aria-busy={isPending}
      className={cn(
        "space-y-2 transition-opacity duration-150",
        isPending ? "opacity-75" : undefined,
      )}
    >
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2 lg:justify-start">
          <div
            role="group"
            aria-label="Gallery scope"
            className="inline-flex rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "pressable inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                scope === "mine"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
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
                "pressable inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                scope === "team"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </button>
          </div>

          <div
            role="group"
            aria-label="Timeline granularity"
            className="inline-flex rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50 lg:hidden"
          >
            <button
              type="button"
              aria-pressed={view === "month"}
              onClick={() => navigate({ view: "month" })}
              className={cn(
                "pressable h-11 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                view === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
            <button
              type="button"
              aria-pressed={view === "week"}
              onClick={() => navigate({ view: "week" })}
              className={cn(
                "pressable h-11 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                view === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>

          {/* Desktop/Tablet inline teammate selector */}
          {hasMemberFilter ? (
            <select
              aria-label="Filter by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="select-field hidden h-9 rounded-xl border border-border/90 px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-block"
            >
              <option value="">All teammates ({members.length})</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-1.5 lg:justify-end">
          <div
            role="group"
            aria-label="Timeline granularity"
            className="hidden rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50 lg:inline-flex"
          >
            <button
              type="button"
              aria-pressed={view === "month"}
              onClick={() => navigate({ view: "month" })}
              className={cn(
                "pressable h-8 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
            <button
              type="button"
              aria-pressed={view === "week"}
              onClick={() => navigate({ view: "week" })}
              className={cn(
                "pressable h-8 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>

          <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:justify-end">
            <div className="inline-flex h-11 min-w-0 flex-1 items-center rounded-xl border border-border/80 bg-surface shadow-[var(--shadow-card)] md:h-9 md:flex-initial md:p-1">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={view === "month" ? "Previous month" : "Previous week"}
                className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-l-xl text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:w-7 md:rounded-lg"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 text-center text-xs font-semibold text-foreground tabular-nums md:min-w-36 md:flex-initial md:px-2.5 md:text-[13px]">
                {isPending ? (
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="truncate sm:hidden">
                  {view === "week"
                    ? periodLabel.replace(/,\s*\d{4}/g, "")
                    : periodLabel}
                </span>
                <span className="hidden truncate sm:inline">{periodLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={view === "month" ? "Next month" : "Next week"}
                className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-r-xl text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:w-7 md:rounded-lg"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="shrink-0 px-2.5 sm:px-3"
            >
              Today
            </Button>

            {/* Mobile collapsible Filters button keeps primary feed above the fold */}
            {hasAnyFilterOptions ? (
              <Button
                type="button"
                variant={
                  mobileFiltersOpen || activeFilterCount > 0
                    ? "secondary"
                    : "outline"
                }
                size="icon"
                aria-label="Toggle filters"
                aria-expanded={mobileFiltersOpen}
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className={cn(
                  "relative h-11 w-11 shrink-0 rounded-xl sm:hidden",
                  activeFilterCount > 0 && "border-primary/40 text-primary",
                )}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {activeFilterCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary"
                  />
                ) : null}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile active filter chips (shown only when a filter is applied and drawer closed) */}
      {!mobileFiltersOpen && (tag || activeMemberName) ? (
        <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
          {activeMemberName ? (
            <button
              type="button"
              onClick={() => navigate({ memberId: null })}
              className="inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="inline-flex h-7 items-center gap-1 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary">
                {activeMemberName}
                <X className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          ) : null}
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="inline-flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-xs font-medium text-primary-foreground">
                {tag}
                <X className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Mobile expandable filter panel (Teammate + Tags) */}
      {mobileFiltersOpen && hasAnyFilterOptions ? (
        <div className="surface-card space-y-3 p-3.5 sm:hidden">
          {hasMemberFilter ? (
            <div className="space-y-1">
              <label
                htmlFor="mobile-member-filter"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Teammate
              </label>
              <select
                id="mobile-member-filter"
                aria-label="Filter by teammate"
                value={memberId ?? ""}
                onChange={(e) => {
                  navigate({ memberId: e.target.value || null });
                  setMobileFiltersOpen(false);
                }}
                className="select-field h-11 w-full rounded-xl border border-border/90 px-3 text-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">All teammates ({members.length})</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {availableTags.length > 0 || tag ? (
            <div className="space-y-1">
              <span className="block text-[11px] font-medium text-muted-foreground">
                Filter by tag
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tag ? (
                  <button
                    type="button"
                    onClick={() => {
                      navigate({ tag: null });
                      setMobileFiltersOpen(false);
                    }}
                    className="inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground">
                      {tag}
                      <X className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </button>
                ) : null}
                {inactiveTags.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      navigate({ tag: item });
                      setMobileFiltersOpen(false);
                    }}
                    className="inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="inline-flex h-8 items-center rounded-full bg-subtle px-3 text-xs font-medium text-muted-foreground">
                      {item}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Desktop/Tablet inline tag strip */}
      {availableTags.length > 0 || tag ? (
        <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
          <Tag
            className="mr-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="pressable inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tag}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {visibleInactiveTags.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => navigate({ tag: item })}
              className="pressable h-7 shrink-0 rounded-full bg-subtle px-3 text-xs font-medium text-muted-foreground hover:bg-accent-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item}
            </button>
          ))}
          {hiddenTagCount > 0 ? (
            <button
              type="button"
              onClick={() => setTagsExpanded((prev) => !prev)}
              className="h-7 shrink-0 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tagsExpanded ? "Show less" : `+${hiddenTagCount} more`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
