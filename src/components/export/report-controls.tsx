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

interface ReportControlsProps {
  mode: ReportMode;
  yearMonth: string;
  weekDate: string;
  periodLabel: string;
  scope: TimelineScope;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  zipPhotos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
}

export function ReportControls({
  mode,
  yearMonth,
  weekDate,
  periodLabel,
  scope,
  memberId,
  members,
  zipPhotos,
  zipFilename,
  ojtStartDate,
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
        "no-print space-y-3 rounded-lg border border-border bg-card p-3.5 transition-opacity duration-150 sm:p-4",
        isPending && "opacity-75",
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Report period"
            className="inline-flex rounded-lg border border-border bg-secondary p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "week"}
              onClick={() => navigate({ mode: "week" })}
              className={cn(
                "min-h-10 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.97] sm:min-h-8 sm:text-sm",
                mode === "week"
                  ? "bg-card text-foreground shadow-xs"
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
                "min-h-10 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.97] sm:min-h-8 sm:text-sm",
                mode === "month"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Monthly
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(-1)}
              aria-label={mode === "month" ? "Previous month" : "Previous week"}
              className="h-11 w-11 active:scale-[0.97] sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="inline-flex min-w-36 items-center justify-center gap-1.5 px-2 text-center text-sm font-semibold text-foreground tabular-nums">
              {isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
              {periodLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleStep(1)}
              aria-label={mode === "month" ? "Next month" : "Next week"}
              className="h-11 w-11 active:scale-[0.97] sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Report scope"
            className="inline-flex rounded-lg border border-border bg-secondary p-1"
          >
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => navigate({ scope: "mine", memberId: null })}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.97] sm:min-h-8 sm:text-sm",
                scope === "mine"
                  ? "bg-card text-foreground shadow-xs"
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
                "inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.97] sm:min-h-8 sm:text-sm",
                scope === "team"
                  ? "bg-card text-foreground shadow-xs"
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
              className="h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9"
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

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        <ZipDownloadButton
          photos={zipPhotos}
          zipFilename={zipFilename}
          ojtStartDate={ojtStartDate}
        />
        <Button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 active:scale-[0.97]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / Save PDF
        </Button>
      </div>
    </div>
  );
}
