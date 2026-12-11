import type { Metadata } from "next";
import { PrintableReport } from "@/components/export/printable-report";
import {
  ReportControls,
  ReportExportActions,
} from "@/components/export/report-controls";
import { requireWorkspaceMember } from "@/lib/auth/session";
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
  const [{ profile }, params] = await Promise.all([
    requireWorkspaceMember(),
    searchParams,
  ]);

  const todayManila = getTodayInManila();
  const mode: ReportMode = params.mode === "month" ? "month" : "week";
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth = parseValidYearMonth(params.month, todayManila.slice(0, 7));
  const weekDate = parseValidCalendarDate(params.week, todayManila);
  const memberId = scope === "team" ? sanitizeMemberIdParam(params.member) : null;

  const report = await getReportPageData({
    currentProfile: profile,
    mode,
    yearMonth,
    weekDate,
    scope,
    memberId,
  });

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
    <div className="page-enter space-y-5">
      <h1 className="sr-only">Reports</h1>

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          {periodLabel} · {report.periodRenderedHours.toFixed(1)} hrs ·{" "}
          {report.totalPhotos} photo{report.totalPhotos === 1 ? "" : "s"}
        </p>

        <ReportExportActions
          zipPhotos={zipPhotos}
          zipFilename={report.zipFilename}
          ojtStartDate={report.subjectOjtStartDate}
        />
      </div>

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

      <PrintableReport
        report={report}
        showAuthorColumn={scope === "team" && !resolvedMemberId}
      />
    </div>
  );
}
