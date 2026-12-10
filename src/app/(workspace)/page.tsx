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

  const periodHours =
    view === "month"
      ? (data.monthModel?.monthRenderedHours ?? 0)
      : (data.weekModel?.weekRenderedHours ?? 0);
  const periodPhotos =
    view === "month"
      ? (data.monthModel?.monthPhotoCount ?? 0)
      : (data.weekModel?.weekPhotoCount ?? 0);

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
            Timeline
          </h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
            {periodLabel} · {periodHours.toFixed(1)} hrs · {periodPhotos} photo
            {periodPhotos === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="min-h-11 rounded-xl sm:min-h-9"
          >
            <Link href={`/day/${todayManila}`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log today
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="min-h-11 rounded-xl sm:min-h-9"
          >
            <Link href="/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>
      </div>

      <div className={scope === "mine" ? "md:hidden" : undefined}>
        <HoursProgressBar
          ownerName={data.progressOwnerName}
          progress={data.progress}
          currentOjtWeek={currentOjtWeek}
        />
      </div>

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
        hasAnyMonthEntries ? (
          <div className="space-y-8 pt-1">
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
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-subtle/40 px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-primary">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-[15px] font-semibold text-foreground">
              Nothing logged in {formatMonthHeading(data.monthModel.yearMonth)}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Button
                asChild
                size="sm"
                className="min-h-11 rounded-xl sm:min-h-9"
              >
                <Link href="/upload">Upload photos</Link>
              </Button>
              <Link
                href={`/day/${todayManila}`}
                className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Log today instead
              </Link>
            </div>
          </div>
        )
      ) : null}

      {view === "week" && data.weekModel ? (
        <div className="space-y-4 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/75 pb-2.5">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-foreground tabular-nums">
                {formatDateRangeLabel(
                  data.weekModel.weekStart,
                  data.weekModel.weekEnd,
                )}
              </h2>
              <span className="text-xs font-medium text-primary tabular-nums">
                {data.weekModel.ojtWeekNumber
                  ? `OJT Week ${data.weekModel.ojtWeekNumber}`
                  : "Pre-OJT"}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                <strong className="font-semibold text-foreground">
                  {data.weekModel.weekRenderedHours.toFixed(1)}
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

          <div className="stagger-list space-y-3">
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
