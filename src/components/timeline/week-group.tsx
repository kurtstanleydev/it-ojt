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
}

export function WeekGroup({ week, scope, memberId }: WeekGroupProps) {
  const weekParams = new URLSearchParams({
    view: "week",
    week: week.isoWeekStart,
    scope,
  });
  if (scope === "team" && memberId) {
    weekParams.set("member", memberId);
  }

  const badgeLabel = week.ojtWeekNumber
    ? `OJT Week ${week.ojtWeekNumber}`
    : "Pre-OJT";
  const spanLabel = formatDateRangeLabel(week.clippedStart, week.clippedEnd);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
            {badgeLabel}
          </span>
          <h2 className="text-sm font-semibold text-foreground tabular-nums">
            {spanLabel}
          </h2>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Full Mon–Sun week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
          <span>{week.renderedHours.toFixed(2)} hrs</span>
          <span>
            {week.photoCount} photo{week.photoCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {week.days.length > 0 ? (
        <div className="space-y-3">
          {week.days.map((day) => (
            <DayCard
              key={day.date}
              day={day}
              scope={scope}
              memberId={memberId}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border bg-card/50 px-4 py-3 text-xs text-muted-foreground">
          No logs or photos recorded during {spanLabel}.
        </p>
      )}
    </section>
  );
}
