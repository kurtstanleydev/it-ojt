import "server-only";
import { isOjtTrackedUser } from "@/lib/auth/modules";
import {
  FEED_POST_SELECT,
  hydrateFeedPosts,
  type RawFeedPostRow,
} from "@/lib/feed/feed-queries";
import type { FeedPostItem } from "@/lib/feed/feed-types";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  computeOjtPaceProjection,
  getOjtWeekNumber,
  getTodayInManila,
} from "@/lib/time";
import {
  summarizeOjtProgress,
  type OjtProgressSummary,
} from "@/lib/timeline/grouping";
import {
  getInternHoursMetrics,
  getWorkspaceMembers,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/queries";

const MAX_PROFILE_POSTS = 30;
const MAX_PROFILE_DOCS = 36;

export interface ProfileDocPhotoItem {
  id: string;
  log_date: string;
  captured_at: string;
  caption: string;
  tags: string[];
  thumbUrl?: string;
}

export interface MemberProfilePageData {
  member: WorkspaceMemberSummary;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  loggedDaysCount: number;
  approvedDocsCount: number;
  feedPostsCount: number;
  posts: FeedPostItem[];
  recentDocs: ProfileDocPhotoItem[];
}

export async function getMemberProfilePageData(params: {
  targetUserId: string;
  viewerUserId: string;
  includeTimeline?: boolean;
  includeFeed?: boolean;
}): Promise<MemberProfilePageData | null> {
  const {
    targetUserId,
    viewerUserId,
    includeTimeline = true,
    includeFeed = true,
  } = params;
  const supabase = await createServerSupabaseClient();
  const emptyRows = Promise.resolve({ data: [] as never[], count: 0, error: null });

  const members = await getWorkspaceMembers();
  const member = members.find((m) => m.id === targetUserId);
  if (!member) {
    return null;
  }

  const loadTimeline =
    includeTimeline && isOjtTrackedUser(member.role, member.enabled_modules);

  const [
    hoursMetrics,
    docsCountRes,
    postsCountRes,
    rawPostsRes,
    rawDocsRes,
  ] = await Promise.all([
    loadTimeline
      ? getInternHoursMetrics(targetUserId)
      : Promise.resolve({ totalRendered: 0, loggedDays: [] }),
    loadTimeline
      ? supabase
          .from("photos")
          .select("id", { count: "exact", head: true })
          .eq("user_id", targetUserId)
          .eq("status", "approved")
      : emptyRows,
    includeFeed
      ? supabase
          .from("feed_posts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", targetUserId)
      : emptyRows,
    includeFeed
      ? supabase
          .from("feed_posts")
          .select(FEED_POST_SELECT)
          .eq("user_id", targetUserId)
          .order("is_pinned", { ascending: false })
          .order("posted_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(MAX_PROFILE_POSTS)
      : emptyRows,
    loadTimeline
      ? supabase
          .from("photos")
          .select("id, log_date, captured_at, caption, tags, thumb_r2_key")
          .eq("user_id", targetUserId)
          .eq("status", "approved")
          .order("log_date", { ascending: false })
          .order("captured_at", { ascending: false })
          .limit(MAX_PROFILE_DOCS)
      : emptyRows,
  ]);

  const rawPosts = (rawPostsRes.data ?? []) as RawFeedPostRow[];
  const rawDocs = rawDocsRes.data ?? [];
  const docThumbKeys = rawDocs.map((row) => row.thumb_r2_key);

  const [hydratedFeed, signedDocThumbs] = await Promise.all([
    rawPosts.length > 0
      ? hydrateFeedPosts(rawPosts, viewerUserId, members)
      : Promise.resolve({ posts: [] as FeedPostItem[], signedMap: {} }),
    docThumbKeys.length > 0
      ? presignPhotoReadBatch(docThumbKeys).catch((error) => {
          console.error("Failed signing profile doc thumbnails:", error);
          return {} as Record<string, string>;
        })
      : Promise.resolve({} as Record<string, string>),
  ]);

  const recentDocs: ProfileDocPhotoItem[] = rawDocs.map((row) => ({
    id: row.id,
    log_date: row.log_date,
    captured_at: row.captured_at,
    caption: row.caption,
    tags: row.tags,
    thumbUrl: signedDocThumbs[row.thumb_r2_key],
  }));

  const todayManila = getTodayInManila();
  const baseProgress = summarizeOjtProgress(
    hoursMetrics.totalRendered,
    member.required_hours,
  );
  const progress = summarizeOjtProgress(
    hoursMetrics.totalRendered,
    member.required_hours,
    computeOjtPaceProjection({
      loggedDays: hoursMetrics.loggedDays,
      remainingHours: baseProgress.remainingHours,
      todayManila,
    }),
  );
  const currentOjtWeek = getOjtWeekNumber(member.ojt_start_date, todayManila);

  return {
    member,
    progress,
    currentOjtWeek,
    loggedDaysCount: hoursMetrics.loggedDays.length,
    approvedDocsCount: docsCountRes.count ?? 0,
    feedPostsCount: postsCountRes.count ?? 0,
    posts: hydratedFeed.posts,
    recentDocs,
  };
}
