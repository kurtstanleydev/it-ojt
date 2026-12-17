import "server-only";
import { emptyReactionCounts } from "@/lib/feed/feed-interactions-service";
import {
  FEED_POST_SELECT,
  hydrateFeedPosts,
  type RawFeedPostRow,
} from "@/lib/feed/feed-queries";
import type { FeedMediaItem, FeedPostItem } from "@/lib/feed/feed-types";
import { deleteR2Objects } from "@/lib/r2/delete";
import { arePairedFeedKeys } from "@/lib/r2/keys";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import {
  MAX_FEED_MEDIA_PER_POST,
  type CreateFeedPostInput,
  type UpdateFeedPostInput,
} from "@/lib/validators/feed";
import { invalidateStorageUsageCache } from "@/lib/workspace/storage-usage";
import type { FeedPostVisibility, ProfileRole } from "@/types/database.types";

export { FEED_PAGE_SIZE, getFeedPageData } from "@/lib/feed/feed-queries";
export type {
  FeedCommentItem,
  FeedContributorSummary,
  FeedMediaItem,
  FeedPageData,
  FeedPostItem,
  FeedReactionSummary,
  FeedReactorItem,
  FeedRecentPhotoItem,
  FeedSidebarData,
} from "@/lib/feed/feed-types";

export async function createFeedPostRecord(
  userId: string,
  authorName: string,
  authorRole: ProfileRole,
  input: CreateFeedPostInput,
  authorAvatarUrl: string | null = null,
): Promise<
  | { ok: true; post: FeedPostItem }
  | { ok: false; status: 403 | 409 | 500; error: string }
> {
  for (const item of input.media) {
    if (!arePairedFeedKeys(userId, item.r2Key, item.thumbR2Key)) {
      return {
        ok: false,
        status: 403,
        error: "Uploaded feed media keys do not match your account.",
      };
    }
  }

  const supabase = await createServerSupabaseClient();
  const postedAt = input.postedAt ?? new Date().toISOString();

  const { data: postRow, error: postError } = await supabase
    .from("feed_posts")
    .insert({
      user_id: userId,
      body: input.body,
      visibility: input.visibility,
      posted_at: postedAt,
    })
    .select(FEED_POST_SELECT)
    .single();

  if (postError || !postRow) {
    console.error("Failed to create feed post:", postError?.message);
    return { ok: false, status: 500, error: "Unable to publish post right now." };
  }

  let mediaItems: FeedMediaItem[] = [];
  if (input.media.length > 0) {
    const { data: mediaRows, error: mediaError } = await supabase
      .from("feed_post_media")
      .insert(
        input.media.map((m, idx) => ({
          post_id: postRow.id,
          user_id: userId,
          r2_key: m.r2Key,
          thumb_r2_key: m.thumbR2Key,
          width: m.width ?? null,
          height: m.height ?? null,
          size_bytes: m.sizeBytes,
          mime_type: m.mimeType,
          sort_order: idx,
        })),
      )
      .select(
        "id, r2_key, thumb_r2_key, width, height, size_bytes, sort_order",
      )
      .order("sort_order", { ascending: true });

    if (mediaError || !mediaRows) {
      console.error("Failed to attach feed media:", mediaError?.message);
      await supabase.from("feed_posts").delete().eq("id", postRow.id);
      if (mediaError?.code === "23505") {
        return {
          ok: false,
          status: 409,
          error: "One or more uploaded photos were already attached to another post.",
        };
      }
      const allKeys = input.media.flatMap((m) => [m.r2Key, m.thumbR2Key]);
      const cleanup = await deleteR2Objects(allKeys).catch((err) => {
        console.error("Failed cleaning up feed media after insert error:", err);
        return null;
      });
      if (cleanup && cleanup.errors.length > 0) {
        console.error("Partial feed media cleanup error:", cleanup.errors);
      }
      return {
        ok: false,
        status: 500,
        error: "Unable to attach photos to post. Please retry.",
      };
    }

    const keys = mediaRows.flatMap((row) => [row.thumb_r2_key, row.r2_key]);
    const signed = await presignPhotoReadBatch(keys).catch(
      () => ({}) as Record<string, string>,
    );
    mediaItems = mediaRows.map((row) => ({
      id: row.id,
      width: row.width,
      height: row.height,
      size_bytes: row.size_bytes,
      sort_order: row.sort_order,
      thumbUrl: signed[row.thumb_r2_key],
      fullUrl: signed[row.r2_key],
    }));
    invalidateStorageUsageCache();
  }

  return {
    ok: true,
    post: {
      id: postRow.id,
      user_id: postRow.user_id,
      authorName,
      authorAvatarUrl,
      authorRole,
      body: postRow.body,
      visibility: postRow.visibility,
      posted_at: postRow.posted_at,
      edited_at: postRow.edited_at,
      is_pinned: postRow.is_pinned,
      created_at: postRow.created_at,
      media: mediaItems,
      reactions: {
        counts: emptyReactionCounts(),
        totalCount: 0,
        viewerReaction: null,
        reactors: [],
      },
      comments: [],
    },
  };
}

