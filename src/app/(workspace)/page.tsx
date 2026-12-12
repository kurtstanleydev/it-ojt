import Link from "next/link";
import { redirect } from "next/navigation";
import { HoursProgressBar } from "@/components/daily-log/hours-progress-bar";
import { DayCard } from "@/components/timeline/day-card";
import { ScopeToolbar } from "@/components/timeline/scope-toolbar";
import { WeekGroup } from "@/components/timeline/week-group";
import { Button } from "@/components/ui/button";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import {
  getOjtWeekNumber,
  getTodayInManila,
  parseValidCalendarDate,
  parseValidYearMonth,
} from "@/lib/time";
import {
  formatDateRangeLabel,
  formatMonthHeading,
} from "@/lib/timeline/grouping";
import {
  getTimelinePageData,
  sanitizeMemberIdParam,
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

export default async function WorkspaceHomePage({
  searchParams,
}: WorkspaceHomePageProps) {
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  const todayManila = getTodayInManila();
  const view: TimelineViewMode = params.view === "week" ? "week" : "month";
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth = parseValidYearMonth(params.month, todayManila.slice(0, 7));
  const weekDate = parseValidCalendarDate(params.week, todayManila);
  const memberId = scope === "team" ? sanitizeMemberIdParam(params.member) : null;
  const tag = params.tag?.trim() ? params.tag.trim() : null;

  const [{ profile, profileError }, data] = await Promise.all([
    getAuthUserAndProfile(),
    getTimelinePageData({
      currentUserId: user.id,
      view,
      yearMonth,
      weekDate,
      scope,
      memberId,
      tag,
    }),
  ]);

  if (profileError) {
    throw new Error("Unable to load your workspace profile right now. Please refresh.");
  }

  if (!profile || !data) {
    redirect("/onboarding");
  }

  const resolvedMemberId = data.activeMemberId;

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

  const activeMonthWeeks =
    data.monthModel?.weeks.filter((week) => week.days.length > 0) ?? [];
  const hasAnyMonthEntries = activeMonthWeeks.length > 0;

  const periodHours =
    view === "month"
      ? (data.monthModel?.monthRenderedHours ?? 0)
      : (data.weekModel?.weekRenderedHours ?? 0);
  const periodPhotos =
    view === "month"
      ? (data.monthModel?.monthPhotoCount ?? 0)
      : (data.weekModel?.weekPhotoCount ?? 0);

  const showTeammateProgress = Boolean(resolvedMemberId);

  return (
    <div className="space-y-5">
      <ScopeToolbar
        view={view}
        yearMonth={yearMonth}
        weekDate={weekDate}
        periodLabel={periodLabel}
        periodHours={periodHours}
        periodPhotos={periodPhotos}
        scope={scope}
        memberId={resolvedMemberId}
        members={data.members}
        tag={tag}
        availableTags={data.availableTags}
        todayManila={todayManila}
      />

      {showTeammateProgress ? (
        <HoursProgressBar
          ownerName={data.progressOwnerName}
          progress={data.progress}
          currentOjtWeek={currentOjtWeek}
          showOwner
        />
      ) : null}

      {!profile.ojt_start_date ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 text-xs text-muted-foreground">
          <span>
            Set your OJT start date in settings to label OJT weeks automatically.
          </span>
          <Link
            href="/settings"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Set start date
          </Link>
        </div>
      ) : null}

      {view === "month" && data.monthModel ? (
        hasAnyMonthEntries ? (
          <div className="space-y-8">
            {activeMonthWeeks.map((week, weekIndex) => (
              <WeekGroup
                key={`${week.clippedStart}_${week.clippedEnd}`}
                week={week}
                scope={scope}
                memberId={resolvedMemberId}
                todayManila={todayManila}
                isFirstWeek={weekIndex === 0}
              />
            ))}
          </div>
        ) : (
          <div className="border-t border-border py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              No entries for {formatMonthHeading(data.monthModel.yearMonth)}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Upload shift photos or log today&apos;s hours to start your timeline.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Button asChild size="sm">
                <Link href="/upload">Upload photos</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/day/${todayManila}`}>Log today</Link>
              </Button>
            </div>
          </div>
        )
      ) : null}

      {view === "week" && data.weekModel ? (
        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
            <div className="flex items-baseline gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground tabular-nums">
                {data.weekModel.ojtWeekNumber
                  ? `OJT Week ${data.weekModel.ojtWeekNumber}`
                  : "Pre-OJT"}
              </h2>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
              <span>
                <strong className="font-medium text-foreground">
                  {data.weekModel.weekRenderedHours.toFixed(1)}
                </strong>
                h
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {data.weekModel.weekPhotoCount} photo
                {data.weekModel.weekPhotoCount === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          <div className="divide-y divide-border border-t border-border">
            {data.weekModel.days.map((day, dayIndex) => (
              <DayCard
                key={day.date}
                day={day}
                scope={scope}
                memberId={resolvedMemberId}
                todayManila={todayManila}
                priority={dayIndex === 0}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
