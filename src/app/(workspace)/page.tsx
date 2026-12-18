import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Search,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HoursProgressBar } from "@/components/daily-log/hours-progress-bar";
import { DayCard } from "@/components/timeline/day-card";
import {
  DayFoldersList,
  MonthFoldersGrid,
} from "@/components/timeline/folder-explorer";
import { ScopeToolbar } from "@/components/timeline/scope-toolbar";
import { TimelineInspectorRail } from "@/components/timeline/timeline-inspector-rail";
import { WeekCadenceStrip } from "@/components/timeline/week-cadence-strip";
import { WeekGroup } from "@/components/timeline/week-group";
import { Button } from "@/components/ui/button";
import { enforceProfileModuleAccess, getAuthUserAndProfile } from "@/lib/auth/session";
import { getOwnRejectedPhotosSummary } from "@/lib/photos/review-service";
import { parseUserUiPreferences } from "@/lib/preferences/ui-preferences";
import {
  getOjtWeekNumber,
  getTodayInManila,
  parseValidCalendarDate,
  parseValidYearMonth,
} from "@/lib/time";
import { getMonthFoldersPageData } from "@/lib/timeline/folders-queries";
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
import {
  getOwnDailyLogForDate,
  getTimelineSearchPageData,
} from "@/lib/timeline/search-queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

interface WorkspaceHomePageProps {
  searchParams: Promise<{
    view?: string;
    month?: string;
    week?: string;
    scope?: string;
    member?: string;
    tag?: string;
    q?: string;
  }>;
}

function parseViewMode(
  raw: string | undefined,
  fallback: TimelineViewMode = "month",
): TimelineViewMode {
  if (raw === "month") return "month";
  if (raw === "week") return "week";
  if (raw === "folders") return "folders";
  return fallback;
}

