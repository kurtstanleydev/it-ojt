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
}

export function WeekGroup({
  week,
  scope,
  memberId,
  todayManila,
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
    <section className="space-y-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/75 pb-2.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-foreground tabular-nums">
            {spanLabel}
          </h2>
          <span className="text-xs font-medium text-primary tabular-nums">
            {weekLabel}
          </span>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="inline-flex min-h-11 items-center gap-0.5 rounded-md px-1 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline sm:min-h-0 sm:px-0"
            >
              Full week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
          <span>
            <strong className="font-semibold text-foreground">
              {week.renderedHours.toFixed(1)}
            </strong>{" "}
            hrs
          </span>
          <span>
            <strong className="font-semibold text-foreground">
              {week.photoCount}
            </strong>{" "}
            photo{week.photoCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {week.days.length > 0 ? (
        <div className="stagger-list space-y-3">
          {week.days.map((day) => (
            <DayCard
              key={day.date}
              day={day}
              scope={scope}
              memberId={memberId}
              todayManila={todayManila}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border/80 bg-subtle/40 px-4 py-3 text-xs text-muted-foreground">
          No entries this week
        </p>
      )}
    </section>
  );
}
