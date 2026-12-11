import "server-only";
import { cache } from "react";
import type { ProfileRow } from "@/lib/auth/session";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getIsoWeekBounds } from "@/lib/time";
import {
  getMonthDateRange,
  groupMonthTimeline,
  groupPhotosByHour,
  groupWeekTimeline,
  summarizeOjtProgress,
  type DailyLogSummaryItem,
  type HourBucketModel,
  type MonthTimelineModel,
  type OjtProgressSummary,
  type TimelinePhotoItem,
  type WeekTimelineModel,
} from "@/lib/timeline/grouping";

const MAX_THUMBS_PER_DAY_CARD = 4;
const DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary";
const PHOTO_TIMELINE_COLUMNS =
  "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface WorkspaceMemberSummary {
  id: string;
  full_name: string;
  role: "admin" | "member";
  ojt_start_date: string | null;
  required_hours: number;
}

export type TimelineScope = "mine" | "team";
export type TimelineViewMode = "month" | "week";

export interface TimelineQueryParams {
  currentProfile: ProfileRow;
  view: TimelineViewMode;
  yearMonth: string;
  weekDate: string;
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
}

export interface TimelinePageData {
  members: WorkspaceMemberSummary[];
  progress: OjtProgressSummary;
  progressOwnerName: string;
  progressOjtStartDate: string | null;
  availableTags: string[];
  monthModel: MonthTimelineModel | null;
  weekModel: WeekTimelineModel | null;
}

export interface DayDetailPageData {
  members: WorkspaceMemberSummary[];
  ownLog: DailyLogSummaryItem | null;
  teammateLogs: DailyLogSummaryItem[];
  hourBuckets: HourBucketModel[];
  allPhotos: TimelinePhotoItem[];
  totalRenderedHours: number;
}

async function safeSignKeys(keys: string[]): Promise<Record<string, string>> {
  if (keys.length === 0) {
    return {};
  }
  try {
    return await presignPhotoReadBatch(keys);
  } catch (error) {
    console.error("Failed to sign R2 photo URLs:", error);
    return {};
  }
}

export const getWorkspaceMembers = cache(
  async (): Promise<WorkspaceMemberSummary[]> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role, ojt_start_date, required_hours")
      .order("full_name", { ascending: true });

    if (error) {
      console.error("Failed to load workspace members:", error.message);
      return [];
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      full_name: row.full_name,
      role: row.role,
      ojt_start_date: row.ojt_start_date,
      required_hours: Number(row.required_hours),
    }));
  },
);

export const getInternTotalRenderedHours = cache(
  async (userId: string): Promise<number> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("daily_logs")
      .select("rendered_hours")
      .eq("user_id", userId);

    if (error) {
      console.error("Failed to sum intern hours:", error.message);
      return 0;
    }

    return (data ?? []).reduce((sum, row) => sum + Number(row.rendered_hours), 0);
  },
);

export async function getInternHoursProgress(
  userId: string,
  requiredHours: number,
): Promise<OjtProgressSummary> {
  const total = await getInternTotalRenderedHours(userId);
  return summarizeOjtProgress(total, requiredHours);
}