export async function updateFeedPostRecord(
  userId: string,
  isAdmin: boolean,
  postId: string,
  input: UpdateFeedPostInput,
): Promise<
  | { ok: true; post: FeedPostItem }
  | { ok: false; status: 400 | 403 | 404 | 409 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("feed_posts")
    .select(FEED_POST_SELECT)
    .eq("id", postId)
    .maybeSingle();

  if (fetchError) {
    console.error("Failed loading post for update:", fetchError.message);
    return { ok: false, status: 500, error: "Unable to load post." };
  }
  if (!existing) {
    return { ok: false, status: 404, error: "Post not found." };
  }

  const isOwner = existing.user_id === userId;
  const hasContentChanges =
    input.body !== undefined ||
    input.visibility !== undefined ||
    input.postedAt !== undefined ||
    (input.removeMediaIds?.length ?? 0) > 0 ||
    (input.addMedia?.length ?? 0) > 0;

  if (hasContentChanges && !isOwner) {
    return {
      ok: false,
      status: 403,
      error: "Only the post author can edit this post.",
    };
  }

  if (input.isPinned !== undefined && !isAdmin) {
    return {
      ok: false,
      status: 403,
      error: "Only workspace admins can pin or unpin posts.",
    };
  }

  const nextVisibility = input.visibility ?? existing.visibility;
  if (input.isPinned === true && nextVisibility === "only_me") {
    return {
      ok: false,
      status: 400,
      error: "Private Only-me posts cannot be pinned.",
    };
  }

  const addMedia = input.addMedia ?? [];
  for (const item of addMedia) {
    if (!arePairedFeedKeys(userId, item.r2Key, item.thumbR2Key)) {
      return {
        ok: false,
        status: 403,
        error: "Uploaded feed media keys do not match your account.",
      };
    }
  }

  const removeIds = input.removeMediaIds ?? [];
  const nextBody = input.body !== undefined ? input.body : existing.body;
  const needsMediaLookup =
    removeIds.length > 0 || addMedia.length > 0 || nextBody.trim().length === 0;

  let mediaRows: Array<{
    id: string;
    r2_key: string;
    thumb_r2_key: string;
    sort_order: number;
  }> = [];
  if (needsMediaLookup) {
    const { data: currentMedia } = await supabase
      .from("feed_post_media")
      .select("id, r2_key, thumb_r2_key, sort_order")
      .eq("post_id", postId)
      .order("sort_order", { ascending: true });
    mediaRows = currentMedia ?? [];
  }

  const removeSet = new Set(removeIds);
  const toRemove = mediaRows.filter((m) => removeSet.has(m.id));
  const remainingCount = mediaRows.length - toRemove.length;
  const nextMediaCount = remainingCount + addMedia.length;

  if (needsMediaLookup && nextMediaCount > MAX_FEED_MEDIA_PER_POST) {
    return {
      ok: false,
      status: 400,
      error: `Maximum of ${MAX_FEED_MEDIA_PER_POST} photos per post.`,
    };
  }

  if (nextBody.trim().length === 0 && nextMediaCount === 0) {
    return {
      ok: false,
      status: 400,
      error: "Post must have either text or at least one photo.",
    };
  }

  const updatePayload: {
    body?: string;
    visibility?: FeedPostVisibility;
    posted_at?: string;
    edited_at?: string;
    is_pinned?: boolean;
  } = {};

  if (input.body !== undefined) updatePayload.body = input.body;
  if (input.visibility !== undefined) updatePayload.visibility = input.visibility;
  if (input.postedAt !== undefined) updatePayload.posted_at = input.postedAt;
  if (input.isPinned !== undefined) updatePayload.is_pinned = input.isPinned;
  if (nextVisibility === "only_me") updatePayload.is_pinned = false;
  if (hasContentChanges) {
    updatePayload.edited_at = new Date().toISOString();
  }

  let updatedRow: RawFeedPostRow = existing;
  if (Object.keys(updatePayload).length > 0) {
    const { data, error: updateError } = await supabase
      .from("feed_posts")
      .update(updatePayload)
      .eq("id", postId)
      .select(FEED_POST_SELECT)
      .single();
    if (updateError || !data) {
      console.error("Failed updating feed post:", updateError?.message);
      return { ok: false, status: 500, error: "Unable to save changes." };
    }
    updatedRow = data;
  }

  // Insert new media BEFORE removing old media so a failed insert never leaves a textless post empty.
  if (addMedia.length > 0) {
    const maxSort = mediaRows.reduce(
      (max, row) => Math.max(max, row.sort_order),
      -1,
    );
    const { error: insertMediaError } = await supabase
      .from("feed_post_media")
      .insert(
        addMedia.map((m, idx) => ({
          post_id: postId,
          user_id: userId,
          r2_key: m.r2Key,
          thumb_r2_key: m.thumbR2Key,
          width: m.width ?? null,
          height: m.height ?? null,
          size_bytes: m.sizeBytes,
          mime_type: m.mimeType,
          sort_order: Math.min(19, maxSort + 1 + idx),
        })),
      );
    if (insertMediaError) {
      console.error(
        "Failed adding media during post edit:",
        insertMediaError.message,
      );
      if (insertMediaError.code === "23505") {
        return {
          ok: false,
          status: 409,
          error: "One or more uploaded photos are already attached.",
        };
      }
      const keysToClean = addMedia.flatMap((m) => [m.r2Key, m.thumbR2Key]);
      const cleanup = await deleteR2Objects(keysToClean).catch((err) => {
        console.error("Failed cleaning failed edit media:", err);
        return null;
      });
      if (cleanup && cleanup.errors.length > 0) {
        console.error("Partial failed edit media cleanup errors:", cleanup.errors);
      }
      return { ok: false, status: 500, error: "Unable to attach new photos." };
    }
  }

  if (toRemove.length > 0) {
    const { error: removeError } = await supabase
      .from("feed_post_media")
      .delete()
      .in(
        "id",
        toRemove.map((m) => m.id),
      )
      .eq("post_id", postId);
    if (removeError) {
      console.error("Failed removing feed post media:", removeError.message);
      return {
        ok: false,
        status: 500,
        error: "Unable to remove selected photos.",
      };
    }
    const keysToDelete = toRemove.flatMap((m) => [m.r2_key, m.thumb_r2_key]);
    const delRes = await deleteR2Objects(keysToDelete).catch((err) => {
      console.error(
        "Failed deleting removed feed media (cron will sweep):",
        err,
      );
      return null;
    });
    if (delRes && delRes.errors.length > 0) {
      console.error("Partial removed feed media cleanup errors:", delRes.errors);
    }
  }

  if (toRemove.length > 0 || addMedia.length > 0) {
    invalidateStorageUsageCache();
  }

  const members = await getWorkspaceMembers();
  const { posts } = await hydrateFeedPosts([updatedRow], userId, members);
  const hydrated = posts[0];
  if (!hydrated) {
    return { ok: false, status: 500, error: "Unable to reload updated post." };
  }

  return { ok: true, post: hydrated };
}

