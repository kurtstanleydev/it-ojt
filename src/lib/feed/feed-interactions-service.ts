import "server-only";
import type {
  FeedCommentItem,
  FeedReactionSummary,
  FeedReactorItem,
} from "@/lib/feed/feed-types";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import type { FeedReactionType } from "@/types/database.types";

export function emptyReactionCounts(): Record<FeedReactionType, number> {
  return {
    like: 0,
    heart: 0,
    care: 0,
    laugh: 0,
    wow: 0,
    sad: 0,
    angry: 0,
  };
}

export function summarizeFeedReactions(
  rows: Array<{ user_id: string; reaction: FeedReactionType }>,
  viewerUserId: string,
  nameById: Map<string, string>,
): FeedReactionSummary {
  const counts = emptyReactionCounts();
  let viewerReaction: FeedReactionType | null = null;
  const reactors: FeedReactorItem[] = [];

  for (const row of rows) {
    if (!(row.reaction in counts)) continue;
    counts[row.reaction] += 1;
    if (row.user_id === viewerUserId) {
      viewerReaction = row.reaction;
    }
    reactors.push({
      user_id: row.user_id,
      authorName: nameById.get(row.user_id) ?? "Intern",
      reaction: row.reaction,
    });
  }

  reactors.sort((a, b) => {
    if (a.user_id === viewerUserId) return -1;
    if (b.user_id === viewerUserId) return 1;
    return a.authorName.localeCompare(b.authorName);
  });

  return {
    counts,
    totalCount: rows.length,
    viewerReaction,
    reactors,
  };
}

async function reloadPostReactions(
  postId: string,
  viewerUserId: string,
): Promise<
  | { ok: true; reactions: FeedReactionSummary }
  | { ok: false; status: 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const [listRes, members] = await Promise.all([
    supabase
      .from("feed_reactions")
      .select("user_id, reaction")
      .eq("post_id", postId),
    getWorkspaceMembers(),
  ]);

  if (listRes.error) {
    return { ok: false, status: 500, error: "Unable to reload reactions." };
  }

  const nameById = new Map(members.map((m) => [m.id, m.full_name]));
  return {
    ok: true,
    reactions: summarizeFeedReactions(
      listRes.data ?? [],
      viewerUserId,
      nameById,
    ),
  };
}

export async function toggleFeedReactionRecord(
  userId: string,
  postId: string,
  reaction: FeedReactionType,
): Promise<
  | { ok: true; reactions: FeedReactionSummary }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();

  const { data: existing, error: fetchError } = await supabase
    .from("feed_reactions")
    .select("reaction")
    .eq("post_id", postId)
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchError) {
    console.error("Failed reading existing reaction:", fetchError.message);
    return { ok: false, status: 500, error: "Unable to update reaction." };
  }

  if (existing && existing.reaction === reaction) {
    const { error: delError } = await supabase
      .from("feed_reactions")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (delError) {
      return { ok: false, status: 500, error: "Unable to remove reaction." };
    }
  } else {
    const { error: upsertError } = await supabase
      .from("feed_reactions")
      .upsert(
        { post_id: postId, user_id: userId, reaction },
        { onConflict: "post_id,user_id" },
      );
    if (upsertError) {
      const status =
        upsertError.code === "23503" || upsertError.code === "42501"
          ? 404
          : 500;
      return {
        ok: false,
        status,
        error: status === 404 ? "Post not found." : "Unable to save reaction.",
      };
    }
  }

  return reloadPostReactions(postId, userId);
}

export async function removeFeedReactionRecord(
  userId: string,
  postId: string,
): Promise<
  | { ok: true; reactions: FeedReactionSummary }
  | { ok: false; status: 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { error: delError } = await supabase
    .from("feed_reactions")
    .delete()
    .eq("post_id", postId)
    .eq("user_id", userId);

  if (delError) {
    console.error("Failed removing reaction:", delError.message);
    return { ok: false, status: 500, error: "Unable to remove reaction." };
  }

  return reloadPostReactions(postId, userId);
}

export async function createFeedCommentRecord(
  userId: string,
  authorName: string,
  postId: string,
  body: string,
): Promise<
  | { ok: true; comment: FeedCommentItem }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("feed_comments")
    .insert({ post_id: postId, user_id: userId, body })
    .select("id, post_id, user_id, body, created_at, edited_at")
    .single();

  if (error || !data) {
    const status =
      error?.code === "23503" || error?.code === "42501" ? 404 : 500;
    return {
      ok: false,
      status,
      error: status === 404 ? "Post not found." : "Unable to post comment.",
    };
  }

  return {
    ok: true,
    comment: {
      ...data,
      authorName,
    },
  };
}

export async function updateFeedCommentRecord(
  userId: string,
  authorName: string,
  commentId: string,
  body: string,
): Promise<
  | { ok: true; comment: FeedCommentItem }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const editedAt = new Date().toISOString();

  const { data, error } = await supabase
    .from("feed_comments")
    .update({ body, edited_at: editedAt })
    .eq("id", commentId)
    .eq("user_id", userId)
    .select("id, post_id, user_id, body, created_at, edited_at")
    .maybeSingle();

  if (error) {
    console.error("Failed updating feed comment:", error.message);
    return { ok: false, status: 500, error: "Unable to update comment." };
  }

  if (!data) {
    return {
      ok: false,
      status: 404,
      error: "Comment not found or you do not have permission to edit it.",
    };
  }

  return {
    ok: true,
    comment: {
      ...data,
      authorName,
    },
  };
}

export async function deleteFeedCommentRecord(
  commentId: string,
): Promise<
  | { ok: true; deletedId: string }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("feed_comments")
    .delete()
    .eq("id", commentId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, status: 500, error: "Unable to delete comment." };
  }
  if (!data) {
    return {
      ok: false,
      status: 404,
      error: "Comment not found or you do not have permission to delete it.",
    };
  }
  return { ok: true, deletedId: data.id };
}
