import "server-only";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  groupMonthFolders,
  summarizeOjtProgress,
  type MonthFolderSummary,
  type OjtProgressSummary,
} from "@/lib/timeline/grouping";
import {
  getInternTotalRenderedHours,
  getWorkspaceMembers,
  sanitizeMemberIdParam,
  type TimelineScope,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/queries";

const POSTGREST_PAGE_SIZE = 1000;

export interface MonthFoldersPageData {
  activeMemberId: string | null;
  members: WorkspaceMemberSummary[];
  progress: OjtProgressSummary;
  progressOwnerName: string;
  progressOjtStartDate: string | null;
  availableTags: string[];
  folders: MonthFolderSummary[];
  totalHours: number;
  totalPhotos: number;
}

async function fetchAllPages<T>(
  fetchPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  errorContext: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += POSTGREST_PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + POSTGREST_PAGE_SIZE - 1);
    if (error) {
      console.error(`${errorContext}:`, error.message);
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

export async function getMonthFoldersPageData(params: {
  currentUserId: string;
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
}): Promise<MonthFoldersPageData | null> {
  const { currentUserId, scope, memberId, tag } = params;
  const validMemberId = scope === "team" ? sanitizeMemberIdParam(memberId) : null;
  const filteredUserId = scope === "mine" ? currentUserId : validMemberId;
  const progressTargetUserId = filteredUserId ?? currentUserId;

  const supabase = await createServerSupabaseClient();

  const fetchLogs = tag
    ? Promise.resolve(
        [] as Array<{
          log_date: string;
          rendered_hours: number;
          summary: string;
        }>,
      )
    : fetchAllPages(
        (from, to) => {
          let query = supabase
            .from("daily_logs")
            .select("log_date, rendered_hours, summary")
            .order("log_date", { ascending: false })
            .range(from, to);
          if (filteredUserId) {
            query = query.eq("user_id", filteredUserId);
          } else {
            query = query.order("id", { ascending: true });
          }
          return query;
        },
        "Failed fetching folder daily logs",
      );

  const fetchPhotos = fetchAllPages(
    (from, to) => {
      let query = supabase
        .from("photos")
        .select("log_date, thumb_r2_key, caption, tags, status")
        .order("log_date", { ascending: false })
        .order("captured_at", { ascending: false })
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
    "Failed fetching folder photos",
  );

  const fetchAllTags = tag
    ? fetchAllPages(
        (from, to) => {
          let query = supabase
            .from("photos")
            .select("tags")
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
        "Failed fetching folder tags",
      )
    : Promise.resolve([] as Array<{ tags: string[] }>);

  const [authState, queriedMembers, queriedHours, logRows, photoRows, tagRows] =
    await Promise.all([
      getAuthUserAndProfile(),
      scope === "team" ? getWorkspaceMembers() : Promise.resolve(null),
      getInternTotalRenderedHours(progressTargetUserId),
      fetchLogs,
      fetchPhotos,
      fetchAllTags,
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

  const tagSet = new Set<string>();
  for (const row of tagRows) {
    for (const t of row.tags) {
      tagSet.add(t);
    }
  }
  for (const row of photoRows) {
    for (const t of row.tags) {
      tagSet.add(t);
    }
  }

  const rawFolders = groupMonthFolders(logRows, photoRows, 3);
  const previewKeys = rawFolders.flatMap((folder) => folder.previewThumbKeys);

  let signedMap: Record<string, string> = {};
  if (previewKeys.length > 0) {
    try {
      signedMap = await presignPhotoReadBatch(previewKeys);
    } catch (error) {
      console.error("Failed signing month folder previews:", error);
    }
  }

  const folders: MonthFolderSummary[] = rawFolders.map((folder) => ({
    ...folder,
    previewThumbUrls: folder.previewThumbKeys
      .map((key) => signedMap[key])
      .filter((url): url is string => Boolean(url)),
  }));

  const totalHours =
    Math.round(folders.reduce((sum, f) => sum + f.renderedHours, 0) * 100) / 100;
  const totalPhotos = folders.reduce((sum, f) => sum + f.photoCount, 0);

  return {
    activeMemberId,
    members,
    progress,
    progressOwnerName: progressSubject.full_name,
    progressOjtStartDate: progressSubject.ojt_start_date,
    availableTags: [...tagSet].sort((a, b) => a.localeCompare(b)),
    folders,
    totalHours,
    totalPhotos,
  };
}
