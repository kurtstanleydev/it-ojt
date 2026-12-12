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

  const weekLabel = week.ojtWeekNumber
    ? `OJT Week ${week.ojtWeekNumber}`
    : "Pre-OJT";
  const spanLabel = formatDateRangeLabel(week.clippedStart, week.clippedEnd);

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface",
        !isFirstWeek && "cv-auto",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-subtle/35 px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-foreground tabular-nums">
            {spanLabel}
          </h2>
          <span className="rounded-full border border-border bg-surface px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground tabular-nums">
            {weekLabel}
          </span>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary underline-offset-4 hover:underline"
            >
              Full week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground tabular-nums">
          <span>
            <strong className="font-semibold text-foreground">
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
        <div className="divide-y divide-border">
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
        <p className="px-4 py-5 text-xs text-muted-foreground sm:px-5">
          No entries this week
        </p>
      )}
    </section>
  );
}
