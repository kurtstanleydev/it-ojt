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
    title: `${date} · Daily Log · IT OJT Documentation`,
  };
}

export default async function DayDetailPage({
  params,
  searchParams,
}: DayPageProps) {
  const [{ user, profile }, { date }, query] = await Promise.all([
    requireWorkspaceMember(),
    params,
    searchParams,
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 min-h-11">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to timeline
          </Link>
        </Button>

        <div className="flex items-center gap-1.5">
          <Button asChild variant="outline" size="icon">
            <Link href={buildDayHref(prevDate, scope)} aria-label="Previous day">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="icon">
            <Link href={buildDayHref(nextDate, scope)} aria-label="Next day">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="sm" className="ml-1 min-h-11">
            <Link href="/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
              <CalendarDays
                className="h-3.5 w-3.5 text-primary"
                aria-hidden="true"
              />
              {ojtWeek ? `OJT Week ${ojtWeek}` : "Pre-OJT"}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {date}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
            {formatDayHeading(date)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-secondary p-1">
            <Link
              href={buildDayHref(date, "mine")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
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
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                scope === "team"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </Link>
          </div>

          <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 font-mono text-xs font-semibold text-foreground tabular-nums">
            <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {data.totalRenderedHours.toFixed(2)} hrs
          </span>
        </div>
      </div>

      <DailyLogForm logDate={date} initialLog={data.ownLog} />

      {data.teammateLogs.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Teammate Logs ({data.teammateLogs.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.teammateLogs.map((log) => (
              <article
                key={log.id}
                className="rounded-lg border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {log.authorName}
                  </p>
                  <span className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
                    {log.rendered_hours.toFixed(2)} hrs
                  </span>
                </div>
                {log.time_in && log.time_out ? (
                  <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                    {log.time_in.slice(0, 5)} – {log.time_out.slice(0, 5)} ·{" "}
                    {log.break_minutes}m break
                  </p>
                ) : null}
                <p className="mt-2 text-sm text-muted-foreground">
                  {log.summary || "No written summary."}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-base font-semibold text-foreground">
            Hourly Photo Timeline
          </h2>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {data.allPhotos.length} photo{data.allPhotos.length === 1 ? "" : "s"}
          </span>
        </div>

        <HourTimeline
          initialPhotos={data.allPhotos}
          currentUserId={user.id}
          scope={scope}
          date={date}
        />
      </section>
    </div>
  );
}
