import "server-only";
import { cache } from "react";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  summarizeOjtProgress,
  type DailyLogSummaryItem,
  type DayBucketModel,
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

const MAX_SEARCH_ROWS = 200;
const MAX_THUMBS_PER_DAY_CARD = 5;

export interface TimelineSearchPageData {
  activeMemberId: string | null;
  members: WorkspaceMemberSummary[];
  progress: OjtProgressSummary;
  progressOwnerName: string;
  progressOjtStartDate: string | null;
  availableTags: string[];
  query: string;
  days: DayBucketModel[];
  totalHours: number;
  totalPhotos: number;
  totalLogs: number;
  truncated: boolean;
}

export function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export const getOwnDailyLogForDate = cache(
  async (
    userId: string,
    logDate: string,
  ): Promise<DailyLogSummaryItem | null> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("daily_logs")
      .select(
        "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, day_status, summary",
      )
      .eq("user_id", userId)
      .eq("log_date", logDate)
      .maybeSingle();

    if (error?.code === "42703") {
      const legacy = await supabase
        .from("daily_logs")
        .select(
          "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary",
        )
        .eq("user_id", userId)
        .eq("log_date", logDate)
        .maybeSingle();
      if (legacy.error || !legacy.data) return null;
      return {
        ...legacy.data,
        rendered_hours: Number(legacy.data.rendered_hours),
        day_status: "regular",
      };
    }

    if (error) {
      console.error("Failed to check today's daily log:", error.message);
      return null;
    }
    if (!data) {
      return null;
    }
    return {
      ...data,
      rendered_hours: Number(data.rendered_hours),
      day_status: normalizeDayStatus(data.day_status),
    };
  },
);

export async function getTimelineSearchPageData(params: {
  currentUserId: string;
  query: string;
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
}): Promise<TimelineSearchPageData | null> {
  const { currentUserId, scope, memberId, tag } = params;
  const trimmedQuery = params.query.trim().slice(0, 100);
  const pattern = `%${escapeIlikePattern(trimmedQuery)}%`;

  const validMemberId = scope === "team" ? sanitizeMemberIdParam(memberId) : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentUserId;

  const supabase = await createServerSupabaseClient();

  let logsQuery = supabase
    .from("daily_logs")
    .select(
      "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary",
    )
    .ilike("summary", pattern)
    .order("log_date", { ascending: false })
    .limit(MAX_SEARCH_ROWS + 1);
  if (filteredUserId) {
    logsQuery = logsQuery.eq("user_id", filteredUserId);
  }

  let photosQuery = supabase
    .from("photos")
    .select(
      "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes, status, review_note",
    )
    .ilike("caption", pattern)
    .order("log_date", { ascending: false })
    .order("captured_hour", { ascending: true })
    .order("captured_at", { ascending: true })
    .limit(MAX_SEARCH_ROWS + 1);
  if (scope === "team") {
    photosQuery = photosQuery.eq("status", "approved");
  }
  if (filteredUserId) {
    photosQuery = photosQuery.eq("user_id", filteredUserId);
  }
  if (tag) {
    photosQuery = photosQuery.contains("tags", [tag]);
  }

  const [authState, queriedMembers, queriedHours, logsRes, photosRes] =
    await Promise.all([
      getAuthUserAndProfile(),
      scope === "team" ? getWorkspaceMembers() : Promise.resolve(null),
      getInternTotalRenderedHours(progressTargetUserId),
      tag ? Promise.resolve({ data: [], error: null }) : logsQuery,
      photosQuery,
    ]);

  const currentProfile = authState.profile;
  if (!currentProfile) {
    return null;
  }

  if (logsRes.error) {
    console.error("Failed searching daily logs:", logsRes.error.message);
  }
  if (photosRes.error) {
    console.error("Failed searching photos:", photosRes.error.message);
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
  const matchedMember = filteredUserId
    ? (memberById.get(filteredUserId) ?? null)
    : null;
  const activeMemberId =
    scope === "team" && matchedMember ? matchedMember.id : null;
  const progressSubject = matchedMember ?? selfMember;

  const totalRenderedAllTime =
    progressTargetUserId === progressSubject.id
      ? queriedHours
      : await getInternTotalRenderedHours(progressSubject.id);

  const progress = summarizeOjtProgress(
    totalRenderedAllTime,
    progressSubject.required_hours,
  );

  const rawLogs = (logsRes.data ?? []).slice(0, MAX_SEARCH_ROWS);
  const rawPhotos = (photosRes.data ?? []).slice(0, MAX_SEARCH_ROWS);
  const truncated =
    (logsRes.data?.length ?? 0) > MAX_SEARCH_ROWS ||
    (photosRes.data?.length ?? 0) > MAX_SEARCH_ROWS;

  const tagSet = new Set<string>();
  const thumbKeysToSign: string[] = [];
  const perDayCount = new Map<string, number>();

  for (const row of rawPhotos) {
    for (const t of row.tags) {
      tagSet.add(t);
    }
    const count = perDayCount.get(row.log_date) ?? 0;
    if (count < MAX_THUMBS_PER_DAY_CARD) {
      thumbKeysToSign.push(row.thumb_r2_key);
      perDayCount.set(row.log_date, count + 1);
    }
  }

  let signedThumbs: Record<string, string> = {};
  if (thumbKeysToSign.length > 0) {
    try {
      signedThumbs = await presignPhotoReadBatch(thumbKeysToSign);
    } catch (error) {
      console.error("Failed signing search result thumbnails:", error);
    }
  }

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  for (const row of rawLogs) {
    const existing = logsByDate.get(row.log_date) ?? [];
    existing.push({
      ...row,
      rendered_hours: Number(row.rendered_hours),
      authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
    });
    logsByDate.set(row.log_date, existing);
  }

  const photosByDate = new Map<string, TimelinePhotoItem[]>();
  for (const row of rawPhotos) {
    const existing = photosByDate.get(row.log_date) ?? [];
    existing.push({
      ...row,
      authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
      thumbUrl: signedThumbs[row.thumb_r2_key],
    });
    photosByDate.set(row.log_date, existing);
  }

  const allDates = [
    ...new Set([...logsByDate.keys(), ...photosByDate.keys()]),
  ].sort((a, b) => b.localeCompare(a));

  const days: DayBucketModel[] = allDates.map((date) => {
    const dayLogs = logsByDate.get(date) ?? [];
    const dayPhotos = (photosByDate.get(date) ?? []).sort((a, b) =>
      a.captured_at < b.captured_at ? -1 : a.captured_at > b.captured_at ? 1 : 0,
    );
    const renderedHours =
      Math.round(
        dayLogs.reduce((sum, item) => sum + Number(item.rendered_hours), 0) *
          100,
      ) / 100;
    return {
      date,
      logs: dayLogs,
      photos: dayPhotos,
      renderedHours,
      photoCount: dayPhotos.length,
    };
  });

  const totalHours =
    Math.round(days.reduce((sum, d) => sum + d.renderedHours, 0) * 100) / 100;

  return {
    activeMemberId,
    members,
    progress,
    progressOwnerName: progressSubject.full_name,
    progressOjtStartDate: progressSubject.ojt_start_date,
    availableTags: [...tagSet].sort((a, b) => a.localeCompare(b)),
    query: trimmedQuery,
    days,
    totalHours,
    totalPhotos: rawPhotos.length,
    totalLogs: rawLogs.length,
    truncated,
  };
}
