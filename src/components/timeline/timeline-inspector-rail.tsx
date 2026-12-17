import Link from "next/link";
import { addCalendarDays, getIsoWeekBounds } from "@/lib/time";
import {
  formatShortCalendarDate,
  type DayBucketModel,
  type OjtProgressSummary,
} from "@/lib/timeline/grouping";
import type { TimelineScope, TimelineViewMode } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

const WEEKDAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

interface TimelineInspectorRailProps {
  yearMonth: string;
  view: TimelineViewMode;
  weekDate: string;
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
  availableTags: string[];
  searchQuery: string;
  todayManila: string;
  days: DayBucketModel[];
  periodLabel: string;
  periodHours: number;
  periodPhotos: number;
  progress: OjtProgressSummary;
  progressOwnerName: string;
  currentOjtWeek: number | null;
}

function buildCalendarCells(yearMonth: string): string[] {
  const firstDay = `${yearMonth}-01`;
  const { weekStart } = getIsoWeekBounds(firstDay);
  const cells: string[] = [];
  let cursor = weekStart;
  for (let w = 0; w < 6; w += 1) {
    const row: string[] = [];
    for (let d = 0; d < 7; d += 1) {
      row.push(addCalendarDays(cursor, d));
    }
    cells.push(...row);
    cursor = addCalendarDays(cursor, 7);
    if (w >= 4 && row[6] && row[6].slice(0, 7) !== yearMonth) {
      break;
    }
  }
  return cells;
}

