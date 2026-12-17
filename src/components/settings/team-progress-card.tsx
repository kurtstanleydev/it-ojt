"use client";

import { ArrowUpRight, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { downloadCsvFile } from "@/lib/media/csv-export";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { formatShortCalendarDate } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import {
  buildTeamProgressCsv,
  type TeamProgressOverview,
} from "@/lib/workspace/team-progress-csv";

interface TeamProgressCardProps {
  overview: TeamProgressOverview;
}

export function TeamProgressCard({ overview }: TeamProgressCardProps) {
  function handleExportCsv() {
    const csv = buildTeamProgressCsv(overview);
    downloadCsvFile(`ojt-team-progress_${overview.todayManila}.csv`, csv);
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Intern OJT progress
          </h2>
          <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {overview.loggedTodayCount}/{overview.members.length} today
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={overview.members.length === 0}
          onClick={handleExportCsv}
          className="h-8 px-2.5 text-xs"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-3 divide-x divide-border border-b border-border bg-subtle/20 text-center">
        <div className="px-3 py-3">
          <p className="font-mono text-[15px] font-semibold text-foreground tabular-nums">
            {overview.loggedTodayCount}/{overview.members.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Logged today
          </p>
        </div>
        <div className="px-3 py-3">
          <p className="font-mono text-[15px] font-semibold text-foreground tabular-nums">
            {overview.averagePercentComplete.toFixed(0)}%
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Avg progress
          </p>
        </div>
        <div className="px-3 py-3">
          <p className="font-mono text-[15px] font-semibold text-foreground tabular-nums">
            {overview.totalPendingPhotos}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Pending review
          </p>
        </div>
      </div>

      {/* Intern Progress Rows */}
      {overview.members.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
          No intern profiles tracked yet.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {overview.members.map((member) => (
            <li
              key={member.userId}
              className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <SettingsAvatar
                  name={member.fullName}
                  seed={member.userId}
                  avatarUrl={member.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={buildMemberProfileHref(member.userId, {
                        from: "directory",
                      })}
                      className="truncate text-[13px] font-medium text-foreground hover:underline"
                    >
                      {member.fullName}
                    </Link>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none",
                        member.loggedToday
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                          : "bg-subtle text-muted-foreground",
                      )}
                    >
                      {member.loggedToday ? "Logged today" : "No log today"}
                    </span>
                    {member.pendingPhotos > 0 ? (
                      <Link
                        href="/review"
                        className="rounded-full bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-amber-700 hover:underline dark:text-amber-300 tabular-nums"
                      >
                        {member.pendingPhotos} pending
                      </Link>
                    ) : null}
                    {member.rejectedPhotos > 0 ? (
                      <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-destructive tabular-nums">
                        {member.rejectedPhotos} needs edit
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-subtle sm:w-36">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          member.isComplete
                            ? "bg-status-success"
                            : "bg-primary",
                        )}
                        style={{
                          width: `${Math.min(100, member.percentComplete)}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      <strong className="font-semibold text-foreground">
                        {member.renderedHours.toFixed(1)}
                      </strong>
                      /{member.requiredHours.toFixed(0)}h (
                      {member.percentComplete.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
                <div className="text-left font-mono text-[11px] text-muted-foreground tabular-nums sm:text-right">
                  {member.isComplete ? (
                    <span className="font-medium text-status-success">
                      Complete
                    </span>
                  ) : member.estimatedCompletionDate ? (
                    <span>
                      Est.{" "}
                      {formatShortCalendarDate(member.estimatedCompletionDate)}
                    </span>
                  ) : (
                    <span>
                      {member.lastLogDate
                        ? `Last ${member.lastLogDate}`
                        : "No logs yet"}
                    </span>
                  )}
                </div>

                <Link
                  href={`/reports?mode=range&scope=team&member=${encodeURIComponent(member.userId)}`}
                  title={`Open ${member.fullName}'s report`}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-canvas px-2.5 text-[11.5px] font-medium text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground sm:h-7"
                >
                  Report
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
