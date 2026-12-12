import type { FeedCommentItem } from "@/lib/feed/feed-types";

export interface FeedCommentThread {
  root: FeedCommentItem;
  replies: FeedCommentItem[];
}

/**
 * Single-pass O(N) grouping of flat chronological comments into Facebook-style
 * 2-level threads (top-level roots + flat replies ordered chronologically).
 * Orphaned replies (e.g. if parent is missing) degrade gracefully to roots.
 */
export function groupFeedCommentsIntoThreads(
  comments: FeedCommentItem[],
): FeedCommentThread[] {
  const roots: FeedCommentItem[] = [];
  const rootIds = new Set<string>();
  const pendingReplies: FeedCommentItem[] = [];

  for (const comment of comments) {
    if (!comment.parent_comment_id) {
      roots.push(comment);
      rootIds.add(comment.id);
    } else {
      pendingReplies.push(comment);
    }
  }

  const repliesByParent = new Map<string, FeedCommentItem[]>();
  const orphanRoots: FeedCommentItem[] = [];

  for (const reply of pendingReplies) {
    const parentId = reply.parent_comment_id;
    if (parentId && rootIds.has(parentId)) {
      const list = repliesByParent.get(parentId) ?? [];
      list.push(reply);
      repliesByParent.set(parentId, list);
    } else {
      orphanRoots.push(reply);
    }
  }

  const threads: FeedCommentThread[] = roots.map((root) => ({
    root,
    replies: repliesByParent.get(root.id) ?? [],
  }));

  for (const orphan of orphanRoots) {
    threads.push({ root: orphan, replies: [] });
  }

  return threads;
}

/**
 * Removes a deleted comment and any child replies that cascaded in PostgreSQL.
 */
export function removeCommentAndReplies(
  comments: FeedCommentItem[],
  deletedCommentId: string,
): FeedCommentItem[] {
  return comments.filter(
    (c) => c.id !== deletedCommentId && c.parent_comment_id !== deletedCommentId,
  );
}

/**
 * Returns the short first name for compact @mention tags in nested replies.
 */
export function getReplyFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0];
  return first && first.length > 0 ? first : "Teammate";
}
