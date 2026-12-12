import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Upload,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { DayMemberFilter } from "@/components/timeline/day-member-filter";
import { HourTimeline } from "@/components/timeline/hour-timeline";
import { Button } from "@/components/ui/button";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { addCalendarDays, getOjtWeekNumber, isValidCalendarDate } from "@/lib/time";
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

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <header className="space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={backHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-md pr-2 text-xs font-medium text-muted-foreground transition-colors duration-120 active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {cameFromFolders ? "Folders" : "Timeline"}
          </Link>

          <div className="flex items-center gap-2">
            <div className="inline-flex h-9 items-center rounded-md border border-border bg-canvas md:h-7">
              <Link
                href={buildDayHref(prevDate, scope)}
                aria-label="Previous day"
                className="inline-flex h-full w-9 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:w-7 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={buildDayHref(nextDate, scope)}
                aria-label="Next day"
                className="inline-flex h-full w-9 items-center justify-center border-l border-border text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:w-7 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <ChevronRight className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <Button asChild size="sm">
              <Link href={`/upload?date=${date}`}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-xl">
              {formatDayHeading(date)}
            </h1>
            <p className="mt-0.5 font-mono text-[11.5px] text-muted-foreground tabular-nums sm:text-xs">
              {ojtWeek ? `OJT Week ${ojtWeek}` : "Pre-OJT"} ·{" "}
              <strong className="font-medium text-foreground">
                {data.totalRenderedHours.toFixed(1)}h
              </strong>{" "}
              · {data.allPhotos.length} photo
              {data.allPhotos.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex h-9 shrink-0 items-center rounded-lg bg-subtle/80 p-0.5 md:h-8">
              <Link
                href={buildDayHref(date, "mine")}
                className={cn(
                  "inline-flex h-full items-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  scope === "mine"
                    ? "seg-active"
                    : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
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
                    : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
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

      {/* Desktop 2-Column Inspector Split (Photos Left, Sticky Daily Log Right) */}
      <div
        className={cn(
          "grid grid-cols-1 gap-8",
          hasInspectorContent &&
            "lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start",
        )}
      >
        {/* Right Inspector Sidebar on Desktop (Top Card on Mobile) */}
        {hasInspectorContent ? (
          <aside className="order-1 space-y-4 lg:sticky lg:top-6 lg:order-2">
            {showOwnLogForm ? (
              <div className="rounded-xl border border-border bg-surface p-4">
                <DailyLogForm
                  key={date}
                  logDate={date}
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
        <section className="order-2 min-w-0 space-y-5 lg:order-1">
          <HourTimeline
            key={`${date}-${scope}-${resolvedMemberId ?? "all"}`}
            initialPhotos={data.allPhotos}
            currentUserId={user.id}
            scope={scope}
            date={date}
            presetTags={settings.preset_tags}
          />
        </section>
      </div>
    </div>
  );
}