export async function getTimelinePageData(
  params: TimelineQueryParams,
): Promise<TimelinePageData> {
  const { currentProfile, view, yearMonth, weekDate, scope, memberId, tag } =
    params;

  const validMemberId =
    scope === "team" && memberId && UUID_REGEX.test(memberId) ? memberId : null;
  const filteredUserId = scope === "mine" ? currentProfile.id : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentProfile.id;

  const range =
    view === "month"
      ? getMonthDateRange(yearMonth)
      : (() => {
          const bounds = getIsoWeekBounds(weekDate);
          return { monthStart: bounds.weekStart, monthEnd: bounds.weekEnd };
        })();

  const supabase = await createServerSupabaseClient();

  let logsQuery = supabase
    .from("daily_logs")
    .select(DAILY_LOG_COLUMNS)
    .gte("log_date", range.monthStart)
    .lte("log_date", range.monthEnd)
    .order("log_date", { ascending: false });

  let photosQuery = supabase
    .from("photos")
    .select(PHOTO_TIMELINE_COLUMNS)
    .gte("log_date", range.monthStart)
    .lte("log_date", range.monthEnd)
    .order("log_date", { ascending: false })
    .order("captured_hour", { ascending: true })
    .order("captured_at", { ascending: true });

  if (filteredUserId) {
    logsQuery = logsQuery.eq("user_id", filteredUserId);
    photosQuery = photosQuery.eq("user_id", filteredUserId);
  }

  // When a tag filter is active, fetch all distinct tags in the period in parallel
  // so users can switch directly to another tag without clearing the active filter.
  let periodTagsQuery = tag
    ? supabase
        .from("photos")
        .select("tags")
        .gte("log_date", range.monthStart)
        .lte("log_date", range.monthEnd)
    : null;
  if (periodTagsQuery && filteredUserId) {
    periodTagsQuery = periodTagsQuery.eq("user_id", filteredUserId);
  }

  if (tag) {
    photosQuery = photosQuery.contains("tags", [tag]);
  }

  const selfMember: WorkspaceMemberSummary = {
    id: currentProfile.id,
    full_name: currentProfile.full_name,
    role: currentProfile.role,
    ojt_start_date: currentProfile.ojt_start_date,
    required_hours: Number(currentProfile.required_hours),
  };

  // Skip fetching the full team roster on default "My Docs" views.
  const [members, totalHours, logsRes, photosRes, periodTagsRes] =
    await Promise.all([
      scope === "team" ? getWorkspaceMembers() : Promise.resolve([selfMember]),
      getInternTotalRenderedHours(progressTargetUserId),
      logsQuery,
      photosQuery,
      periodTagsQuery ?? Promise.resolve(null),
    ]);

  const memberById = new Map(members.map((m) => [m.id, m]));
  const progressSubject =
    (filteredUserId ? memberById.get(filteredUserId) : null) ?? {
      id: currentProfile.id,
      full_name: currentProfile.full_name,
      role: currentProfile.role,
      ojt_start_date: currentProfile.ojt_start_date,
      required_hours: Number(currentProfile.required_hours),
    };
  const progress = summarizeOjtProgress(
    totalHours,
    progressSubject.required_hours,
  );

  if (logsRes.error) {
    console.error("Failed to fetch timeline daily logs:", logsRes.error.message);
  }
  if (photosRes.error) {
    console.error("Failed to fetch timeline photos:", photosRes.error.message);
  }

  const dailyLogs: DailyLogSummaryItem[] = (logsRes.data ?? []).map((row) => ({
    ...row,
    rendered_hours: Number(row.rendered_hours),
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
  }));

  const rawPhotos: TimelinePhotoItem[] = (photosRes.data ?? []).map((row) => ({
    ...row,
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
  }));

  const tagSet = new Set<string>();
  const thumbKeysToSign: string[] = [];
  const perDayCount = new Map<string, number>();

  for (const row of periodTagsRes?.data ?? []) {
    for (const t of row.tags) {
      tagSet.add(t);
    }
  }

  for (const photo of rawPhotos) {
    for (const t of photo.tags) {
      tagSet.add(t);
    }
    const currentCount = perDayCount.get(photo.log_date) ?? 0;
    if (currentCount < MAX_THUMBS_PER_DAY_CARD) {
      thumbKeysToSign.push(photo.thumb_r2_key);
      perDayCount.set(photo.log_date, currentCount + 1);
    }
  }

  const signedThumbs = await safeSignKeys(thumbKeysToSign);
  const photos: TimelinePhotoItem[] = rawPhotos.map((photo) => ({
    ...photo,
    thumbUrl: signedThumbs[photo.thumb_r2_key],
  }));

  const availableTags = [...tagSet].sort((a, b) => a.localeCompare(b));

  const monthModel =
    view === "month"
      ? groupMonthTimeline(
          yearMonth,
          progressSubject.ojt_start_date,
          dailyLogs,
          photos,
        )
      : null;

  const weekModel =
    view === "week"
      ? groupWeekTimeline(
          weekDate,
          progressSubject.ojt_start_date,
          dailyLogs,
          photos,
        )
      : null;

  return {
    members,
    progress,
    progressOwnerName: progressSubject.full_name,
    progressOjtStartDate: progressSubject.ojt_start_date,
    availableTags,
    monthModel,
    weekModel,
  };
}