export async function deleteFeedPostRecord(
  postId: string,
): Promise<
  | { ok: true; deletedId: string }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();

  const { data: mediaRows } = await supabase
    .from("feed_post_media")
    .select("r2_key, thumb_r2_key")
    .eq("post_id", postId);

  const { data: deletedPost, error: deleteError } = await supabase
    .from("feed_posts")
    .delete()
    .eq("id", postId)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    console.error("Failed to delete feed post:", deleteError.message);
    return { ok: false, status: 500, error: "Unable to delete post right now." };
  }

  if (!deletedPost) {
    return {
      ok: false,
      status: 404,
      error: "Post not found or you do not have permission to delete it.",
    };
  }

  const keysToRemove = (mediaRows ?? []).flatMap((m) => [
    m.r2_key,
    m.thumb_r2_key,
  ]);
  if (keysToRemove.length > 0) {
    const delRes = await deleteR2Objects(keysToRemove).catch((err) => {
      console.error(
        "Failed cleaning feed media after delete (cron will sweep):",
        err,
      );
      return null;
    });
    if (delRes && delRes.errors.length > 0) {
      console.error("Partial feed delete media cleanup errors:", delRes.errors);
    }
    invalidateStorageUsageCache();
  }

  return { ok: true, deletedId: deletedPost.id };
}
