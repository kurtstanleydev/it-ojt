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
    ? `OJT Week ${week.ojtWeekNumber}`
    : "Pre-OJT";
  const spanLabel = formatDateRangeLabel(week.clippedStart, week.clippedEnd);

  return (
    <section className="space-y-3">
      <div className="flex items-start justify-between gap-1.5 border-b border-border/75 pb-2 min-[390px]:gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-[390px]:gap-x-2">
            <h2 className="whitespace-nowrap text-sm font-semibold tracking-[-0.015em] text-foreground tabular-nums min-[390px]:text-[15px]">
              {spanLabel}
            </h2>
            <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-medium text-primary tabular-nums min-[390px]:px-2 min-[390px]:text-[11px]">
              {weekLabel}
            </span>
          </div>
          {week.isPartial ? (
            <Link
              href={`/?${weekParams.toString()}`}
              className="-mt-1 -mb-2 inline-flex min-h-11 items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline sm:my-0 sm:min-h-0"
            >
              View full week
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1 pt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums min-[390px]:gap-1.5 min-[390px]:text-xs">
          <span className="whitespace-nowrap">
            <strong className="font-semibold text-foreground">
              {week.renderedHours.toFixed(1)}
            </strong>{" "}
            hrs
          </span>
          <span aria-hidden="true" className="text-muted-foreground/60">
            ·
          </span>
          <span className="whitespace-nowrap">
            <strong className="font-semibold text-foreground">
              {week.photoCount}
            </strong>{" "}
            photo{week.photoCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {week.days.length > 0 ? (
        <div className="stagger-list space-y-3">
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
        <p className="rounded-xl border border-dashed border-border/80 bg-subtle/40 px-4 py-3 text-xs text-muted-foreground">
          No entries this week
        </p>
      )}
    </section>
  );
}