export function TimelineInspectorRail({
  yearMonth,
  view,
  weekDate,
  scope,
  memberId,
  tag,
  availableTags,
  searchQuery,
  todayManila,
  days,
  periodLabel,
  periodHours,
  periodPhotos,
  progress,
  progressOwnerName,
  currentOjtWeek,
}: TimelineInspectorRailProps) {
  const dayByDate = new Map(days.map((d) => [d.date, d]));
  const activeDays = days.filter((d) => d.logs.length > 0 || d.photoCount > 0);
  const calendarCells = buildCalendarCells(yearMonth);
  const monthIdx = Number(yearMonth.slice(5, 7)) - 1;
  const shortMonth = SHORT_MONTHS[monthIdx] ?? yearMonth;

  const isIndividualProgress = scope === "mine" || Boolean(memberId);
  const pace = !progress.isComplete ? progress.pace : null;

  const contributorCount = new Set(
    activeDays.flatMap((d) => [
      ...d.logs.map((l) => l.user_id),
      ...d.photos.map((p) => p.user_id),
    ]),
  ).size;

  function buildDayHref(date: string) {
    const sp = new URLSearchParams();
    if (scope === "team") {
      sp.set("scope", "team");
      if (memberId) sp.set("member", memberId);
    }
    const qs = sp.toString();
    return qs ? `/day/${date}?${qs}` : `/day/${date}`;
  }

  function buildTagHref(nextTag: string | null) {
    const sp = new URLSearchParams();
    sp.set("view", view);
    if (view === "week") {
      sp.set("week", weekDate);
    } else {
      sp.set("month", yearMonth);
    }
    sp.set("scope", scope);
    if (scope === "team" && memberId) sp.set("member", memberId);
    if (nextTag) sp.set("tag", nextTag);
    if (searchQuery) sp.set("q", searchQuery);
    return `/?${sp.toString()}`;
  }

  return (
    <aside
      aria-label="Timeline overview"
      className="hidden space-y-3 lg:sticky lg:top-6 lg:block"
    >
      {/* 1. Interactive Monthly Activity Calendar */}
      {!searchQuery ? (
        <section className="rounded-xl border border-border bg-surface p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
              Activity · {shortMonth}
            </h2>
            <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
              {activeDays.length}d logged
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-mono tabular-nums">
            {WEEKDAY_INITIALS.map((label, i) => (
              <span
                key={`${label}-${i}`}
                className="pb-1 text-[10px] font-medium text-muted-foreground/80"
              >
                {label}
              </span>
            ))}

            {calendarCells.map((dateStr) => {
              const inMonth = dateStr.slice(0, 7) === yearMonth;
              const isToday = dateStr === todayManila;
              const bucket = dayByDate.get(dateStr);
              const hours = bucket?.renderedHours ?? 0;
              const photoCount = bucket?.photoCount ?? 0;
              const hasActivity = hours > 0 || photoCount > 0;
              const isFullDay = hours >= 7.5;
              const hasRejected =
                scope === "mine" &&
                Boolean(bucket?.photos.some((p) => p.status === "rejected"));
              const hasPending =
                scope === "mine" &&
                !hasRejected &&
                Boolean(bucket?.photos.some((p) => p.status === "pending"));

              return (
                <Link
                  key={dateStr}
                  href={buildDayHref(dateStr)}
                  title={
                    hasActivity
                      ? `${dateStr}: ${hours.toFixed(1)}h · ${photoCount} photo${photoCount === 1 ? "" : "s"}`
                      : `${dateStr}: Open day log`
                  }
                  className={cn(
                    "relative flex h-7 items-center justify-center rounded-md text-[11px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    !inMonth && "opacity-30",
                    isToday
                      ? "bg-primary font-bold text-primary-foreground"
                      : isFullDay
                        ? "bg-accent-soft-strong font-semibold text-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/20"
                        : hasActivity
                          ? "bg-subtle font-semibold text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/80"
                          : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  {Number(dateStr.slice(8, 10))}
                  {hasRejected ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 h-1 w-1 rounded-full bg-destructive"
                    />
                  ) : hasPending ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 h-1 w-1 rounded-full bg-amber-500"
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 2. Period Rollup + OJT Progress */}
      <section className="space-y-3 rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
            {isIndividualProgress && memberId
              ? progressOwnerName
              : periodLabel}
          </h2>
          {isIndividualProgress ? (
            <span className="shrink-0 font-mono text-[11px] font-semibold text-primary tabular-nums">
              {progress.percentComplete.toFixed(0)}% OJT
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              Team
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="font-mono text-base font-bold leading-tight text-foreground tabular-nums">
              {periodHours.toFixed(1)}h
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Period hours
            </p>
          </div>
          <div>
            <p className="font-mono text-base font-bold leading-tight text-foreground tabular-nums">
              {periodPhotos}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Photos logged
            </p>
          </div>
        </div>

        {isIndividualProgress ? (
          <div className="space-y-1.5 border-t border-border pt-2.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
              <span>
                <strong className="font-semibold text-foreground">
                  {progress.totalRendered.toFixed(1)}
                </strong>{" "}
                / {progress.requiredHours.toFixed(0)}h
              </span>
              <span>
                {currentOjtWeek ? `Wk ${currentOjtWeek}` : "Pre-OJT"}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress.totalRendered}
              aria-valuemin={0}
              aria-valuemax={progress.requiredHours}
              aria-label="Completed OJT hours"
              className="h-1.5 w-full overflow-hidden rounded-full bg-subtle"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300",
                  progress.isComplete ? "bg-status-success" : "bg-primary",
                )}
                style={{ width: `${Math.min(100, progress.percentComplete)}%` }}
              />
            </div>
            <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {progress.isComplete
                ? "Requirement complete"
                : pace
                  ? `~${pace.weeklyHours.toFixed(0)}h/wk · Est. ${formatShortCalendarDate(pace.estimatedCompletionDate)}`
                  : `${progress.remainingHours.toFixed(1)}h remaining`}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t border-border pt-2.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            <span>{contributorCount} active intern{contributorCount === 1 ? "" : "s"}</span>
            <span>{activeDays.length} active day{activeDays.length === 1 ? "" : "s"}</span>
          </div>
        )}
      </section>

      {/* 3. Quick Tag Facets */}
      {availableTags.length > 0 || tag ? (
        <section className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
              Quick Tags
            </h2>
            {tag ? (
              <Link
                href={buildTagHref(null)}
                className="text-[11px] font-medium text-primary underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
              >
                Clear
              </Link>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.slice(0, 12).map((item) => {
              const selected = item === tag;
              return (
                <Link
                  key={item}
                  href={buildTagHref(selected ? null : item)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-full border px-2.5 text-[11.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-primary/45 bg-accent-soft text-primary"
                      : "border-border bg-canvas text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  {item}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </aside>
  );
}
