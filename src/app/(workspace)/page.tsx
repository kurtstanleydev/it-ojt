import { ArrowRight, CalendarDays, Plus, Sparkles, Upload } from "lucide-react";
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
  getManilaGreeting,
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
  // Verify local JWT claims (<1ms) first so profile + timeline queries execute
  // in a single parallel database round-trip instead of a serial waterfall.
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

  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const greeting = getManilaGreeting();

  return (
    <div className="page-enter space-y-2.5 sm:space-y-5">
      <h1 className="sr-only">Timeline</h1>

      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground sm:text-base">
            {greeting}, {firstName}
          </p>
          <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground tabular-nums">
            <span className="hidden sm:inline">{periodLabel} · </span>
            {scope === "team" ? (
              <span className="sm:hidden">
                {resolvedMemberId ? `${data.progressOwnerName} · ` : "Team · "}
              </span>
            ) : null}
            {periodHours.toFixed(1)} hrs · {periodPhotos} photo
            {periodPhotos === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/day/${todayManila}`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log today
            </Link>
          </Button>
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link href="/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>
      </div>

      <div
        className={
          scope === "mine"
            ? "md:hidden"
            : resolvedMemberId
              ? undefined
              : "hidden md:block"
        }
      >
        <HoursProgressBar
          ownerName={data.progressOwnerName}
          progress={data.progress}
          currentOjtWeek={currentOjtWeek}
          compactMobile
        />
      </div>

      <ScopeToolbar
        view={view}
        yearMonth={yearMonth}
        weekDate={weekDate}
        periodLabel={periodLabel}
        scope={scope}
        memberId={resolvedMemberId}
        members={data.members}
        tag={tag}
        availableTags={data.availableTags}
        todayManila={todayManila}
      />

      {!profile.ojt_start_date ? (
        <div className="surface-card flex items-center justify-between gap-2.5 border-primary/20 bg-accent-soft/45 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-foreground">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="leading-snug">
              Set your <strong className="font-semibold">OJT start date</strong>{" "}
              to label OJT weeks automatically.
            </span>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="min-h-11 shrink-0 rounded-lg bg-surface text-xs sm:min-h-9"
          >
            <Link href="/settings">
              Set date
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}

      {view === "month" && data.monthModel ? (
        hasAnyMonthEntries ? (
          <div className="space-y-7 pt-1">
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
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-subtle/40 px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-primary">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-[15px] font-semibold text-foreground">
              Ready for {formatMonthHeading(data.monthModel.yearMonth)}
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Upload shift photos (auto-dated from your camera) or log today&apos;s hours to start your timeline.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                size="sm"
                className="min-h-11 rounded-xl sm:min-h-9"
              >
                <Link href="/upload">Upload photos</Link>
              </Button>
              <Link
                href={`/day/${todayManila}`}
                className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline sm:min-h-9"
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
        </div>
      ) : null}
    </div>
  );
}
