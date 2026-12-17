import "server-only";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import {
  getWeeklyReflectionForUser,
  type WeeklyReflectionRecord,
} from "@/lib/reports/weekly-reflection-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  clampReportDateRange,
  getIsoWeekBounds,
  getOjtWeekNumber,
  getTodayInManila,
} from "@/lib/time";
import {
  formatDateRangeLabel,
  formatMonthHeading,
  getMonthDateRange,
  summarizeOjtProgress,
  type DailyLogSummaryItem,
  type OjtProgressSummary,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";
import {
  getInternTotalRenderedHours,
  getWorkspaceMembers,
  sanitizeMemberIdParam,
  type TimelineScope,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

const POSTGREST_PAGE_SIZE = 1000;

export type ReportMode = "week" | "month" | "range";

export interface ReportDayRow {
  date: string;
  logs: DailyLogSummaryItem[];
  photos: TimelinePhotoItem[];
  renderedHours: number;
}

export interface ReportPageData {
  activeMemberId: string | null;
  workspaceName: string;
  organizationName: string;
  supervisorName: string;
  generatedDate: string;
  mode: ReportMode;
  isFullRange: boolean;
  periodTitle: string;
  periodSubtitle: string;
  dateFrom: string;
  dateTo: string;
  ojtWeekNumber: number | null;
  subjectName: string;
  subjectOjtStartDate: string | null;
  subjectSchoolName: string;
  subjectProgramSection: string;
  subjectStudentId: string;
  subjectAdviserName: string;
  weeklyReflection: WeeklyReflectionRecord | null;
  isoWeekStart: string | null;
  progress: OjtProgressSummary;
  periodRenderedHours: number;
  totalPhotos: number;
  pendingPhotosCount: number;
  rangeClamped: boolean;
  days: ReportDayRow[];
  allPhotos: TimelinePhotoItem[];
  members: WorkspaceMemberSummary[];
  zipFilename: string;
  csvFilename: string;
}

export async function getReportPageData(params: {
  currentUserId: string;
  mode: ReportMode;
  yearMonth: string;
  weekDate: string;
  dateFrom?: string | null;
  dateTo?: string | null;
  scope: TimelineScope;
  memberId: string | null;
}): Promise<ReportPageData | null> {
  const { currentUserId, mode, yearMonth, weekDate, scope, memberId } = params;
  const todayManila = getTodayInManila();

  const validMemberId = scope === "team" ? sanitizeMemberIdParam(memberId) : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentUserId;

  const clamped = clampReportDateRange(
    params.dateFrom ?? null,
    params.dateTo ?? null,
  );
  const rangeFrom = clamped.dateFrom;
  const rangeTo = clamped.dateTo;
  const rangeClamped = mode === "range" && clamped.wasClamped;
  const isFullRange = mode === "range" && !rangeFrom && !rangeTo;

  const queryBounds: { dateFrom: string | null; dateTo: string | null } =
    mode === "month"
      ? (() => {
          const { monthStart, monthEnd } = getMonthDateRange(yearMonth);
          return { dateFrom: monthStart, dateTo: monthEnd };
        })()
      : mode === "week"
        ? (() => {
            const { weekStart, weekEnd } = getIsoWeekBounds(weekDate);
            return { dateFrom: weekStart, dateTo: weekEnd };
          })()
        : { dateFrom: rangeFrom, dateTo: rangeTo };

  const supabase = await createServerSupabaseClient();

  async function fetchAllLogs() {
    let useLegacy = false;
    const rows: Array<{
      id: string;
      user_id: string;
      log_date: string;
      time_in: string | null;
      time_out: string | null;
      break_minutes: number;
      rendered_hours: number;
      day_status?: string;
      summary: string;
    }> = [];
    for (let from = 0; ; from += POSTGREST_PAGE_SIZE) {
      const cols = useLegacy
        ? "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary"
        : "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, day_status, summary";
      const build = (c: string) => {
        let query = supabase
          .from("daily_logs")
          .select(c)
          .order("log_date", { ascending: true });
        if (queryBounds.dateFrom) query = query.gte("log_date", queryBounds.dateFrom);
        if (queryBounds.dateTo) query = query.lte("log_date", queryBounds.dateTo);
        if (filteredUserId) query = query.eq("user_id", filteredUserId);
        else query = query.order("id", { ascending: true });
        return query.range(from, from + POSTGREST_PAGE_SIZE - 1);
      };
      let res = await build(cols);
      if (!useLegacy && res.error?.code === "42703") {
        useLegacy = true;
        res = await build(
          "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary",
        );
      }
      if (res.error) {
        console.error("Failed to fetch report logs:", res.error.message);
        break;
      }
      const batch = (res.data ?? []) as unknown as typeof rows;
      rows.push(...batch);
      if (batch.length < POSTGREST_PAGE_SIZE) {
        break;
      }
    }
    return rows;
  }

  async function fetchAllPhotos() {
    const rows: Array<{
      id: string;
      user_id: string;
      r2_key: string;
      thumb_r2_key: string;
      captured_at: string;
      log_date: string;
      captured_hour: number;
      caption: string;
      tags: string[];
      width: number | null;
      height: number | null;
      size_bytes: number;
    }> = [];
    for (let from = 0; ; from += POSTGREST_PAGE_SIZE) {
      let query = supabase
        .from("photos")
        .select(
          "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes",
        )
        .eq("status", "approved")
        .order("log_date", { ascending: true })
        .order("captured_hour", { ascending: true })
        .order("captured_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + POSTGREST_PAGE_SIZE - 1);
      if (queryBounds.dateFrom) {
        query = query.gte("log_date", queryBounds.dateFrom);
      }
      if (queryBounds.dateTo) {
        query = query.lte("log_date", queryBounds.dateTo);
      }
      if (filteredUserId) {
        query = query.eq("user_id", filteredUserId);
      }
      const { data, error } = await query;
      if (error) {
        console.error("Failed to fetch report photos:", error.message);
        break;
      }
      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < POSTGREST_PAGE_SIZE) {
        break;
      }
    }
    return rows;
  }

  async function fetchPendingPhotosCount(): Promise<number> {
    let query = supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    if (queryBounds.dateFrom) {
      query = query.gte("log_date", queryBounds.dateFrom);
    }
    if (queryBounds.dateTo) {
      query = query.lte("log_date", queryBounds.dateTo);
    }
    if (filteredUserId) {
      query = query.eq("user_id", filteredUserId);
    }
    const { count, error } = await query;
    if (error) {
      return 0;
    }
    return count ?? 0;
  }

  const [
    authState,
    queriedMembers,
    workspaceSettings,
    queriedHours,
    logRows,
    rawPhotos,
    pendingPhotosCount,
  ] = await Promise.all([
    getAuthUserAndProfile(),
    scope === "team" ? getWorkspaceMembers() : Promise.resolve(null),
    getPublicWorkspaceSettings(),
    getInternTotalRenderedHours(progressTargetUserId),
    fetchAllLogs(),
    fetchAllPhotos(),
    fetchPendingPhotosCount(),
  ]);

  const currentProfile = authState.profile;
  if (!currentProfile) {
    return null;
  }

  const selfMember: WorkspaceMemberSummary = {
    id: currentProfile.id,
    full_name: currentProfile.full_name,
    role: currentProfile.role,
    school_name: currentProfile.school_name,
    program_section: currentProfile.program_section,
    student_id: currentProfile.student_id,
    adviser_name: currentProfile.adviser_name,
    ojt_start_date: currentProfile.ojt_start_date,
    required_hours: Number(currentProfile.required_hours),
  };
  const members = queriedMembers ?? [selfMember];

  const memberById = new Map(members.map((m) => [m.id, m]));
  const matchedMember = filteredUserId ? memberById.get(filteredUserId) ?? null : null;
  const activeMemberId = scope === "team" && matchedMember ? matchedMember.id : null;
  const subjectProfile = matchedMember ?? selfMember;
  const isSingleSubject = scope === "mine" || Boolean(activeMemberId);
  const isoWeekStart = mode === "week" ? queryBounds.dateFrom : null;

  const [totalHours, weeklyReflection, signedThumbs] = await Promise.all([
    progressTargetUserId === subjectProfile.id
      ? Promise.resolve(queriedHours)
      : !queryBounds.dateFrom && !queryBounds.dateTo && isSingleSubject
        ? Promise.resolve(
            logRows.reduce((sum, r) => sum + (Number(r.rendered_hours) || 0), 0),
          )
        : getInternTotalRenderedHours(subjectProfile.id),
    isSingleSubject && isoWeekStart
      ? getWeeklyReflectionForUser(subjectProfile.id, isoWeekStart)
      : Promise.resolve(null),
    rawPhotos.length > 0
      ? presignPhotoReadBatch(rawPhotos.map((p) => p.thumb_r2_key)).catch(
          (error) => {
            console.error("Failed to sign report thumbnails:", error);
            return {} as Record<string, string>;
          },
        )
      : Promise.resolve({} as Record<string, string>),
  ]);

  const progress = summarizeOjtProgress(
    totalHours,
    subjectProfile.required_hours,
  );

  const allPhotos: TimelinePhotoItem[] = rawPhotos.map((row) => ({
    ...row,
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
    thumbUrl: signedThumbs[row.thumb_r2_key],
  }));

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  let periodRenderedHours = 0;

  for (const row of logRows) {
    const hrs = Number(row.rendered_hours);
    periodRenderedHours += hrs;
    const existing = logsByDate.get(row.log_date) ?? [];
    existing.push({
      ...row,
      rendered_hours: hrs,
      day_status: normalizeDayStatus(row.day_status),
      authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
    });
    logsByDate.set(row.log_date, existing);
  }

  const photosByDate = new Map<string, TimelinePhotoItem[]>();
  for (const photo of allPhotos) {
    const existing = photosByDate.get(photo.log_date) ?? [];
    existing.push(photo);
    photosByDate.set(photo.log_date, existing);
  }

  const allDates = [
    ...new Set([...logsByDate.keys(), ...photosByDate.keys()]),
  ].sort((a, b) => a.localeCompare(b));

  const days: ReportDayRow[] = allDates.map((date) => {
    const dayLogs = logsByDate.get(date) ?? [];
    const dayPhotos = photosByDate.get(date) ?? [];
    const renderedHours =
      Math.round(
        dayLogs.reduce((sum, l) => sum + Number(l.rendered_hours), 0) * 100,
      ) / 100;
    return { date, logs: dayLogs, photos: dayPhotos, renderedHours };
  });

  const resolvedDateFrom =
    queryBounds.dateFrom ??
    allDates[0] ??
    subjectProfile.ojt_start_date ??
    todayManila;
  const resolvedDateTo =
    queryBounds.dateTo ??
    allDates[allDates.length - 1] ??
    todayManila;

  const ojtWeekNumber =
    mode === "week"
      ? getOjtWeekNumber(subjectProfile.ojt_start_date, resolvedDateTo)
      : null;

  const subjectName =
    scope === "team" && !activeMemberId
      ? "All Team Members"
      : subjectProfile.full_name;

  const periodTitle =
    mode === "month"
      ? `${formatMonthHeading(yearMonth)} Monthly OJT Report`
      : mode === "range"
        ? isFullRange
          ? "Full OJT Documentation Report"
          : "Custom Range OJT Report"
        : ojtWeekNumber
          ? `OJT Week ${ojtWeekNumber} Report`
          : "Weekly OJT Report";

  const periodSubtitle =
    isFullRange && allDates.length === 0
      ? "All recorded OJT entries"
      : formatDateRangeLabel(resolvedDateFrom, resolvedDateTo);

  const safeSlug = subjectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const fileSuffix =
    mode === "month"
      ? yearMonth
      : isFullRange
        ? `full-ojt_${todayManila}`
        : `${resolvedDateFrom}_to_${resolvedDateTo}`;
  const zipFilename = `ojt-docs_${safeSlug}_${fileSuffix}.zip`;
  const csvFilename = `ojt-dtr_${safeSlug}_${fileSuffix}.csv`;

  return {
    activeMemberId,
    workspaceName: workspaceSettings.workspace_name,
    organizationName: workspaceSettings.organization_name,
    supervisorName: workspaceSettings.supervisor_name,
    generatedDate: todayManila,
    mode,
    isFullRange,
    periodTitle,
    periodSubtitle,
    dateFrom: resolvedDateFrom,
    dateTo: resolvedDateTo,
    ojtWeekNumber,
    subjectName,
    subjectOjtStartDate: subjectProfile.ojt_start_date,
    subjectSchoolName: isSingleSubject ? (subjectProfile.school_name ?? "") : "",
    subjectProgramSection: isSingleSubject ? (subjectProfile.program_section ?? "") : "",
    subjectStudentId: isSingleSubject ? (subjectProfile.student_id ?? "") : "",
    subjectAdviserName: isSingleSubject ? (subjectProfile.adviser_name ?? "") : "",
    weeklyReflection,
    isoWeekStart,
    progress,
    periodRenderedHours: Math.round(periodRenderedHours * 100) / 100,
    totalPhotos: allPhotos.length,
    pendingPhotosCount,
    rangeClamped,
    days,
    allPhotos,
    members,
    zipFilename,
    csvFilename,
  };
}
