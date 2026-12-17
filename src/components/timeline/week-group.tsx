import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { DayCard } from "@/components/timeline/day-card";
import {
  formatDateRangeLabel,
  type WeekGroupModel,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface WeekGroupProps {
  week: WeekGroupModel;
  scope: TimelineScope;
  memberId: string | null;
  todayManila?: string;
  isFirstWeek?: boolean;
  compact?: boolean;
}

const WEEKLY_TARGET_HOURS = 40;

export function WeekGroup({
  week,
  scope,
  memberId,
  todayManila,
  isFirstWeek = false,
  compact = false,
}: WeekGroupProps) {
  const weekParams = new URLSearchParams({
    view: "week",
    week: week.isoWeekStart,
    scope,
  });
  if (scope === "team" && memberId) {
    weekParams.set("member", memberId);
  }

  const weekBadge = week.ojtWeekNumber
    ? `OJT WK ${String(week.ojtWeekNumber).padStart(2, "0")}`
    : "PRE-OJT";
  const spanLabel = formatDateRangeLabel(week.clippedStart, week.clippedEnd);
  const weekFillPct = Math.min(
    100,
    Math.round((week.renderedHours / WEEKLY_TARGET_HOURS) * 100),
  );

  return (
    <section className={cn("space-y-2.5 sm:space-y-0", !isFirstWeek && "cv-auto")}>
      {/* Editorial Week Ledger Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.03em] text-foreground tabular-nums">
            {weekBadge}
          </span>
          <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-foreground tabular-nums">
            {spanLabel}
          </h2>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
            >
              Full week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          {scope === "mine" || memberId ? (
            <span
              aria-hidden="true"
              className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-subtle sm:inline-block"
            >
              <span
                className={cn(
                  "block h-full rounded-full",
                  weekFillPct >= 100 ? "bg-status-success" : "bg-primary",
                )}
                style={{ width: `${weekFillPct}%` }}
              />
            </span>
          ) : null}
          <span>
            <strong className="font-semibold text-foreground">
              {week.renderedHours.toFixed(1)}h
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {week.photoCount} pic{week.photoCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Mobile: Tactile Card Stack; Desktop: Hairline Editorial Ledger */}
      {week.days.length > 0 ? (
        <div className="space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-border">
          {week.days.map((day, dayIndex) => (
            <DayCard
              key={day.date}
              day={day}
              scope={scope}
              memberId={memberId}
              todayManila={todayManila}
              priority={isFirstWeek && dayIndex === 0}
              compact={compact}
            />
          ))}
        </div>
      ) : (
        <p className="py-4 text-xs text-muted-foreground">
          No entries this week
        </p>
      )}
    </section>
  );
}
