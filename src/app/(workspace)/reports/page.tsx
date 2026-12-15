import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OjtDocumentsCard } from "@/components/export/ojt-documents-card";
import { PrintableReport } from "@/components/export/printable-report";
import {
  ReportControls,
  ReportExportActions,
} from "@/components/export/report-controls";
import { ReportMobileDashboard } from "@/components/export/report-mobile-dashboard";
import { ReportPreviewShell } from "@/components/export/report-preview-shell";
import { WeeklyReflectionEditor } from "@/components/export/weekly-reflection-editor";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { DAY_STATUS_META, normalizeDayStatus } from "@/lib/daily-log/constants";
import { listOjtDocuments } from "@/lib/documents/document-service";
import { getReportPageData, type ReportMode } from "@/lib/reports/queries";
import {
  getOjtWeekNumber,
  getTodayInManila,
  parseValidCalendarDate,
  parseValidYearMonth,
} from "@/lib/time";
import type { CsvDtrRow } from "@/lib/media/csv-export";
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
    from?: string;
    to?: string;
    scope?: string;
    member?: string;
  }>;
}

function parseReportMode(raw: string | undefined): ReportMode {
  if (raw === "month") return "month";
  if (raw === "range") return "range";
  return "week";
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
  const mode = parseReportMode(params.mode);
  const scope: TimelineScope = params.scope === "team" ? "team" : "mine";
  const yearMonth = parseValidYearMonth(params.month, todayManila.slice(0, 7));
  const weekDate = parseValidCalendarDate(params.week, todayManila);
  const dateFrom = parseValidCalendarDate(params.from, "") || null;
  const dateTo = parseValidCalendarDate(params.to, "") || null;
  const memberId =
    scope === "team" ? sanitizeMemberIdParam(params.member) : null;

  const [{ profile, profileError }, report, documents] = await Promise.all([
    getAuthUserAndProfile(),
    getReportPageData({
      currentUserId: user.id,
      mode,
      yearMonth,
      weekDate,
      dateFrom,
      dateTo,
      scope,
      memberId,
    }),
    listOjtDocuments({
      userId: scope === "mine" ? user.id : memberId ?? undefined,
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
  const showAuthorColumn = scope === "team" && !resolvedMemberId;

  const periodLabel =
    mode === "month"
      ? formatMonthHeading(yearMonth)
      : report.isFullRange
        ? "Full OJT"
        : formatDateRangeLabel(report.dateFrom, report.dateTo);

  const zipPhotos = report.allPhotos.map((photo) => ({
    id: photo.id,
    logDate: photo.log_date,
    capturedAt: photo.captured_at,
    caption: photo.caption,
  }));

  const csvRows: CsvDtrRow[] = report.days.flatMap((day) => {
    const ojtWeek = getOjtWeekNumber(report.subjectOjtStartDate, day.date);
    const ojtWeekLabel = ojtWeek ? `Week ${ojtWeek}` : "Pre-OJT";
    if (day.logs.length === 0) {
      return [
        {
          date: day.date,
          authorName: showAuthorColumn ? "—" : undefined,
          ojtWeekLabel,
          timeIn: "",
          timeOut: "",
          breakMinutes: null,
          renderedHours: 0,
          photoCount: day.photos.length,
          summary: "",
        },
      ];
    }
    const loggedUserIds = new Set(day.logs.map((log) => log.user_id));
    const photoCountByUser = new Map<string, number>();
    if (showAuthorColumn) {
      for (const p of day.photos) {
        photoCountByUser.set(p.user_id, (photoCountByUser.get(p.user_id) ?? 0) + 1);
      }
    }

    const logRows: CsvDtrRow[] = day.logs.map((log, idx) => ({
      date: day.date,
      authorName: log.authorName,
      ojtWeekLabel,
      status: DAY_STATUS_META[normalizeDayStatus(log.day_status)].label,
      timeIn: log.time_in ? log.time_in.slice(0, 5) : "",
      timeOut: log.time_out ? log.time_out.slice(0, 5) : "",
      breakMinutes: log.break_minutes,
      renderedHours: Number(log.rendered_hours),
      photoCount: showAuthorColumn
        ? (photoCountByUser.get(log.user_id) ?? 0)
        : idx === 0
          ? day.photos.length
          : 0,
      summary: log.summary,
    }));

    if (!showAuthorColumn) {
      return logRows;
    }

    // Include team members who uploaded approved photos on this day without a daily log
    // so CSV photo counts always match the report total.
    const unloggedPhotoCounts = new Map<
      string,
      { authorName: string; count: number }
    >();
    for (const photo of day.photos) {
      if (loggedUserIds.has(photo.user_id)) continue;
      const existing = unloggedPhotoCounts.get(photo.user_id);
      if (existing) {
        existing.count += 1;
      } else {
        unloggedPhotoCounts.set(photo.user_id, {
          authorName: photo.authorName ?? "Intern",
          count: 1,
        });
      }
    }

    for (const entry of unloggedPhotoCounts.values()) {
      logRows.push({
        date: day.date,
        authorName: entry.authorName,
        ojtWeekLabel,
        timeIn: "",
        timeOut: "",
        breakMinutes: null,
        renderedHours: 0,
        photoCount: entry.count,
        summary: "",
      });
    }

    return logRows;
  });

  const loggedDaysCount = report.days.filter((day) => day.logs.length > 0).length;
  const loggedEntriesCount = report.days.reduce(
    (sum, day) => sum + day.logs.length,
    0,
  );

  return (
    <div className="w-full space-y-3.5 sm:space-y-5">
      <div className="no-print flex flex-col gap-3.5">
        {/* Desktop Header + Inline Export Buttons */}
        <header className="hidden flex-row items-center justify-between gap-3 border-b border-border pb-3.5 sm:flex">
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
            Reports
          </h1>

          <ReportExportActions
            zipPhotos={zipPhotos}
            zipFilename={report.zipFilename}
            ojtStartDate={report.subjectOjtStartDate}
            csvRows={csvRows}
            csvFilename={report.csvFilename}
            includeAuthorInCsv={showAuthorColumn}
            totalHours={report.periodRenderedHours}
            totalPhotos={report.totalPhotos}
          />
        </header>

        <ReportControls
          mode={mode}
          yearMonth={yearMonth}
          weekDate={weekDate}
          dateFrom={dateFrom ?? ""}
          dateTo={dateTo ?? ""}
          isFullRange={report.isFullRange}
          periodLabel={periodLabel}
          scope={scope}
          memberId={resolvedMemberId}
          members={report.members}
          todayManila={todayManila}
        />

        {/* Mobile Glanceable KPI Hero Card + Single Export Action Sheet */}
        <ReportMobileDashboard
          periodTitle={report.periodTitle}
          periodLabel={periodLabel}
          subjectName={report.subjectName}
          showAuthorColumn={showAuthorColumn}
          periodRenderedHours={report.periodRenderedHours}
          loggedDaysCount={loggedDaysCount}
          loggedEntriesCount={loggedEntriesCount}
          totalPhotos={report.totalPhotos}
          progress={report.progress}
          zipPhotos={zipPhotos}
          zipFilename={report.zipFilename}
          ojtStartDate={report.subjectOjtStartDate}
          csvRows={csvRows}
          csvFilename={report.csvFilename}
        />
        {/* Collapsible Weekly Reflection (own week reports) */}
        {mode === "week" &&
        report.isoWeekStart &&
        (scope === "mine" || resolvedMemberId === user.id) ? (
          <WeeklyReflectionEditor
            key={`${report.isoWeekStart}-${scope}-${resolvedMemberId ?? "self"}`}
            isoWeekStart={report.isoWeekStart}
            weekLabel={periodLabel}
            initialKeyLearnings={report.weeklyReflection?.key_learnings ?? ""}
            initialChallenges={report.weeklyReflection?.challenges ?? ""}
            initialNextSteps={report.weeklyReflection?.next_steps ?? ""}
          />
        ) : null}

        {/* Private PDF OJT Document Attachments */}
        <OjtDocumentsCard
          key={`${scope}-${resolvedMemberId ?? "all"}`}
          initialDocuments={documents}
          currentUserId={user.id}
          isAdmin={profile.role === "admin"}
        />
      </div>

      {/* Collapsible Preview Accordion on Mobile / Always Visible on Desktop & Print */}
      <ReportPreviewShell
        periodRenderedHours={report.periodRenderedHours}
        totalPhotos={report.totalPhotos}
      >
        <PrintableReport
          report={report}
          showAuthorColumn={showAuthorColumn}
        />
      </ReportPreviewShell>
    </div>
  );
}
