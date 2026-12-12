import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { DayCard } from "@/components/timeline/day-card";
import {
  formatDateRangeLabel,
  type WeekGroupModel,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";

interface WeekGroupProps {
  week: WeekGroupModel;
  scope: TimelineScope;
  memberId: string | null;
  todayManila?: string;
  isFirstWeek?: boolean;
}

export function WeekGroup({
  week,
  scope,
  memberId,
  todayManila,
  isFirstWeek = false,
}: WeekGroupProps) {
  const weekParams = new URLSearchParams({
    view: "week",
    week: week.isoWeekStart,
    scope,
  });
  if (scope === "team" && memberId) {
    weekParams.set("member", memberId);
  }

  const weekLabel = week.ojtWeekNumber
    ? `Week ${week.ojtWeekNumber}`
    : "Pre-OJT";
  const spanLabel = formatDateRangeLabel(week.clippedStart, week.clippedEnd);

  return (
    <section className="space-y-1.5 sm:space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h2 className="text-[12.5px] font-semibold uppercase tracking-[0.03em] text-muted-foreground tabular-nums sm:text-[13px] sm:normal-case sm:tracking-[-0.01em] sm:text-foreground">
            {spanLabel}
          </h2>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {weekLabel}
          </span>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground underline-offset-4 transition-colors duration-120 active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
            >
              Full week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground tabular-nums sm:text-xs">
          <span>
            <strong className="font-medium text-foreground">
              {week.renderedHours.toFixed(1)}
            </strong>
            h
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {week.photoCount} photo{week.photoCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {week.days.length > 0 ? (
        <div className="divide-y divide-border border-t border-border">
          {week.days.map((day, dayIndex) => (
            <DayCard
              key={day.date}
              day={day}
              scope={scope}
              memberId={memberId}
              todayManila={todayManila}
              priority={isFirstWeek && dayIndex === 0}
            />
          ))}
        </div>
      ) : (
        <p className="border-t border-border py-4 text-xs text-muted-foreground">
          No entries this week
        </p>
      )}
    </section>
  );
}