export default async function WorkspaceHomePage({
  searchParams,
}: WorkspaceHomePageProps) {
  const [{ user, profile, profileError }, params] = await Promise.all([
    getAuthUserAndProfile(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  enforceProfileModuleAccess(profile, "timeline");

  const uiPrefs = parseUserUiPreferences(profile.ui_preferences);
  const todayManila = getTodayInManila();
  const view = parseViewMode(params.view, uiPrefs.timelineView ?? "month");
  const scope: TimelineScope =
    params.scope === "team"
      ? "team"
      : params.scope === "mine"
        ? "mine"
        : (uiPrefs.timelineScope ?? "mine");
  const parsedFolderMonth = parseValidYearMonth(params.month, "");
  const selectedFolderMonth =
    view === "folders" && parsedFolderMonth ? parsedFolderMonth : null;
  const yearMonth = parseValidYearMonth(params.month, todayManila.slice(0, 7));
  const weekDate = parseValidCalendarDate(params.week, todayManila);
  const memberId =
    scope === "team" ? sanitizeMemberIdParam(params.member) : null;
  const tag = params.tag?.trim() ? params.tag.trim() : null;
  const searchQuery = params.q?.trim().slice(0, 100) ?? "";
  const isSearching = searchQuery.length > 0;

  const isMonthFoldersIndex =
    !isSearching && view === "folders" && !selectedFolderMonth;

  const [
    timelineData,
    foldersData,
    searchData,
    rejectedSummary,
    todayLog,
    workspaceSettings,
  ] = await Promise.all([
    !isSearching && !isMonthFoldersIndex
      ? getTimelinePageData({
          currentUserId: user.id,
          view: view === "week" ? "week" : "month",
          yearMonth: selectedFolderMonth ?? yearMonth,
          weekDate,
          scope,
          memberId,
          tag,
        })
      : Promise.resolve(null),
    isMonthFoldersIndex
      ? getMonthFoldersPageData({
          currentUserId: user.id,
          scope,
          memberId,
          tag,
        })
      : Promise.resolve(null),
    isSearching
      ? getTimelineSearchPageData({
          currentUserId: user.id,
          query: searchQuery,
          scope,
          memberId,
          tag,
        })
      : Promise.resolve(null),
    getOwnRejectedPhotosSummary(user.id),
    getOwnDailyLogForDate(user.id, todayManila),
    getPublicWorkspaceSettings(),
  ]);

  const activeData = isSearching
    ? searchData
    : isMonthFoldersIndex
      ? foldersData
      : timelineData;
  if (!activeData) {
    redirect("/onboarding");
  }

  const resolvedMemberId = activeData.activeMemberId;
  const currentOjtWeek = getOjtWeekNumber(
    activeData.progressOjtStartDate,
    todayManila,
  );

  const periodLabel = isSearching
    ? `Results for "${searchQuery}"`
    : isMonthFoldersIndex
      ? "Folders"
      : view === "month" || selectedFolderMonth
        ? formatMonthHeading(selectedFolderMonth ?? yearMonth)
        : timelineData?.weekModel
          ? formatDateRangeLabel(
              timelineData.weekModel.weekStart,
              timelineData.weekModel.weekEnd,
            )
          : formatMonthHeading(yearMonth);

  const activeMonthWeeks =
    timelineData?.monthModel?.weeks.filter((week) => week.days.length > 0) ??
    [];
  const hasAnyMonthEntries = activeMonthWeeks.length > 0;
  const folderMonthDays = activeMonthWeeks.flatMap((week) => week.days);

  const periodHours = isSearching
    ? (searchData?.totalHours ?? 0)
    : isMonthFoldersIndex
      ? (foldersData?.totalHours ?? 0)
      : view === "week"
        ? (timelineData?.weekModel?.weekRenderedHours ?? 0)
        : (timelineData?.monthModel?.monthRenderedHours ?? 0);

  const periodPhotos = isSearching
    ? (searchData?.totalPhotos ?? 0)
    : isMonthFoldersIndex
      ? (foldersData?.totalPhotos ?? 0)
      : view === "week"
        ? (timelineData?.weekModel?.weekPhotoCount ?? 0)
        : (timelineData?.monthModel?.monthPhotoCount ?? 0);

  const showTeammateProgress = Boolean(resolvedMemberId);
  const showInspectorRail = !isMonthFoldersIndex;
  const railDays = isSearching
    ? (searchData?.days ?? [])
    : view === "week"
      ? (timelineData?.weekModel?.days ?? [])
      : folderMonthDays;
  const railYearMonth =
    view === "week"
      ? weekDate.slice(0, 7)
      : (selectedFolderMonth ?? yearMonth);

  const clearSearchPeriodParam =
    view === "week"
      ? `&week=${weekDate}`
      : view === "folders" && !selectedFolderMonth
        ? ""
        : `&month=${selectedFolderMonth ?? yearMonth}`;
  const clearSearchHref = `/?view=${view}${clearSearchPeriodParam}&scope=${scope}${resolvedMemberId ? `&member=${encodeURIComponent(resolvedMemberId)}` : ""}${tag ? `&tag=${encodeURIComponent(tag)}` : ""}`;

  const mainStream = (
    <div className="min-w-0 space-y-5">
      {isSearching && searchData ? (
        searchData.days.length > 0 ? (
          <section className="space-y-2.5 sm:space-y-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">
                  Matching documentation
                </h2>
                <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground tabular-nums">
                  {searchData.days.length} day
                  {searchData.days.length === 1 ? "" : "s"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {searchData.totalLogs} log
                {searchData.totalLogs === 1 ? "" : "s"} ·{" "}
                {searchData.totalPhotos} pic
                {searchData.totalPhotos === 1 ? "" : "s"}
                {searchData.truncated ? " (latest 200)" : ""}
              </span>
            </div>
            <div className="space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-border">
              {searchData.days.map((day, idx) => (
                <DayCard
                  key={day.date}
                  day={day}
                  scope={scope}
                  memberId={resolvedMemberId}
                  todayManila={todayManila}
                  priority={idx === 0}
                />
              ))}
            </div>
          </section>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
            >
              <Search className="h-4.5 w-4.5" />
            </span>
            <p className="mt-3 text-sm font-medium text-foreground">
              No matches for &ldquo;{searchQuery}&rdquo;
            </p>
            <div className="mt-4">
              <Button asChild variant="outline" size="sm">
                <Link href={clearSearchHref}>Clear search</Link>
              </Button>
            </div>
          </div>
        )
      ) : null}

      {!isSearching && view === "folders" && isMonthFoldersIndex && foldersData ? (
        <MonthFoldersGrid
          folders={foldersData.folders}
          scope={scope}
          memberId={resolvedMemberId}
          tag={tag}
          todayManila={todayManila}
        />
      ) : null}

      {!isSearching && view === "folders" && selectedFolderMonth ? (
        <DayFoldersList
          yearMonth={selectedFolderMonth}
          days={folderMonthDays}
          scope={scope}
          memberId={resolvedMemberId}
          tag={tag}
          todayManila={todayManila}
        />
      ) : null}

      {!isSearching && view === "month" && timelineData?.monthModel ? (
        hasAnyMonthEntries ? (
          <div className="space-y-6">
            {activeMonthWeeks.map((week, weekIndex) => (
              <WeekGroup
                key={`${week.clippedStart}_${week.clippedEnd}`}
                week={week}
                scope={scope}
                memberId={resolvedMemberId}
                todayManila={todayManila}
                isFirstWeek={weekIndex === 0}
                compact
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
            >
              <CalendarDays className="h-4.5 w-4.5" />
            </span>
            <p className="mt-3 text-sm font-medium text-foreground">
              No entries for{" "}
              {formatMonthHeading(timelineData.monthModel.yearMonth)}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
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

      {!isSearching && view === "week" && timelineData?.weekModel ? (
        <div className="space-y-4">
          <WeekCadenceStrip
            days={timelineData.weekModel.days}
            scope={scope}
            todayManila={todayManila}
          />

          <section className="space-y-2.5 sm:space-y-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.03em] text-foreground tabular-nums">
                  {timelineData.weekModel.ojtWeekNumber
                    ? `OJT WK ${String(timelineData.weekModel.ojtWeekNumber).padStart(2, "0")}`
                    : "PRE-OJT"}
                </span>
                <h2 className="text-[13px] font-semibold tracking-[-0.015em] text-foreground tabular-nums">
                  {formatDateRangeLabel(
                    timelineData.weekModel.weekStart,
                    timelineData.weekModel.weekEnd,
                  )}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                <strong className="font-semibold text-foreground">
                  {timelineData.weekModel.weekRenderedHours.toFixed(1)}h
                </strong>
                <span aria-hidden="true">·</span>
                <span>
                  {timelineData.weekModel.weekPhotoCount} pic
                  {timelineData.weekModel.weekPhotoCount === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-border">
              {timelineData.weekModel.days.map((day, dayIndex) => (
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
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="w-full space-y-4">
      <ScopeToolbar
        userId={user.id}
        view={view}
        yearMonth={selectedFolderMonth ?? yearMonth}
        weekDate={weekDate}
        periodLabel={periodLabel}
        periodHours={periodHours}
        periodPhotos={periodPhotos}
        scope={scope}
        memberId={resolvedMemberId}
        members={activeData.members}
        tag={tag}
        availableTags={activeData.availableTags}
        todayManila={todayManila}
        defaultBreakMinutes={workspaceSettings.default_break_minutes}
        todayLog={todayLog}
        todayRenderedHours={todayLog ? Number(todayLog.rendered_hours) : null}
        hasFolderMonth={Boolean(selectedFolderMonth)}
        searchQuery={searchQuery}
      />

      {rejectedSummary.count > 0 && rejectedSummary.latestDate ? (
        <Link
          href={`/day/${rejectedSummary.latestDate}?scope=mine`}
          className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/6 px-3.5 py-2.5 text-xs transition-opacity duration-120 active:opacity-80 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-90"
        >
          <span className="inline-flex min-w-0 items-center gap-2 font-medium text-foreground">
            <AlertCircle
              className="h-3.5 w-3.5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <span className="truncate">
              <strong className="font-mono font-semibold text-destructive tabular-nums">
                {rejectedSummary.count}
              </strong>{" "}
              photo{rejectedSummary.count === 1 ? "" : "s"} need
              {rejectedSummary.count === 1 ? "s" : ""} edits
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-destructive">
            Fix
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      ) : null}

      {showTeammateProgress ? (
        <div className={showInspectorRail ? "lg:hidden" : undefined}>
          <HoursProgressBar
            ownerName={activeData.progressOwnerName}
            progress={activeData.progress}
            currentOjtWeek={currentOjtWeek}
            showOwner
          />
        </div>
      ) : null}

      {!profile.ojt_start_date ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-subtle/45 px-4 py-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <CalendarDays
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            Set your OJT start date in settings to label OJT weeks
            automatically.
          </span>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            Set start date
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {showInspectorRail ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_288px] lg:items-start lg:gap-7">
          {mainStream}
          <TimelineInspectorRail
            yearMonth={railYearMonth}
            view={view}
            weekDate={weekDate}
            scope={scope}
            memberId={resolvedMemberId}
            tag={tag}
            availableTags={activeData.availableTags}
            searchQuery={searchQuery}
            todayManila={todayManila}
            days={railDays}
            periodLabel={periodLabel}
            periodHours={periodHours}
            periodPhotos={periodPhotos}
            progress={activeData.progress}
            progressOwnerName={activeData.progressOwnerName}
            currentOjtWeek={currentOjtWeek}
          />
        </div>
      ) : (
        mainStream
      )}
    </div>
  );
}
