import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Upload,
  User,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DailyLogForm } from "@/components/daily-log/daily-log-form";
import { HourTimeline } from "@/components/timeline/hour-timeline";
import { Button } from "@/components/ui/button";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { addCalendarDays, getOjtWeekNumber } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import {
  getDayDetailPageData,
  type TimelineScope,
} from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

interface DayPageProps {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ scope?: string; member?: string }>;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) {
    return false;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
  );
}

export async function generateMetadata({
  params,
}: DayPageProps): Promise<Metadata> {
  const { date } = await params;
  return {
    title: `${date} · Daily Log`,
  };
}

export default async function DayDetailPage({
  params,
  searchParams,
}: DayPageProps) {
  const [{ user, profile }, { date }, query, settings] = await Promise.all([
    requireWorkspaceMember(),
    params,
    searchParams,
    getPublicWorkspaceSettings(),
  ]);

  if (!isValidCalendarDate(date)) {
    notFound();
  }

  const scope: TimelineScope = query.scope === "team" ? "team" : "mine";
  const memberId = scope === "team" && query.member ? query.member : null;

  const data = await getDayDetailPageData({
    currentUserId: user.id,
    date,
    scope,
    memberId,
  });

  const prevDate = addCalendarDays(date, -1);
  const nextDate = addCalendarDays(date, 1);
  const ojtWeek = getOjtWeekNumber(profile.ojt_start_date, date);

  function buildDayHref(targetDate: string, targetScope: TimelineScope) {
    const sp = new URLSearchParams();
    if (targetScope === "team") {
      sp.set("scope", "team");
      if (memberId) {
        sp.set("member", memberId);
      }
    }
    const qs = sp.toString();
    return qs ? `/day/${targetDate}?${qs}` : `/day/${targetDate}`;
  }

  const backHref =
    scope === "team"
      ? `/?view=month&month=${date.slice(0, 7)}&scope=team${memberId ? `&member=${encodeURIComponent(memberId)}` : ""}`
      : `/?view=month&month=${date.slice(0, 7)}&scope=mine`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 min-h-11 sm:min-h-9"
        >
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Timeline
          </Link>
        </Button>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-border bg-card">
            <Link
              href={buildDayHref(prevDate, scope)}
              aria-label="Previous day"
              className="inline-flex h-11 w-10 items-center justify-center rounded-l-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={buildDayHref(nextDate, scope)}
              aria-label="Next day"
              className="inline-flex h-11 w-10 items-center justify-center rounded-r-lg border-l border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <Button asChild size="sm" className="min-h-11 sm:min-h-9">
            <Link href="/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
              <CalendarDays
                className="h-3 w-3 text-muted-foreground"
                aria-hidden="true"
              />
              {ojtWeek ? `OJT Week ${ojtWeek}` : "Pre-OJT"}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {date}
            </span>
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {formatDayHeading(date)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-secondary p-0.5">
            <Link
              href={buildDayHref(date, "mine")}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors sm:min-h-8 ${
                scope === "mine"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              My Docs
            </Link>
            <Link
              href={buildDayHref(date, "team")}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors sm:min-h-8 ${
                scope === "team"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </Link>
          </div>

          <span className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 font-mono text-xs font-semibold text-foreground tabular-nums sm:h-9">
            <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {data.totalRenderedHours.toFixed(1)} hrs
          </span>
        </div>
      </div>

      <DailyLogForm
        key={date}
        logDate={date}
        initialLog={data.ownLog}
        defaultBreakMinutes={settings.default_break_minutes}
      />

      {data.teammateLogs.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Teammate Logs ({data.teammateLogs.length})
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {data.teammateLogs.map((log) => (
              <article
                key={log.id}
                className="rounded-lg border border-border bg-card p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {log.authorName}
                  </p>
                  <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    {log.rendered_hours.toFixed(1)} hrs
                  </span>
                </div>
                {log.time_in && log.time_out ? (
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {log.time_in.slice(0, 5)} – {log.time_out.slice(0, 5)} ·{" "}
                    {log.break_minutes}m break
                  </p>
                ) : null}
                {log.summary ? (
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {log.summary}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-sm font-semibold text-foreground">Photos</h2>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {data.allPhotos.length}
          </span>
        </div>

        <HourTimeline
          key={`${date}-${scope}-${memberId ?? "all"}`}
          initialPhotos={data.allPhotos}
          currentUserId={user.id}
          scope={scope}
          date={date}
          presetTags={settings.preset_tags}
        />
      </section>
    </div>
  );
}