export async function getDayDetailPageData(params: {
  currentUserId: string;
  currentUserName?: string;
  date: string;
  scope: TimelineScope;
  memberId: string | null;
}): Promise<DayDetailPageData> {
  const { currentUserId, currentUserName, date, scope, memberId } = params;
  const validMemberId =
    scope === "team" && memberId && UUID_REGEX.test(memberId) ? memberId : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;

  const supabase = await createServerSupabaseClient();

  let logsQuery = supabase
    .from("daily_logs")
    .select(DAILY_LOG_COLUMNS)
    .eq("log_date", date);

  let photosQuery = supabase
    .from("photos")
    .select(PHOTO_TIMELINE_COLUMNS)
    .eq("log_date", date)
    .order("captured_hour", { ascending: true })
    .order("captured_at", { ascending: true });

  if (filteredUserId) {
    logsQuery =
      filteredUserId === currentUserId
        ? logsQuery.eq("user_id", currentUserId)
        : logsQuery.in("user_id", [currentUserId, filteredUserId]);
    photosQuery = photosQuery.eq("user_id", filteredUserId);
  }

  const [members, logsRes, photosRes] = await Promise.all([
    scope === "team" ? getWorkspaceMembers() : Promise.resolve([]),
    logsQuery,
    photosQuery,
  ]);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const fallbackNameFor = (userId: string) =>
    memberById.get(userId)?.full_name ??
    (userId === currentUserId && currentUserName ? currentUserName : "Intern");

  if (logsRes.error) {
    console.error("Failed to fetch day logs:", logsRes.error.message);
  }
  if (photosRes.error) {
    console.error("Failed to fetch day photos:", photosRes.error.message);
  }

  const mappedLogs: DailyLogSummaryItem[] = (logsRes.data ?? []).map((row) => ({
    ...row,
    rendered_hours: Number(row.rendered_hours),
    authorName: fallbackNameFor(row.user_id),
  }));

  const ownLog = mappedLogs.find((log) => log.user_id === currentUserId) ?? null;
  const teammateLogs =
    scope === "team"
      ? mappedLogs.filter((log) =>
          filteredUserId
            ? log.user_id === filteredUserId && log.user_id !== currentUserId
            : log.user_id !== currentUserId,
        )
      : [];

  const rawPhotos = photosRes.data ?? [];
  const keysToSign: string[] = [];
  for (const row of rawPhotos) {
    keysToSign.push(row.thumb_r2_key, row.r2_key);
  }

  const signedMap = await safeSignKeys(keysToSign);
  const allPhotos: TimelinePhotoItem[] = rawPhotos.map((row) => ({
    ...row,
    authorName: fallbackNameFor(row.user_id),
    thumbUrl: signedMap[row.thumb_r2_key],
    fullUrl: signedMap[row.r2_key],
  }));

  const visibleLogsForTotal =
    scope === "mine"
      ? ownLog
        ? [ownLog]
        : []
      : filteredUserId
        ? mappedLogs.filter((log) => log.user_id === filteredUserId)
        : mappedLogs;

  const totalRenderedHours =
    Math.round(
      visibleLogsForTotal.reduce((sum, l) => sum + Number(l.rendered_hours), 0) *
        100,
    ) / 100;

  return {
    members,
    ownLog,
    teammateLogs,
    hourBuckets: groupPhotosByHour(allPhotos),
    allPhotos,
    totalRenderedHours,
  };
}
