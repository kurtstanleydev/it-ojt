"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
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

  return (
    <div
      aria-busy={isPending}
      className={cn(
        "surface-card space-y-3 p-3 transition-opacity duration-150 sm:px-4 sm:py-3",
        isPending ? "opacity-75" : undefined,
      )}
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-start">
          <div
            role="group"
            aria-label="Gallery scope"
            className="inline-flex rounded-xl bg-subtle p-1"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "pressable inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium sm:min-h-8 sm:px-3",
                scope === "mine"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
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
                "pressable inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium sm:min-h-8 sm:px-3",
                scope === "team"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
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
            className="inline-flex rounded-xl bg-subtle p-1 lg:hidden"
          >
            <button
              type="button"
              aria-pressed={view === "month"}
              onClick={() => navigate({ view: "month" })}
              className={cn(
                "pressable min-h-10 rounded-lg px-2.5 text-xs font-medium sm:min-h-8 sm:px-3",
                view === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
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
                "pressable min-h-10 rounded-lg px-2.5 text-xs font-medium sm:min-h-8 sm:px-3",
                view === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>

          {scope === "team" && members.length > 1 ? (
            <select
              aria-label="Filter by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="select-field h-10 w-full rounded-xl border border-border px-3 text-xs font-medium text-foreground shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-auto"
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

        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div
            role="group"
            aria-label="Timeline granularity"
            className="hidden rounded-xl bg-subtle p-1 lg:inline-flex"
          >
            <button
              type="button"
              aria-pressed={view === "month"}
              onClick={() => navigate({ view: "month" })}
              className={cn(
                "pressable min-h-8 rounded-lg px-3 text-xs font-medium",
                view === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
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
                "pressable min-h-8 rounded-lg px-3 text-xs font-medium",
                view === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>

          <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
            <div className="inline-flex flex-1 items-center rounded-xl border border-border/90 bg-canvas sm:flex-initial">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={view === "month" ? "Previous month" : "Previous week"}
                className="pressable inline-flex h-11 w-10 items-center justify-center rounded-l-xl text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex min-w-32 flex-1 items-center justify-center gap-1.5 border-x border-border/80 px-2.5 text-center text-xs font-semibold text-foreground tabular-nums sm:min-w-36 sm:flex-initial sm:text-[13px]">
                {isPending ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                {periodLabel}
              </span>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={view === "month" ? "Next month" : "Next week"}
                className="pressable inline-flex h-11 w-10 items-center justify-center rounded-r-xl text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="h-11 rounded-xl px-3.5 text-xs sm:h-9"
            >
              Today
            </Button>
          </div>
        </div>
      </div>

      {availableTags.length > 0 || tag ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2.5">
          <Tag
            className="mr-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="pressable inline-flex min-h-9 items-center gap-1 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground sm:min-h-7"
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
              className="pressable min-h-9 rounded-full bg-subtle px-3 text-xs font-medium text-muted-foreground hover:bg-accent-soft hover:text-primary sm:min-h-7"
            >
              {item}
            </button>
          ))}
          {hiddenTagCount > 0 ? (
            <button
              type="button"
              onClick={() => setTagsExpanded((prev) => !prev)}
              className="min-h-9 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:min-h-7"
            >
              {tagsExpanded ? "Show less" : `+${hiddenTagCount} more`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
