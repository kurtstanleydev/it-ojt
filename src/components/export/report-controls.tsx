"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Printer,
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
    <div className="no-print w-full space-y-1.5 sm:w-auto">
      <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto">
        <ZipDownloadButton
          photos={zipPhotos}
          zipFilename={zipFilename}
          ojtStartDate={ojtStartDate}
          onErrorChange={setZipError}
        />
        <Button type="button" size="sm" onClick={handlePrint} className="w-full sm:w-auto">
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

  const mobilePeriodLabel =
    mode === "week" ? periodLabel.replace(/,\s*\d{4}/g, "") : periodLabel;

  return (
    <div
      aria-busy={isPending}
      className={cn(
        "no-print flex flex-col gap-3 transition-opacity duration-120 lg:flex-row lg:items-center lg:justify-between lg:border-b lg:border-border",
        isPending && "opacity-75",
      )}
    >
      {/* Scope Underline Tabs + Single Responsive Teammate Select */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3">
        <div className="-mx-4 flex items-center justify-between gap-3 border-b border-border px-4 sm:mx-0 sm:px-0 lg:justify-start lg:border-b-0">
          <div
            role="group"
            aria-label="Report scope"
            className="flex items-center gap-5 lg:gap-4"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "relative -mb-px inline-flex h-10 items-center border-b-2 text-[13.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-9 lg:text-[13px]",
                scope === "mine"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              My Docs
            </button>
            <button
              type="button"
              aria-pressed={scope === "team"}
              onClick={() => navigate({ scope: "team" })}
              className={cn(
                "relative -mb-px inline-flex h-10 items-center border-b-2 text-[13.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-9 lg:text-[13px]",
                scope === "team"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              All Team
            </button>
          </div>
        </div>

        {scope === "team" && members.length > 1 ? (
          <select
            aria-label="Filter report by teammate"
            value={memberId ?? ""}
            onChange={(e) => navigate({ memberId: e.target.value || null })}
            className="select-field h-10 w-full rounded-md border border-border px-3 text-base font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-xs lg:mb-1.5 lg:h-7 lg:w-auto lg:px-2.5"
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

      {/* Uniform h-9 Mobile / h-7 Desktop Period Controls */}
      <div className="flex items-center gap-1.5 lg:justify-end lg:gap-2 lg:pb-1.5">
        <div
          role="group"
          aria-label="Report period"
          className="inline-flex h-9 shrink-0 items-center rounded-md border border-border bg-canvas p-0.5 lg:h-7"
        >
          <button
            type="button"
            aria-pressed={mode === "week"}
            onClick={() => navigate({ mode: "week" })}
            className={cn(
              "inline-flex h-full items-center rounded-sm px-2.5 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:px-2",
              mode === "week"
                ? "bg-subtle text-foreground"
                : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            Week
          </button>
          <button
            type="button"
            aria-pressed={mode === "month"}
            onClick={() => navigate({ mode: "month" })}
            className={cn(
              "inline-flex h-full items-center rounded-sm px-2.5 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:px-2",
              mode === "month"
                ? "bg-subtle text-foreground"
                : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            Month
          </button>
        </div>

        <div className="inline-flex h-9 min-w-0 flex-1 items-center justify-between rounded-md border border-border bg-canvas lg:h-7 lg:flex-initial">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label={mode === "month" ? "Previous month" : "Previous week"}
            className="inline-flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-7 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
          </button>
          <span className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 border-x border-border px-2 text-xs font-medium text-foreground tabular-nums lg:flex-initial lg:px-2.5">
            {isPending ? (
              <Loader2
                className="h-3 w-3 shrink-0 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : null}
            <span className="truncate sm:hidden">{mobilePeriodLabel}</span>
            <span className="hidden truncate sm:inline">{periodLabel}</span>
          </span>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label={mode === "month" ? "Next month" : "Next week"}
            className="inline-flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-7 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
          </button>
        </div>

        {todayManila ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleJumpCurrent}
            className="shrink-0 px-2.5"
          >
            Today
          </Button>
        ) : null}
      </div>
    </div>
  );
}
