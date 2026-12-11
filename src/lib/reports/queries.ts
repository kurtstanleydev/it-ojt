import "server-only";
import type { ProfileRow } from "@/lib/auth/session";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getIsoWeekBounds, getOjtWeekNumber, getTodayInManila } from "@/lib/time";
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
  type TimelineScope,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ReportMode = "week" | "month";

export interface ReportDayRow {
  date: string;
  logs: DailyLogSummaryItem[];
  photos: TimelinePhotoItem[];
  renderedHours: number;
}

export interface ReportPageData {
  workspaceName: string;
  organizationName: string;
  supervisorName: string;
  generatedDate: string;
  mode: ReportMode;
  periodTitle: string;
  periodSubtitle: string;
  dateFrom: string;
  dateTo: string;
  ojtWeekNumber: number | null;
  subjectName: string;
  subjectOjtStartDate: string | null;
  progress: OjtProgressSummary;
  periodRenderedHours: number;
  totalPhotos: number;
  days: ReportDayRow[];
  allPhotos: TimelinePhotoItem[];
  members: WorkspaceMemberSummary[];
  zipFilename: string;
}

export async function getReportPageData(params: {
  currentProfile: ProfileRow;
  mode: ReportMode;
  yearMonth: string;
  weekDate: string;
  scope: TimelineScope;
  memberId: string | null;
}): Promise<ReportPageData> {
  const { currentProfile, mode, yearMonth, weekDate, scope, memberId } = params;

  const validMemberId =
    scope === "team" && memberId && UUID_REGEX.test(memberId) ? memberId : null;
  const filteredUserId = scope === "mine" ? currentProfile.id : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentProfile.id;

  const bounds =
    mode === "month"
      ? (() => {
          const { monthStart, monthEnd } = getMonthDateRange(yearMonth);
          return { dateFrom: monthStart, dateTo: monthEnd };
        })()
      : (() => {
          const { weekStart, weekEnd } = getIsoWeekBounds(weekDate);
          return { dateFrom: weekStart, dateTo: weekEnd };
        })();

  const supabase = await createServerSupabaseClient();

  let logsQuery = supabase
    .from("daily_logs")
    .select(
      "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary",
    )
    .gte("log_date", bounds.dateFrom)
    .lte("log_date", bounds.dateTo)
    .order("log_date", { ascending: true });

  let photosQuery = supabase
    .from("photos")
    .select(
      "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes",
    )
    .gte("log_date", bounds.dateFrom)
    .lte("log_date", bounds.dateTo)
    .order("log_date", { ascending: true })
    .order("captured_hour", { ascending: true })
    .order("captured_at", { ascending: true });

  if (filteredUserId) {
    logsQuery = logsQuery.eq("user_id", filteredUserId);
    photosQuery = photosQuery.eq("user_id", filteredUserId);
  }

  const selfMember: WorkspaceMemberSummary = {
    id: currentProfile.id,
    full_name: currentProfile.full_name,
    role: currentProfile.role,
    ojt_start_date: currentProfile.ojt_start_date,
    required_hours: Number(currentProfile.required_hours),
  };

  const [members, workspaceSettings, totalHours, logsRes, photosRes] =
    await Promise.all([
      scope === "team" ? getWorkspaceMembers() : Promise.resolve([selfMember]),
      getPublicWorkspaceSettings(),
      getInternTotalRenderedHours(progressTargetUserId),
      logsQuery,
      photosQuery,
    ]);

  const memberById = new Map(members.map((m) => [m.id, m]));
  const subjectProfile =
    (filteredUserId ? memberById.get(filteredUserId) : null) ?? {
      id: currentProfile.id,
      full_name: currentProfile.full_name,
      role: currentProfile.role,
      ojt_start_date: currentProfile.ojt_start_date,
      required_hours: Number(currentProfile.required_hours),
    };
  const progress = summarizeOjtProgress(
    totalHours,
    subjectProfile.required_hours,
  );

  const rawPhotos = photosRes.data ?? [];
  let signedThumbs: Record<string, string> = {};
  if (rawPhotos.length > 0) {
    try {
      signedThumbs = await presignPhotoReadBatch(
        rawPhotos.map((p) => p.thumb_r2_key),
      );
    } catch (error) {
      console.error("Failed to sign report thumbnails:", error);
    }
  }

  const allPhotos: TimelinePhotoItem[] = rawPhotos.map((row) => ({
    ...row,
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
    thumbUrl: signedThumbs[row.thumb_r2_key],
  }));

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  let periodRenderedHours = 0;

  for (const row of logsRes.data ?? []) {
    const hrs = Number(row.rendered_hours);
    periodRenderedHours += hrs;
    const existing = logsByDate.get(row.log_date) ?? [];
    existing.push({
      ...row,
      rendered_hours: hrs,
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

  const ojtWeekNumber =
    mode === "week"
      ? getOjtWeekNumber(subjectProfile.ojt_start_date, bounds.dateTo)
      : null;

  const subjectName =
    scope === "team" && !filteredUserId
      ? "All Team Members"
      : subjectProfile.full_name;

  const periodTitle =
    mode === "month"
      ? `${formatMonthHeading(yearMonth)} Monthly OJT Report`
      : `${ojtWeekNumber ? `OJT Week ${ojtWeekNumber}` : "Weekly"} OJT Report`;

  const periodSubtitle = formatDateRangeLabel(bounds.dateFrom, bounds.dateTo);

  const safeSlug = subjectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const zipFilename =
    mode === "month"
      ? `ojt-docs_${safeSlug}_${yearMonth}.zip`
      : `ojt-docs_${safeSlug}_${bounds.dateFrom}_to_${bounds.dateTo}.zip`;

  return {
    workspaceName: workspaceSettings.workspace_name,
    organizationName: workspaceSettings.organization_name,
    supervisorName: workspaceSettings.supervisor_name,
    generatedDate: getTodayInManila(),
    mode,
    periodTitle,
    periodSubtitle,
    dateFrom: bounds.dateFrom,
    dateTo: bounds.dateTo,
    ojtWeekNumber,
    subjectName,
    subjectOjtStartDate: subjectProfile.ojt_start_date,
    progress,
    periodRenderedHours: Math.round(periodRenderedHours * 100) / 100,
    totalPhotos: allPhotos.length,
    days,
    allPhotos,
    members,
    zipFilename,
  };
}
