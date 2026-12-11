"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Printer,
  User,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ZipDownloadButton } from "@/components/export/zip-download-button";
import { Button } from "@/components/ui/button";
import type { ZipPhotoDescriptor } from "@/lib/media/zip-builder";
import type { ReportMode } from "@/lib/reports/queries";
import { addCalendarDays } from "@/lib/time";
import { shiftYearMonth } from "@/lib/timeline/grouping";
import type {
  TimelineScope,
  WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface ReportExportActionsProps {
  zipPhotos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
}

function promoteReportImagesToEager() {
  const imgs = document.querySelectorAll<HTMLImageElement>(
    "img[data-report-photo]",
  );
  imgs.forEach((img) => {
    if (img.loading === "lazy") {
      img.loading = "eager";
    }
  });
}

export function ReportExportActions({
  zipPhotos,
  zipFilename,
  ojtStartDate,
}: ReportExportActionsProps) {
  const [zipError, setZipError] = useState("");

  useEffect(() => {
    window.addEventListener("beforeprint", promoteReportImagesToEager);
    return () => {
      window.removeEventListener("beforeprint", promoteReportImagesToEager);
    };
  }, []);

  function handlePrint() {
    promoteReportImagesToEager();
    window.print();
  }

  return (
    <div className="no-print w-full space-y-2 sm:w-auto">
      <div className="grid w-full grid-cols-2 items-start gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <ZipDownloadButton
          photos={zipPhotos}
          zipFilename={zipFilename}
          ojtStartDate={ojtStartDate}
          onErrorChange={setZipError}
        />
        <Button type="button" size="sm" onClick={handlePrint} className="w-full sm:w-auto">
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / PDF
        </Button>
      </div>
      {zipError ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {zipError}
        </p>
      ) : null}
    </div>
  );
}

interface ReportControlsProps {
  mode: ReportMode;
  yearMonth: string;
  weekDate: string;
  periodLabel: string;
  scope: TimelineScope;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  todayManila?: string;
}

export function ReportControls({
  mode,
  yearMonth,
  weekDate,
  periodLabel,
  scope,
  memberId,
  members,
  todayManila,
}: ReportControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function navigate(next: {
    mode?: ReportMode;
    yearMonth?: string;
    weekDate?: string;
    scope?: TimelineScope;
    memberId?: string | null;
  }) {
    const targetMode = next.mode ?? mode;
    const targetScope = next.scope ?? scope;
    const targetMember =
      targetScope === "mine"
        ? null
        : next.memberId !== undefined
          ? next.memberId
          : memberId;

    const params = new URLSearchParams();
    params.set("mode", targetMode);
    if (targetMode === "month") {
      params.set("month", next.yearMonth ?? yearMonth);
    } else {
      params.set("week", next.weekDate ?? weekDate);
    }
    params.set("scope", targetScope);
    if (targetMember) {
      params.set("member", targetMember);
    }

    startTransition(() => {
      router.push(`/reports?${params.toString()}`);
    });
  }

  function handleStep(direction: -1 | 1) {
    if (mode === "month") {
      navigate({ yearMonth: shiftYearMonth(yearMonth, direction) });
    } else {
      navigate({ weekDate: addCalendarDays(weekDate, direction * 7) });
    }
  }

  function handleJumpCurrent() {
    if (!todayManila) {
      return;
    }
    navigate({
      yearMonth: todayManila.slice(0, 7),
      weekDate: todayManila,
    });
  }

  return (
    <div
      aria-busy={isPending}
      className={cn(
        "no-print transition-opacity duration-150",
        isPending && "opacity-75",
      )}
    >
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-start">
          <div
            role="group"
            aria-label="Report scope"
            className="inline-flex rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "pressable inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                scope === "mine"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              My Docs
            </button>
            <button
              type="button"
              aria-pressed={scope === "team"}
              onClick={() => navigate({ scope: "team" })}
              className={cn(
                "pressable inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                scope === "team"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </button>
          </div>

          <div
            role="group"
            aria-label="Report period"
            className="inline-flex rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50 lg:hidden"
          >
            <button
              type="button"
              aria-pressed={mode === "week"}
              onClick={() => navigate({ mode: "week" })}
              className={cn(
                "pressable h-11 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                mode === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
            <button
              type="button"
              aria-pressed={mode === "month"}
              onClick={() => navigate({ mode: "month" })}
              className={cn(
                "pressable h-11 rounded-lg px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8 md:px-3",
                mode === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
          </div>

          {scope === "team" && members.length > 1 ? (
            <select
              aria-label="Filter report by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="select-field h-11 w-full rounded-xl border border-border/90 px-3 text-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-auto sm:text-xs"
            >
              <option value="">All teammates ({members.length})</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div
            role="group"
            aria-label="Report period"
            className="hidden rounded-xl bg-subtle p-1 dark:bg-field dark:ring-1 dark:ring-border/50 lg:inline-flex"
          >
            <button
              type="button"
              aria-pressed={mode === "week"}
              onClick={() => navigate({ mode: "week" })}
              className={cn(
                "pressable h-8 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
            <button
              type="button"
              aria-pressed={mode === "month"}
              onClick={() => navigate({ mode: "month" })}
              className={cn(
                "pressable h-8 rounded-lg px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)] dark:bg-subtle"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
          </div>

          <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:justify-end">
            <div className="inline-flex h-11 min-w-0 flex-1 items-center rounded-xl border border-border/80 bg-surface shadow-[var(--shadow-card)] md:h-9 md:flex-initial md:p-1">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={mode === "month" ? "Previous month" : "Previous week"}
                className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-l-xl text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:w-7 md:rounded-lg"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 text-center text-xs font-semibold text-foreground tabular-nums md:min-w-36 md:flex-initial md:px-2.5 md:text-[13px]">
                {isPending ? (
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="truncate sm:hidden">
                  {mode === "week"
                    ? periodLabel.replace(/,\s*\d{4}/g, "")
                    : periodLabel}
                </span>
                <span className="hidden truncate sm:inline">{periodLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={mode === "month" ? "Next month" : "Next week"}
                className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-r-xl text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:w-7 md:rounded-lg"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {todayManila ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleJumpCurrent}
                className="shrink-0 px-2.5 sm:px-3"
              >
                Today
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
