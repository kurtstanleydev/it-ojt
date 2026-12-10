"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Printer,
  User,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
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

export function ReportExportActions({
  zipPhotos,
  zipFilename,
  ojtStartDate,
}: ReportExportActionsProps) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <ZipDownloadButton
        photos={zipPhotos}
        zipFilename={zipFilename}
        ojtStartDate={ojtStartDate}
      />
      <Button
        type="button"
        size="sm"
        onClick={() => window.print()}
        className="min-h-10 rounded-xl sm:min-h-9"
      >
        <Printer className="h-4 w-4" aria-hidden="true" />
        Print / PDF
      </Button>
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
}

export function ReportControls({
  mode,
  yearMonth,
  weekDate,
  periodLabel,
  scope,
  memberId,
  members,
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

  return (
    <div
      aria-busy={isPending}
      className={cn(
        "surface-card no-print p-3 transition-opacity duration-150 sm:px-4 sm:py-3",
        isPending && "opacity-75",
      )}
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-start">
          <div
            role="group"
            aria-label="Report period"
            className="inline-flex rounded-xl bg-subtle p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "week"}
              onClick={() => navigate({ mode: "week" })}
              className={cn(
                "pressable min-h-10 rounded-lg px-3 text-xs font-medium sm:min-h-8",
                mode === "week"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Weekly
            </button>
            <button
              type="button"
              aria-pressed={mode === "month"}
              onClick={() => navigate({ mode: "month" })}
              className={cn(
                "pressable min-h-10 rounded-lg px-3 text-xs font-medium sm:min-h-8",
                mode === "month"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Monthly
            </button>
          </div>

          <div className="inline-flex items-center rounded-xl border border-border/90 bg-canvas">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label={mode === "month" ? "Previous month" : "Previous week"}
              className="pressable inline-flex h-10 w-10 items-center justify-center rounded-l-xl text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="inline-flex min-w-32 items-center justify-center gap-1.5 border-x border-border/80 px-2.5 text-center text-xs font-semibold text-foreground tabular-nums sm:min-w-36 sm:text-[13px]">
              {isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-primary"
                  aria-hidden="true"
                />
              ) : null}
              {periodLabel}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label={mode === "month" ? "Next month" : "Next week"}
              className="pressable inline-flex h-10 w-10 items-center justify-center rounded-r-xl text-muted-foreground hover:bg-subtle hover:text-foreground sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Report scope"
            className="inline-flex rounded-xl bg-subtle p-1"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "pressable inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium sm:min-h-8",
                scope === "mine"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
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
                "pressable inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium sm:min-h-8",
                scope === "team"
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Team
            </button>
          </div>

          {scope === "team" && members.length > 1 ? (
            <select
              aria-label="Filter report by teammate"
              value={memberId ?? ""}
              onChange={(e) => navigate({ memberId: e.target.value || null })}
              className="select-field h-10 rounded-xl border border-border px-3 text-xs font-medium text-foreground shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9"
            >
              <option value="">All teammates</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>
    </div>
  );
}
