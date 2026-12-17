import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Upload,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { DayLogMobileCard } from "@/components/daily-log/day-log-mobile-card";
import { DayMemberFilter } from "@/components/timeline/day-member-filter";
import { HourTimeline } from "@/components/timeline/hour-timeline";
import { Button } from "@/components/ui/button";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import {
  addCalendarDays,
  getOjtWeekNumber,
  getTodayInManila,
  isValidCalendarDate,
} from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import {
  getDayDetailPageData,
  sanitizeMemberIdParam,
  type TimelineScope,
} from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";
import { cn } from "@/lib/utils";

interface DayPageProps {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ scope?: string; member?: string; from?: string }>;
}

export async function generateMetadata({
  params,
}: DayPageProps): Promise<Metadata> {
  const { date } = await params;
  if (!isValidCalendarDate(date)) {
    return { title: "Not found · Daily Log" };
  }
  return {
    title: `${date} · Daily Log`,
  };
}

export default async function DayDetailPage({
  params,
  searchParams,
}: DayPageProps) {
  const [user, { date }, query] = await Promise.all([
    getAuthenticatedUser(),
    params,
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  if (!isValidCalendarDate(date)) {
    notFound();
  }

  const scope: TimelineScope = query.scope === "team" ? "team" : "mine";
  const memberId = scope === "team" ? sanitizeMemberIdParam(query.member) : null;

  const [{ profile, profileError }, settings, data] = await Promise.all([
    getAuthUserAndProfile(),
    getPublicWorkspaceSettings(),
    getDayDetailPageData({
      currentUserId: user.id,
      date,
      scope,
      memberId,
    }),
  ]);

  if (profileError) {
    throw new Error("Unable to load your workspace profile right now. Please refresh.");
  }

  if (!profile || !data) {
    redirect("/onboarding");
  }

  const resolvedMemberId = data.activeMemberId;
  const prevDate = addCalendarDays(date, -1);
  const nextDate = addCalendarDays(date, 1);
  const selectedMember =
    scope === "team" && resolvedMemberId
      ? data.members.find((m) => m.id === resolvedMemberId) ?? null
      : null;
  const ojtWeek = getOjtWeekNumber(
    selectedMember ? selectedMember.ojt_start_date : profile.ojt_start_date,
    date,
  );

  function buildDayHref(targetDate: string, targetScope: TimelineScope) {
    const sp = new URLSearchParams();
    if (targetScope === "team") {
      sp.set("scope", "team");
      if (resolvedMemberId) {
        sp.set("member", resolvedMemberId);
      }
    }
    const qs = sp.toString();
    return qs ? `/day/${targetDate}?${qs}` : `/day/${targetDate}`;
  }

  const cameFromFolders = query.from === "folders";
  const backView = cameFromFolders ? "folders" : "month";
  const backHref =
    scope === "team"
      ? `/?view=${backView}&month=${date.slice(0, 7)}&scope=team${resolvedMemberId ? `&member=${encodeURIComponent(resolvedMemberId)}` : ""}`
      : `/?view=${backView}&month=${date.slice(0, 7)}&scope=mine`;

  const showOwnLogForm = !(
    scope === "team" &&
    resolvedMemberId &&
    resolvedMemberId !== user.id
  );
  const hasInspectorContent = showOwnLogForm || data.teammateLogs.length > 0;

  const todayManila = getTodayInManila();
  const ownPhotoNotes = data.allPhotos
    .filter((photo) => photo.user_id === user.id && photo.caption.trim().length > 0)
    .map((photo) => photo.caption.trim());

  const fullHeading = formatDayHeading(date);
  const compactDateLabel = fullHeading.includes(", ")
    ? fullHeading.split(", ")[1] ?? fullHeading
    : fullHeading;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Unified Mobile Header (Day One / Apple Health style: 1-row nav + scope bar) */}
      <header className="space-y-2.5 sm:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={backHref}
            aria-label={cameFromFolders ? "Back to Folders" : "Back to Timeline"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>

          <div className="inline-flex h-9 min-w-0 flex-1 items-center justify-between overflow-hidden rounded-full border border-border bg-surface">
            <Link
              href={buildDayHref(prevDate, scope)}
              aria-label="Previous day"
              className="inline-flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground transition-colors active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0 px-1 text-center">
              <h1 className="truncate text-[13.5px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
                {compactDateLabel}
              </h1>
              <p className="truncate font-mono text-[10px] leading-tight text-muted-foreground tabular-nums">
                {ojtWeek ? `Week ${ojtWeek}` : "Pre-OJT"} ·{" "}
                {data.totalRenderedHours.toFixed(1)}h · {data.allPhotos.length}{" "}
                photo{data.allPhotos.length === 1 ? "" : "s"}
              </p>
            </div>
            <Link
              href={buildDayHref(nextDate, scope)}
              aria-label="Next day"
              className="inline-flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground transition-colors active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Link
            href={`/upload?date=${date}`}
            aria-label={`Upload photos for ${fullHeading}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.94] active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="h-4.5 w-4.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <div className="grid h-8 flex-1 grid-cols-2 items-center rounded-lg bg-subtle/80 p-0.5">
            <Link
              href={buildDayHref(date, "mine")}
              className={cn(
                "inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "mine" ? "seg-active" : "text-muted-foreground",
              )}
            >
              My Docs
            </Link>
            <Link
              href={buildDayHref(date, "team")}
              className={cn(
                "inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "team" ? "seg-active" : "text-muted-foreground",
              )}
            >
              All Team
            </Link>
          </div>

          {scope === "team" && data.members.length > 1 ? (
            <DayMemberFilter
              date={date}
              memberId={resolvedMemberId}
              members={data.members}
            />
          ) : null}
        </div>
      </header>

      {/* Desktop Editorial Header */}
      <header className="hidden space-y-3 border-b border-border pb-4 sm:block">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={backHref}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {cameFromFolders ? "Folders" : "Timeline"}
            </Link>

            <div className="flex min-w-0 items-center gap-1.5">
              <Link
                href={buildDayHref(prevDate, scope)}
                aria-label="Previous day"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <h1 className="truncate px-1 text-xl font-semibold leading-tight tracking-[-0.025em] text-foreground">
                {fullHeading}
              </h1>
              <Link
                href={buildDayHref(nextDate, scope)}
                aria-label="Next day"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <Button asChild size="sm">
            <Link href={`/upload?date=${date}`}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
            <span className="rounded-md bg-subtle px-2 py-0.5 text-[10.5px] font-semibold text-foreground">
              {ojtWeek
                ? `OJT WK ${String(ojtWeek).padStart(2, "0")}`
                : "PRE-OJT"}
            </span>
            <span>
              <strong className="font-semibold text-foreground">
                {data.totalRenderedHours.toFixed(1)}h
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {data.allPhotos.length} photo
              {data.allPhotos.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex h-8 shrink-0 items-center rounded-lg bg-subtle/80 p-0.5">
              <Link
                href={buildDayHref(date, "mine")}
                className={cn(
                  "inline-flex h-full items-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  scope === "mine"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                My Docs
              </Link>
              <Link
                href={buildDayHref(date, "team")}
                className={cn(
                  "inline-flex h-full items-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  scope === "team"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                All Team
              </Link>
            </div>

            {scope === "team" && data.members.length > 1 ? (
              <DayMemberFilter
                date={date}
                memberId={resolvedMemberId}
                members={data.members}
              />
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Compact Shift Strip (edits inside bottom sheet so photos stay above the fold) */}
      {hasInspectorContent ? (
        <DayLogMobileCard
          key={`mobile-${date}`}
          logDate={date}
          userId={user.id}
          todayManila={todayManila}
          photoNotes={ownPhotoNotes}
          initialLog={data.ownLog}
          defaultBreakMinutes={settings.default_break_minutes}
          teammateLogs={data.teammateLogs}
          showOwnLog={showOwnLogForm}
        />
      ) : null}

      {/* Desktop 2-Column Inspector Split (Photos Left, Sticky Daily Log Right) */}
      <div
        className={cn(
          "grid grid-cols-1 gap-6 lg:gap-8",
          hasInspectorContent &&
            "lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start",
        )}
      >
        {/* Right Inspector Sidebar on Desktop */}
        {hasInspectorContent ? (
          <aside className="hidden space-y-4 lg:sticky lg:top-6 lg:order-2 lg:block">
            {showOwnLogForm ? (
              <div className="rounded-xl border border-border bg-surface p-4">
                <DailyLogForm
                  key={date}
                  logDate={date}
                  userId={user.id}
                  todayManila={todayManila}
                  photoNotes={ownPhotoNotes}
                  initialLog={data.ownLog}
                  defaultBreakMinutes={settings.default_break_minutes}
                />
              </div>
            ) : null}

            {data.teammateLogs.length > 0 ? (
              <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Teammates
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {data.teammateLogs.length}
                  </span>
                </div>
                <div className="divide-y divide-border border-t border-border">
                  {data.teammateLogs.map((log) => (
                    <article key={log.id} className="py-3 first:pt-3 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
                          {log.authorName}
                        </p>
                        <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                          {log.rendered_hours.toFixed(1)}h
                        </span>
                      </div>
                      {log.time_in && log.time_out ? (
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                          {log.time_in.slice(0, 5)}–{log.time_out.slice(0, 5)} ·{" "}
                          {log.break_minutes}m break
                        </p>
                      ) : null}
                      {log.summary ? (
                        <p className="mt-1.5 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
                          {log.summary}
                        </p>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </aside>
        ) : null}

        {/* Left Main Pane: Hourly Photo Timeline */}
        <section className="min-w-0 space-y-5 lg:order-1">
          <HourTimeline
            key={`${date}-${scope}-${resolvedMemberId ?? "all"}`}
            initialPhotos={data.allPhotos}
            currentUserId={user.id}
            isAdmin={canReviewSubmissions(profile.role)}
            scope={scope}
            date={date}
            presetTags={settings.preset_tags}
          />
        </section>
      </div>
    </div>
  );
}
