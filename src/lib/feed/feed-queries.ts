import "server-only";
import { summarizeFeedReactions } from "@/lib/feed/feed-interactions-service";
import type {
  FeedCommentItem,
  FeedContributorSummary,
  FeedMediaItem,
  FeedPageData,
  FeedPostItem,
  FeedRecentPhotoItem,
  FeedSidebarData,
} from "@/lib/feed/feed-types";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getWorkspaceMembers,
  type WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import type {
  FeedPostVisibility,
  FeedReactionType,
} from "@/types/database.types";

export const FEED_PAGE_SIZE = 20;
const MAX_PINNED_POSTS = 10;
const RECENT_SIDEBAR_PHOTOS = 9;

export interface RawFeedPostRow {
  id: string;
  user_id: string;
  body: string;
  visibility: FeedPostVisibility;
  posted_at: string;
  edited_at: string | null;
  is_pinned: boolean;
  created_at: string;
}

export const FEED_POST_SELECT =
  "id, user_id, body, visibility, posted_at, edited_at, is_pinned, created_at";

export async function hydrateFeedPosts(
  rows: RawFeedPostRow[],
  currentUserId: string,
  members: WorkspaceMemberSummary[],
  extraKeysToSign: string[] = [],
): Promise<{ posts: FeedPostItem[]; signedMap: Record<string, string> }> {
  const supabase = await createServerSupabaseClient();
  const postIds = rows.map((p) => p.id);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const nameById = new Map(members.map((m) => [m.id, m.full_name]));

  const [mediaRes, reactionsRes, commentsRes] =
    postIds.length > 0
      ? await Promise.all([
          supabase
            .from("feed_post_media")
            .select(
              "id, post_id, r2_key, thumb_r2_key, width, height, size_bytes, sort_order",
            )
            .in("post_id", postIds)
            .order("sort_order", { ascending: true }),
          supabase
            .from("feed_reactions")
            .select("post_id, user_id, reaction")
            .in("post_id", postIds),
          supabase
            .from("feed_comments")
            .select(
              "id, post_id, user_id, parent_comment_id, reply_to_user_id, body, created_at, edited_at",
            )
            .in("post_id", postIds)
            .order("created_at", { ascending: true }),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
          { data: [], error: null },
        ];

  type RawCommentRow = {
    id: string;
    post_id: string;
    user_id: string;
    parent_comment_id: string | null;
    reply_to_user_id: string | null;
    body: string;
    created_at: string;
    edited_at: string | null;
  };

  let rawComments: RawCommentRow[] = (commentsRes.data ?? []) as RawCommentRow[];
  if (commentsRes.error?.code === "42703" && postIds.length > 0) {
    // Zero-downtime rollout fallback if reply columns are not yet migrated.
    const fallback = await supabase
      .from("feed_comments")
      .select("id, post_id, user_id, body, created_at, edited_at")
      .in("post_id", postIds)
      .order("created_at", { ascending: true });
    rawComments = (fallback.data ?? []).map((row) => ({
      ...row,
      parent_comment_id: null,
      reply_to_user_id: null,
    }));
  }

  const rawMedia = mediaRes.data ?? [];
  // Sign thumbnails only on SSR/pagination; FeedPhotoLightbox lazily signs
  // full-resolution URLs via POST /api/media/sign (source: "feed") on open.
  const uniqueKeys = Array.from(
    new Set([...rawMedia.map((m) => m.thumb_r2_key), ...extraKeysToSign]),
  );

  let signedMap: Record<string, string> = {};
  if (uniqueKeys.length > 0) {
    try {
      signedMap = await presignPhotoReadBatch(uniqueKeys);
    } catch (error) {
      console.error("Failed to sign feed media URLs:", error);
    }
  }

  const mediaByPost = new Map<string, FeedMediaItem[]>();
  for (const row of rawMedia) {
    const list = mediaByPost.get(row.post_id) ?? [];
    list.push({
      id: row.id,
      width: row.width,
      height: row.height,
      size_bytes: row.size_bytes,
      sort_order: row.sort_order,
      thumbUrl: signedMap[row.thumb_r2_key],
    });
    mediaByPost.set(row.post_id, list);
  }

  const reactionsByPost = new Map<
    string,
    Array<{ user_id: string; reaction: FeedReactionType }>
  >();
  for (const row of reactionsRes.data ?? []) {
    const list = reactionsByPost.get(row.post_id) ?? [];
    list.push({ user_id: row.user_id, reaction: row.reaction });
    reactionsByPost.set(row.post_id, list);
  }

  const commentsByPost = new Map<string, FeedCommentItem[]>();
  for (const row of rawComments) {
    const list = commentsByPost.get(row.post_id) ?? [];
    list.push({
      id: row.id,
      post_id: row.post_id,
      user_id: row.user_id,
      parent_comment_id: row.parent_comment_id,
      reply_to_user_id: row.reply_to_user_id,
      replyToAuthorName: row.reply_to_user_id
        ? (nameById.get(row.reply_to_user_id) ?? "Teammate")
        : null,
      authorName: nameById.get(row.user_id) ?? "Intern",
      authorAvatarUrl: memberById.get(row.user_id)?.avatar_url ?? null,
      body: row.body,
      created_at: row.created_at,
      edited_at: row.edited_at,
    });
    commentsByPost.set(row.post_id, list);
  }

  const posts: FeedPostItem[] = rows.map((row) => {
    const author = memberById.get(row.user_id);
    return {
      id: row.id,
      user_id: row.user_id,
      authorName: author?.full_name ?? "Intern",
      authorAvatarUrl: author?.avatar_url ?? null,
      authorRole: author?.role ?? "member",
      body: row.body,
      visibility: row.visibility,
      posted_at: row.posted_at,
      edited_at: row.edited_at,
      is_pinned: row.is_pinned,
      created_at: row.created_at,
      media: mediaByPost.get(row.id) ?? [],
      reactions: summarizeFeedReactions(
        reactionsByPost.get(row.id) ?? [],
        currentUserId,
        nameById,
      ),
      comments: commentsByPost.get(row.id) ?? [],
    };
  });

  return { posts, signedMap };
}

export async function getFeedPageData(params: {
  currentUserId: string;
  cursor?: string | null;
  limit?: number;
  includeSidebar?: boolean;
}): Promise<FeedPageData> {
  const {
    currentUserId,
    cursor = null,
    limit = FEED_PAGE_SIZE,
    includeSidebar = false,
  } = params;
  const safeLimit = Math.min(40, Math.max(1, limit));
  const supabase = await createServerSupabaseClient();

  let unpinnedQuery = supabase
    .from("feed_posts")
    .select(FEED_POST_SELECT)
    .eq("is_pinned", false)
    .order("posted_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(safeLimit + 1);

  if (cursor) {
    const pipeIdx = cursor.indexOf("|");
    if (pipeIdx > 0) {
      const ts = cursor.slice(0, pipeIdx);
      const cursorId = cursor.slice(pipeIdx + 1);
      const validUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          cursorId,
        );
      if (!Number.isNaN(Date.parse(ts)) && validUuid) {
        unpinnedQuery = unpinnedQuery.or(
          `posted_at.lt.${ts},and(posted_at.eq.${ts},id.lt.${cursorId})`,
        );
      }
    } else if (!Number.isNaN(Date.parse(cursor))) {
      unpinnedQuery = unpinnedQuery.lt("posted_at", cursor);
    }
  }

  const pinnedQuery = !cursor
    ? supabase
        .from("feed_posts")
        .select(FEED_POST_SELECT)
        .eq("is_pinned", true)
        .order("posted_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(MAX_PINNED_POSTS)
    : Promise.resolve({ data: [] as RawFeedPostRow[], error: null });

  // Run posts + members + sidebar metadata in one parallel wave (zero waterfall).
  const [
    pinnedRes,
    unpinnedRes,
    members,
    sidebarMetaRes,
    sidebarRecentMediaRes,
    sidebarPhotoCountRes,
  ] = await Promise.all([
    pinnedQuery,
    unpinnedQuery,
    getWorkspaceMembers(),
    includeSidebar
      ? supabase
          .from("feed_posts")
          .select("id, user_id, visibility, posted_at")
          .order("posted_at", { ascending: false })
          .limit(500)
      : Promise.resolve(null),
    includeSidebar
      ? supabase
          .from("feed_post_media")
          .select("id, post_id, user_id, r2_key, thumb_r2_key, created_at")
          .order("created_at", { ascending: false })
          .limit(RECENT_SIDEBAR_PHOTOS)
      : Promise.resolve(null),
    includeSidebar
      ? supabase
          .from("feed_post_media")
          .select("id", { count: "exact", head: true })
      : Promise.resolve(null),
  ]);

  if (unpinnedRes.error) {
    console.error("Failed to fetch feed posts:", unpinnedRes.error.message);
    return { posts: [], nextCursor: null };
  }

  const pinnedRows = (pinnedRes.data ?? []) as RawFeedPostRow[];
  const rawUnpinned = (unpinnedRes.data ?? []) as RawFeedPostRow[];
  const hasMore = rawUnpinned.length > safeLimit;
  const pageUnpinned = hasMore ? rawUnpinned.slice(0, safeLimit) : rawUnpinned;
  const lastRow = pageUnpinned[pageUnpinned.length - 1];
  const nextCursor =
    hasMore && lastRow ? `${lastRow.posted_at}|${lastRow.id}` : null;

  const rawRecentMedia = sidebarRecentMediaRes?.data ?? [];
  const sidebarKeys = rawRecentMedia.map((m) => m.thumb_r2_key);

  // Single batched signed URL round-trip covering both posts and sidebar photos.
  const { posts, signedMap } = await hydrateFeedPosts(
    [...pinnedRows, ...pageUnpinned],
    currentUserId,
    members,
    sidebarKeys,
  );

  let sidebar: FeedSidebarData | undefined;
  if (includeSidebar) {
    const postMeta = sidebarMetaRes?.data ?? [];
    const countsByUser = new Map<string, number>();
    const postDateById = new Map<string, string>();
    let privatePosts = 0;

    for (const row of postMeta) {
      countsByUser.set(row.user_id, (countsByUser.get(row.user_id) ?? 0) + 1);
      postDateById.set(row.id, row.posted_at);
      if (row.visibility !== "team") privatePosts += 1;
    }

    const contributors: FeedContributorSummary[] = members
      .map((m) => ({
        id: m.id,
        fullName: m.full_name,
        avatarUrl: m.avatar_url ?? null,
        role: m.role,
        postCount: countsByUser.get(m.id) ?? 0,
      }))
      .sort(
        (a, b) =>
          b.postCount - a.postCount || a.fullName.localeCompare(b.fullName),
      );

    const nameById = new Map(members.map((m) => [m.id, m.full_name]));
    const recentPhotos: FeedRecentPhotoItem[] = rawRecentMedia.map((row) => ({
      mediaId: row.id,
      postId: row.post_id,
      authorName: nameById.get(row.user_id) ?? "Intern",
      postedAt: postDateById.get(row.post_id) ?? row.created_at,
      thumbUrl: signedMap[row.thumb_r2_key],
    }));

    sidebar = {
      totalPosts: postMeta.length,
      privatePosts,
      totalPhotos: sidebarPhotoCountRes?.count ?? rawRecentMedia.length,
      contributors,
      recentPhotos,
    };
  }

  return { posts, nextCursor, sidebar };
}
