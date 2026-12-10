import { CalendarDays, Plus, Upload } from "lucide-react";
import Link from "next/link";
import { HoursProgressBar } from "@/components/daily-log/hours-progress-bar";
import { DayCard } from "@/components/timeline/day-card";
import { ScopeToolbar } from "@/components/timeline/scope-toolbar";
import { WeekGroup } from "@/components/timeline/week-group";
import { Button } from "@/components/ui/button";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getOjtWeekNumber, getTodayInManila } from "@/lib/time";
import {
  formatDateRangeLabel,
  formatMonthHeading,
} from "@/lib/timeline/grouping";
import {
  getTimelinePageData,
  type TimelineScope,
  type TimelineViewMode,
} from "@/lib/timeline/queries";

interface WorkspaceHomePageProps {
  searchParams: Promise<{
    view?: string;
    month?: string;
    week?: string;
    scope?: string;
    member?: string;
    tag?: string;
  }>;
}

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseValidDate(raw: string | undefined, fallback: string): string {
  if (!raw || !DATE_REGEX.test(raw)) {
    return fallback;
  }
  const [y, m, d] = raw.split("-").map(Number);
  if (!y || !m || !d) {
    return fallback;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return fallback;
  }
  return raw;
}

export default async function WorkspaceHomePage({
  searchParams,
}: WorkspaceHomePageProps) {
  const [{ profile }, params] = await Promise.all([
    requireWorkspaceMember(),
    searchParams,
  ]);

  const todayManila = getTodayInManila();
  const view: TimelineViewMode = params.view === "week" ? "week" : "month";
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth =
    params.month && YEAR_MONTH_REGEX.test(params.month)
      ? params.month
      : todayManila.slice(0, 7);
  const weekDate = parseValidDate(params.week, todayManila);
  const memberId = scope === "team" && params.member ? params.member : null;
  const tag = params.tag?.trim() ? params.tag.trim() : null;

  const data = await getTimelinePageData({
    currentProfile: profile,
    view,
    yearMonth,
    weekDate,
    scope,
    memberId,
    tag,
  });

  const currentOjtWeek = getOjtWeekNumber(
    data.progressOjtStartDate,
    todayManila,
  );

  const periodLabel =
    view === "month"
      ? formatMonthHeading(yearMonth)
      : data.weekModel
        ? formatDateRangeLabel(
            data.weekModel.weekStart,
            data.weekModel.weekEnd,
          )
        : formatMonthHeading(yearMonth);

  const hasAnyMonthEntries =
    data.monthModel?.weeks.some((week) => week.days.length > 0) ?? false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Documentation Timeline
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse daily logs, rendered hours, and timestamped shift photos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href={`/day/${todayManila}`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log today
            </Link>
          </Button>
          <Button asChild>
            <Link href="/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload photos
            </Link>
          </Button>
        </div>
      </div>

      <HoursProgressBar
        ownerName={data.progressOwnerName}
        progress={data.progress}
        currentOjtWeek={currentOjtWeek}
      />

      <ScopeToolbar
        view={view}
        yearMonth={yearMonth}
        weekDate={weekDate}
        periodLabel={periodLabel}
        scope={scope}
        memberId={memberId}
        members={data.members}
        tag={tag}
        availableTags={data.availableTags}
        todayManila={todayManila}
      />

      {view === "month" && data.monthModel ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {formatMonthHeading(data.monthModel.yearMonth)} totals
            </span>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span>
                <strong className="font-semibold text-foreground">
                  {data.monthModel.monthRenderedHours.toFixed(2)}
                </strong>{" "}
                hrs
              </span>
              <span>
                <strong className="font-semibold text-foreground">
                  {data.monthModel.monthPhotoCount}
                </strong>{" "}
                photo{data.monthModel.monthPhotoCount === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          {hasAnyMonthEntries ? (
            <div className="space-y-8">
              {data.monthModel.weeks.map((week) => (
                <WeekGroup
                  key={`${week.clippedStart}_${week.clippedEnd}`}
                  week={week}
                  scope={scope}
                  memberId={memberId}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-foreground">
                No entries for {formatMonthHeading(data.monthModel.yearMonth)}
              </h2>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Log your first shift hours or upload photos from today to start
                building your monthly documentation timeline.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline" size="sm" className="min-h-11">
                  <Link href={`/day/${todayManila}`}>Open today&apos;s log</Link>
                </Button>
                <Button asChild size="sm" className="min-h-11">
                  <Link href="/upload">Upload photos</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {view === "week" && data.weekModel ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono font-semibold text-foreground tabular-nums">
                {data.weekModel.ojtWeekNumber
                  ? `OJT Week ${data.weekModel.ojtWeekNumber}`
                  : "Pre-OJT"}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {formatDateRangeLabel(
                  data.weekModel.weekStart,
                  data.weekModel.weekEnd,
                )}
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono text-muted-foreground tabular-nums">
              <span>
                <strong className="font-semibold text-foreground">
                  {data.weekModel.weekRenderedHours.toFixed(2)}
                </strong>{" "}
                hrs
              </span>
              <span>
                <strong className="font-semibold text-foreground">
                  {data.weekModel.weekPhotoCount}
                </strong>{" "}
                photo{data.weekModel.weekPhotoCount === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {data.weekModel.days.map((day) => (
              <DayCard
                key={day.date}
                day={day}
                scope={scope}
                memberId={memberId}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
