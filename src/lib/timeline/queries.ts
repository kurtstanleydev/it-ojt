import "server-only";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  computeOjtPaceProjection,
  getIsoWeekBounds,
  getTodayInManila,
} from "@/lib/time";
import {
  getMonthDateRange,
  groupMonthTimeline,
  groupWeekTimeline,
  summarizeOjtProgress,
  type DailyLogSummaryItem,
  type MonthTimelineModel,
  type OjtProgressSummary,
  type TimelinePhotoItem,
  type WeekTimelineModel,
} from "@/lib/timeline/grouping";
import {
  fetchAllPages,
  getInternHoursMetrics,
  getWorkspaceMembers,
  POSTGREST_PAGE_SIZE,
  safeSignKeys,
  sanitizeMemberIdParam,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/member-queries";

export {
  getInternHoursMetrics,
  getInternHoursProgress,
  getInternTotalRenderedHours,
  getWorkspaceMembers,
  sanitizeMemberIdParam,
  type InternHoursMetrics,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/member-queries";

const MAX_THUMBS_PER_DAY_CARD = 5;
const DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, day_status, summary";
const LEGACY_DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary";
const PHOTO_TIMELINE_COLUMNS =
  "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes, status, review_note";

export type TimelineScope = "mine" | "team";
export type TimelineViewMode = "month" | "week" | "folders";

export interface TimelineQueryParams {
  currentUserId: string;
  view: TimelineViewMode;
  yearMonth: string;
  weekDate: string;
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
}

export interface TimelinePageData {
  activeMemberId: string | null;
  members: WorkspaceMemberSummary[];
  progress: OjtProgressSummary;
  progressOwnerName: string;
  progressOjtStartDate: string | null;
  availableTags: string[];
  monthModel: MonthTimelineModel | null;
  weekModel: WeekTimelineModel | null;
}

export interface DayDetailPageData {
  activeMemberId: string | null;
  members: WorkspaceMemberSummary[];
  ownLog: DailyLogSummaryItem | null;
  teammateLogs: DailyLogSummaryItem[];
  allPhotos: TimelinePhotoItem[];
  totalRenderedHours: number;
}

export async function getTimelinePageData(
  params: TimelineQueryParams,
): Promise<TimelinePageData | null> {
  const { currentUserId, view, yearMonth, weekDate, scope, memberId, tag } =
    params;

  const validMemberId = scope === "team" ? sanitizeMemberIdParam(memberId) : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentUserId;

  const range =
    view === "month"
      ? getMonthDateRange(yearMonth)
      : (() => {
          const bounds = getIsoWeekBounds(weekDate);
          return { monthStart: bounds.weekStart, monthEnd: bounds.weekEnd };
        })();

  const supabase = await createServerSupabaseClient();

  const fetchLogs = (async () => {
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
      const buildQuery = (cols: string) => {
        let q = supabase
          .from("daily_logs")
          .select(cols)
          .gte("log_date", range.monthStart)
          .lte("log_date", range.monthEnd)
          .order("log_date", { ascending: false });
        if (filteredUserId) {
          q = q.eq("user_id", filteredUserId);
        } else {
          q = q.order("id", { ascending: true });
        }
        return q.range(from, from + POSTGREST_PAGE_SIZE - 1);
      };
      let res = await buildQuery(
        useLegacy ? LEGACY_DAILY_LOG_COLUMNS : DAILY_LOG_COLUMNS,
      );
      if (!useLegacy && res.error?.code === "42703") {
        useLegacy = true;
        res = await buildQuery(LEGACY_DAILY_LOG_COLUMNS);
      }
      if (res.error) {
        console.error("Failed to fetch timeline daily logs:", res.error.message);
        break;
      }
      const batch = (res.data ?? []) as unknown as typeof rows;
      rows.push(...batch);
      if (batch.length < POSTGREST_PAGE_SIZE) break;
    }
    return rows;
  })();

  const fetchPhotos = fetchAllPages(
    (from, to) => {
      let query = supabase
        .from("photos")
        .select(PHOTO_TIMELINE_COLUMNS)
        .gte("log_date", range.monthStart)
        .lte("log_date", range.monthEnd)
        .order("log_date", { ascending: false })
        .order("captured_hour", { ascending: true })
        .order("captured_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to);
      if (scope === "team") {
        query = query.eq("status", "approved");
      }
      if (filteredUserId) {
        query = query.eq("user_id", filteredUserId);
      }
      if (tag) {
        query = query.contains("tags", [tag]);
      }
      return query;
    },
    "Failed to fetch timeline photos",
  );

  // When a tag filter is active, fetch all distinct tags in the period in parallel
  // so users can switch directly to another tag without clearing the active filter.
  const fetchPeriodTags = tag
    ? fetchAllPages(
        (from, to) => {
          let query = supabase
            .from("photos")
            .select("tags")
            .gte("log_date", range.monthStart)
            .lte("log_date", range.monthEnd)
            .order("id", { ascending: true })
            .range(from, to);
          if (scope === "team") {
            query = query.eq("status", "approved");
          }
          if (filteredUserId) {
            query = query.eq("user_id", filteredUserId);
          }
          return query;
        },
        "Failed to fetch timeline tags",
      )
    : Promise.resolve([] as Array<{ tags: string[] }>);

  // Parallelize profile verification with period data in a single DB round-trip.
  // Skip fetching the full team roster on default "My Docs" views.
  const [authState, queriedMembers, queriedMetrics, logRows, photoRows, periodTagRows] =
    await Promise.all([
      getAuthUserAndProfile(),
      scope === "team" ? getWorkspaceMembers() : Promise.resolve(null),
      getInternHoursMetrics(progressTargetUserId),
      fetchLogs,
      fetchPhotos,
      fetchPeriodTags,
    ]);

  const currentProfile = authState.profile;
  if (!currentProfile) {
    return null;
  }

  const selfMember: WorkspaceMemberSummary = {
    id: currentProfile.id,
    full_name: currentProfile.full_name,
    role: currentProfile.role,
    ojt_start_date: currentProfile.ojt_start_date,
    required_hours: Number(currentProfile.required_hours),
  };
  const members = queriedMembers ?? [selfMember];

  const memberById = new Map(members.map((m) => [m.id, m]));
  const matchedMember = filteredUserId ? memberById.get(filteredUserId) ?? null : null;
  const activeMemberId = scope === "team" && matchedMember ? matchedMember.id : null;
  const progressSubject = matchedMember ?? selfMember;
  const metrics =
    progressTargetUserId === progressSubject.id
      ? queriedMetrics
      : await getInternHoursMetrics(progressSubject.id);

  const baseProgress = summarizeOjtProgress(
    metrics.totalRendered,
    progressSubject.required_hours,
  );
  const progress = summarizeOjtProgress(
    metrics.totalRendered,
    progressSubject.required_hours,
    computeOjtPaceProjection({
      loggedDays: metrics.loggedDays,
      remainingHours: baseProgress.remainingHours,
      todayManila: getTodayInManila(),
    }),
  );

  const dailyLogs: DailyLogSummaryItem[] = logRows.map((row) => ({
    ...row,
    rendered_hours: Number(row.rendered_hours),
    day_status: normalizeDayStatus(row.day_status),
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
  }));

  const rawPhotos: TimelinePhotoItem[] = photoRows.map((row) => ({
    ...row,
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
  }));

  const tagSet = new Set<string>();
  const thumbKeysToSign: string[] = [];
  const perDayCount = new Map<string, number>();

  for (const row of periodTagRows) {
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
    activeMemberId,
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
  date: string;
  scope: TimelineScope;
  memberId: string | null;
}): Promise<DayDetailPageData | null> {
  const { currentUserId, date, scope, memberId } = params;
  const validMemberId = scope === "team" ? sanitizeMemberIdParam(memberId) : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;

  const supabase = await createServerSupabaseClient();

  const fetchDayLogs = async () => {
    const build = (cols: string) => {
      let q = supabase.from("daily_logs").select(cols).eq("log_date", date);
      if (filteredUserId) {
        q =
          filteredUserId === currentUserId
            ? q.eq("user_id", currentUserId)
            : q.in("user_id", [currentUserId, filteredUserId]);
      }
      return q;
    };
    const primary = await build(DAILY_LOG_COLUMNS);
    if (primary.error?.code === "42703") {
      return build(LEGACY_DAILY_LOG_COLUMNS);
    }
    return primary;
  };

  let photosQuery = supabase
    .from("photos")
    .select(PHOTO_TIMELINE_COLUMNS)
    .eq("log_date", date)
    .order("captured_hour", { ascending: true })
    .order("captured_at", { ascending: true });

  if (scope === "team") {
    photosQuery = photosQuery.eq("status", "approved");
  }
  if (filteredUserId) {
    photosQuery = photosQuery.eq("user_id", filteredUserId);
  }

  const [authState, members, logsRes, photosRes] = await Promise.all([
    getAuthUserAndProfile(),
    scope === "team" ? getWorkspaceMembers() : Promise.resolve([]),
    fetchDayLogs(),
    photosQuery,
  ]);

  if (!authState.profile) {
    return null;
  }

  const currentUserName = authState.profile.full_name;
  const memberById = new Map(members.map((m) => [m.id, m]));
  const activeMemberId =
    scope === "team" && validMemberId && memberById.has(validMemberId)
      ? validMemberId
      : null;
  const fallbackNameFor = (userId: string) =>
    memberById.get(userId)?.full_name ??
    (userId === currentUserId && currentUserName ? currentUserName : "Intern");

  if (logsRes.error) {
    console.error("Failed to fetch day logs:", logsRes.error.message);
  }
  if (photosRes.error) {
    console.error("Failed to fetch day photos:", photosRes.error.message);
  }

  const rawDayLogs = (logsRes.data ?? []) as unknown as Array<{
    id: string;
    user_id: string;
    log_date: string;
    time_in: string | null;
    time_out: string | null;
    break_minutes: number;
    rendered_hours: number;
    day_status?: string;
    summary: string;
  }>;
  const mappedLogs: DailyLogSummaryItem[] = rawDayLogs.map((row) => ({
    ...row,
    rendered_hours: Number(row.rendered_hours),
    day_status: normalizeDayStatus(row.day_status),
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
  // Sign thumbnails only on SSR; PhotoLightbox lazily signs full-res URLs via
  // POST /api/media/sign when opened so day loads stay lean.
  const signedMap = await safeSignKeys(rawPhotos.map((row) => row.thumb_r2_key));
  const allPhotos: TimelinePhotoItem[] = rawPhotos.map((row) => ({
    ...row,
    authorName: fallbackNameFor(row.user_id),
    thumbUrl: signedMap[row.thumb_r2_key],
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
    activeMemberId,
    members,
    ownLog,
    teammateLogs,
    allPhotos,
    totalRenderedHours,
  };
}
