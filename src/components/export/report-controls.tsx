"use client";

import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Loader2,
  Printer,
  User,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ZipDownloadButton } from "@/components/export/zip-download-button";
import { Button } from "@/components/ui/button";
import {
  buildDtrCsv,
  downloadCsvFile,
  type CsvDtrRow,
} from "@/lib/media/csv-export";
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
  csvRows: CsvDtrRow[];
  csvFilename: string;
  includeAuthorInCsv: boolean;
  totalHours: number;
  totalPhotos: number;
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
  csvRows,
  csvFilename,
  includeAuthorInCsv,
  totalHours,
  totalPhotos,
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

  function handleDownloadCsv() {
    const csv = buildDtrCsv({
      rows: csvRows,
      includeAuthor: includeAuthorInCsv,
      totalHours,
      totalPhotos,
    });
    downloadCsvFile(csvFilename, csv);
  }

  return (
    <div className="no-print w-full space-y-1.5 sm:w-auto">
      <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={csvRows.length === 0}
          onClick={handleDownloadCsv}
          className="h-9 w-full sm:h-8 sm:w-auto"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          DTR CSV
        </Button>
        <ZipDownloadButton
          photos={zipPhotos}
          zipFilename={zipFilename}
          ojtStartDate={ojtStartDate}
          onErrorChange={setZipError}
        />
        <Button
          type="button"
          size="sm"
          onClick={handlePrint}
          className="col-span-2 h-9 w-full sm:col-span-1 sm:h-8 sm:w-auto"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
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
  dateFrom: string;
  dateTo: string;
  isFullRange: boolean;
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
  dateFrom,
  dateTo,
  isFullRange,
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
    dateFrom?: string;
    dateTo?: string;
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
    } else if (targetMode === "week") {
      params.set("week", next.weekDate ?? weekDate);
    } else {
      const nextFrom = next.dateFrom !== undefined ? next.dateFrom : dateFrom;
      const nextTo = next.dateTo !== undefined ? next.dateTo : dateTo;
      if (nextFrom) params.set("from", nextFrom);
      if (nextTo) params.set("to", nextTo);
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
    if (!todayManila) return;
    navigate({
      yearMonth: todayManila.slice(0, 7),
      weekDate: todayManila,
    });
  }

  const mobilePeriodLabel =
    mode === "week" ? periodLabel.replace(/,\s*\d{4}/g, "") : periodLabel;

  return (
    <section
      aria-label="Report filters"
      aria-busy={isPending}
      className={cn(
        "no-print rounded-xl border border-border bg-surface p-3 transition-opacity duration-120 sm:p-3.5",
        isPending && "opacity-75",
      )}
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        {/* Scope + Period Segmented Controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-start">
          <div
            role="group"
            aria-label="Report scope"
            className="grid h-8 w-full grid-cols-2 items-center rounded-lg bg-subtle/80 p-0.5 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "mine"
                  ? "seg-active"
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
                "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "team"
                  ? "seg-active"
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
            className="grid h-8 w-full grid-cols-3 items-center rounded-lg bg-subtle/80 p-0.5 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={mode === "week"}
              onClick={() => navigate({ mode: "week" })}
              className={cn(
                "inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "week"
                  ? "seg-active"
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
                "inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "month"
                  ? "seg-active"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
            <button
              type="button"
              aria-pressed={mode === "range"}
              onClick={() => navigate({ mode: "range" })}
              className={cn(
                "inline-flex h-full items-center justify-center rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "range"
                  ? "seg-active"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Full / Range
            </button>
          </div>

          {scope === "team" && members.length > 1 ? (
            <select
              aria-label="Filter report by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="select-field h-8 w-full rounded-lg border border-border bg-input px-2.5 text-base font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:w-auto sm:text-xs"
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

        {/* Date Stepper or Custom / Full OJT Range */}
        {mode === "range" ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:flex-initial sm:items-center">
              <input
                type="date"
                aria-label="Start date"
                value={dateFrom}
                onChange={(e) => navigate({ mode: "range", dateFrom: e.target.value })}
                className="h-8 min-w-0 rounded-lg border border-border bg-field px-2 font-mono text-xs text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15"
              />
              <input
                type="date"
                aria-label="End date"
                value={dateTo}
                onChange={(e) => navigate({ mode: "range", dateTo: e.target.value })}
                className="h-8 min-w-0 rounded-lg border border-border bg-field px-2 font-mono text-xs text-foreground tabular-nums focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15"
              />
            </div>
            <Button
              type="button"
              variant={isFullRange ? "default" : "outline"}
              size="sm"
              onClick={() => navigate({ mode: "range", dateFrom: "", dateTo: "" })}
              className="h-8 shrink-0 px-3"
            >
              {isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : null}
              Full OJT
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="inline-flex h-8 min-w-0 flex-1 items-center justify-between overflow-hidden rounded-lg border border-border bg-canvas lg:flex-initial">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={mode === "month" ? "Previous month" : "Previous week"}
                className="inline-flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 border-x border-border px-2.5 text-xs font-medium text-foreground tabular-nums lg:min-w-[168px] lg:flex-initial">
                {isPending ? (
                  <Loader2
                    className="h-3 w-3 shrink-0 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate sm:hidden">{mobilePeriodLabel}</span>
                <span className="hidden truncate sm:inline">{periodLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={mode === "month" ? "Next month" : "Next week"}
                className="inline-flex h-full w-8 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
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
                className="h-8 shrink-0 px-3"
              >
                Today
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
