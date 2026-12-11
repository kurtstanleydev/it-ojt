import {
  ArrowLeft,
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
import { DayMemberFilter } from "@/components/timeline/day-member-filter";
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
    currentUserName: profile.full_name,
    date,
    scope,
    memberId,
  });

  const prevDate = addCalendarDays(date, -1);
  const nextDate = addCalendarDays(date, 1);
  const selectedMember =
    scope === "team" && memberId
      ? data.members.find((m) => m.id === memberId) ?? null
      : null;
  const ojtWeek = getOjtWeekNumber(
    selectedMember ? selectedMember.ojt_start_date : profile.ojt_start_date,
    date,
  );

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
    <div className="page-enter space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 min-h-11 rounded-xl text-muted-foreground hover:text-foreground sm:min-h-9"
        >
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Timeline
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border/90 bg-surface shadow-[var(--shadow-card)]">
            <Link
              href={buildDayHref(prevDate, scope)}
              aria-label="Previous day"
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-l-xl text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={buildDayHref(nextDate, scope)}
              aria-label="Next day"
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-r-xl border-l border-border/80 text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <Button asChild size="sm">
            <Link href={`/upload?date=${date}`}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-primary tabular-nums">
            {ojtWeek ? `OJT Week ${ojtWeek}` : "Pre-OJT"}
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
            {formatDayHeading(date)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-subtle p-1">
            <Link
              href={buildDayHref(date, "mine")}
              className={`pressable inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 ${
                scope === "mine"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              My Docs
            </Link>
            <Link
              href={buildDayHref(date, "team")}
              className={`pressable inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 ${
                scope === "team"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </Link>
          </div>

          {scope === "team" && data.members.length > 1 ? (
            <DayMemberFilter
              date={date}
              memberId={memberId}
              members={data.members}
            />
          ) : null}

          <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-subtle px-3.5 font-mono text-xs font-semibold text-foreground tabular-nums sm:h-9">
            <Clock3 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            {data.totalRenderedHours.toFixed(1)} hrs
          </span>
        </div>
      </div>

      {!(scope === "team" && memberId && memberId !== user.id) ? (
        <DailyLogForm
          key={date}
          logDate={date}
          initialLog={data.ownLog}
          defaultBreakMinutes={settings.default_break_minutes}
        />
      ) : null}

      {data.teammateLogs.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Teammates ({data.teammateLogs.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.teammateLogs.map((log) => (
              <article key={log.id} className="surface-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {log.authorName}
                  </p>
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
                    {log.rendered_hours.toFixed(1)} hrs
                  </span>
                </div>
                {log.time_in && log.time_out ? (
                  <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                    {log.time_in.slice(0, 5)} – {log.time_out.slice(0, 5)} ·{" "}
                    {log.break_minutes}m break
                  </p>
                ) : null}
                {log.summary ? (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                    {log.summary}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-border/75 pb-2.5">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            Photos
          </h2>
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
