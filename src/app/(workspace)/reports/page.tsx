import type { Metadata } from "next";
import { PrintableReport } from "@/components/export/printable-report";
import {
  ReportControls,
  ReportExportActions,
} from "@/components/export/report-controls";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getReportPageData, type ReportMode } from "@/lib/reports/queries";
import { getTodayInManila } from "@/lib/time";
import {
  formatDateRangeLabel,
  formatMonthHeading,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";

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

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseValidDate(raw: string | undefined, fallback: string): string {
  if (!raw || !DATE_REGEX.test(raw)) {
    return fallback;
  }
  const [y, m, d] = raw.split("-").map(Number);
  if (!y || !m || !d) {
    return fallback;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
    ? raw
    : fallback;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const [{ profile }, params] = await Promise.all([
    requireWorkspaceMember(),
    searchParams,
  ]);

  const todayManila = getTodayInManila();
  const mode: ReportMode = params.mode === "month" ? "month" : "week";
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth =
    params.month && YEAR_MONTH_REGEX.test(params.month)
      ? params.month
      : todayManila.slice(0, 7);
  const weekDate = parseValidDate(params.week, todayManila);
  const memberId = scope === "team" && params.member ? params.member : null;

  const report = await getReportPageData({
    currentProfile: profile,
    mode,
    yearMonth,
    weekDate,
    scope,
    memberId,
  });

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
    <div className="page-enter space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
            Reports
          </h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
            {periodLabel} · {report.periodRenderedHours.toFixed(1)} hrs ·{" "}
            {report.totalPhotos} photo{report.totalPhotos === 1 ? "" : "s"}
          </p>
        </div>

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
        memberId={memberId}
        members={report.members}
        todayManila={todayManila}
      />

      <PrintableReport
        report={report}
        showAuthorColumn={scope === "team" && !memberId}
      />
    </div>
  );
}
