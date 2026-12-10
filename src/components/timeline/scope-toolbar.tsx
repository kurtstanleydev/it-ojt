"use client";

import { ChevronLeft, ChevronRight, Users, User, X } from "lucide-react";
import { useRouter } from "next/navigation";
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

    router.push(`/?${params.toString()}`);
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

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Gallery scope"
            className="inline-flex rounded-lg border border-border bg-secondary p-1"
          >
            <button
              type="button"
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors sm:text-sm",
                scope === "mine"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              My Docs
            </button>
            <button
              type="button"
              onClick={() => navigate({ scope: "team" })}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors sm:text-sm",
                scope === "team"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </button>
          </div>

          {scope === "team" && members.length > 1 ? (
            <select
              aria-label="Filter by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div
            role="group"
            aria-label="Timeline granularity"
            className="inline-flex rounded-lg border border-border bg-secondary p-1"
          >
            <button
              type="button"
              onClick={() => navigate({ view: "month" })}
              className={cn(
                "min-h-9 rounded-md px-3 text-xs font-medium transition-colors sm:text-sm",
                view === "month"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: "week" })}
              className={cn(
                "min-h-9 rounded-md px-3 text-xs font-medium transition-colors sm:text-sm",
                view === "week"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(-1)}
              aria-label={view === "month" ? "Previous month" : "Previous week"}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="min-w-36 px-2 text-center text-sm font-semibold text-foreground tabular-nums">
              {periodLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(1)}
              aria-label={view === "month" ? "Next month" : "Next week"}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="ml-1 min-h-11"
            >
              Today
            </Button>
          </div>
        </div>
      </div>

      {availableTags.length > 0 || tag ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
          <span className="mr-1 text-xs font-medium text-muted-foreground">
            Tags:
          </span>
          {tag ? (
            <button
              type="button"
              onClick={() => navigate({ tag: null })}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            >
              {tag}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {availableTags
            .filter((item) => item !== tag)
            .map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => navigate({ tag: item })}
                className="min-h-8 rounded-md border border-border bg-secondary px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {item}
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );
}
