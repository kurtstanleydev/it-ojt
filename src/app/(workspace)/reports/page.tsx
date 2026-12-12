import { FileCheck2 } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PrintableReport } from "@/components/export/printable-report";
import {
  ReportControls,
  ReportExportActions,
} from "@/components/export/report-controls";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { getReportPageData, type ReportMode } from "@/lib/reports/queries";
import {
  getTodayInManila,
  parseValidCalendarDate,
  parseValidYearMonth,
} from "@/lib/time";
import {
  formatDateRangeLabel,
  formatMonthHeading,
} from "@/lib/timeline/grouping";
import {
  sanitizeMemberIdParam,
  type TimelineScope,
} from "@/lib/timeline/queries";

export const metadata: Metadata = {
  title: "Reports & Exports · IT OJT Documentation",
};

interface ReportsPageProps {
  searchParams: Promise<{
    mode?: string;
    month?: string;
    week?: string;
    scope?: string;
    member?: string;
  }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  const todayManila = getTodayInManila();
  const mode: ReportMode = params.mode === "month" ? "month" : "week";
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth = parseValidYearMonth(params.month, todayManila.slice(0, 7));
  const weekDate = parseValidCalendarDate(params.week, todayManila);
  const memberId =
    scope === "team" ? sanitizeMemberIdParam(params.member) : null;

  const [{ profile, profileError }, report] = await Promise.all([
    getAuthUserAndProfile(),
    getReportPageData({
      currentUserId: user.id,
      mode,
      yearMonth,
      weekDate,
      scope,
      memberId,
    }),
  ]);

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile || !report) {
    redirect("/onboarding");
  }

  const resolvedMemberId = report.activeMemberId;

  const periodLabel =
    mode === "month"
      ? formatMonthHeading(yearMonth)
      : formatDateRangeLabel(report.dateFrom, report.dateTo);

  const zipPhotos = report.allPhotos.map((photo) => ({
    id: photo.id,
    logDate: photo.log_date,
    capturedAt: photo.captured_at,
    caption: photo.caption,
  }));

  return (
    <div className="w-full space-y-4 sm:space-y-5">
      <div className="no-print space-y-3.5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-border sm:pb-4">
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
              Reports
            </h1>
            <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
              Export print-ready DTR summaries and approved photo archives for
              school or supervisor submission.
            </p>
          </div>

          <ReportExportActions
            zipPhotos={zipPhotos}
            zipFilename={report.zipFilename}
            ojtStartDate={report.subjectOjtStartDate}
          />
        </header>

        <ReportControls
          mode={mode}
          yearMonth={yearMonth}
          weekDate={weekDate}
          periodLabel={periodLabel}
          scope={scope}
          memberId={resolvedMemberId}
          members={report.members}
          todayManila={todayManila}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
            <FileCheck2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Document preview
          </span>
          <span className="font-mono text-[11px] tabular-nums">
            {report.periodRenderedHours.toFixed(2)}h · {report.totalPhotos}{" "}
            approved photo{report.totalPhotos === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <PrintableReport
        report={report}
        showAuthorColumn={scope === "team" && !resolvedMemberId}
      />
    </div>
  );
}
