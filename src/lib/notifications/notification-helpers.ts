import { formatDayHeading } from "@/lib/timeline/grouping";
import type { FeedReactionType } from "@/types/database.types";

export type NotificationKind =
  | "pending_review"
  | "photo_rejected"
  | "photo_approved"
  | "feed_comment"
  | "feed_reaction"
  | "log_reminder"
  | "storage_warning";

export interface WorkspaceNotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
  createdAt: string;
  unread: boolean;
  actionable?: boolean;
}

export interface NotificationsPayload {
  items: WorkspaceNotificationItem[];
  unreadCount: number;
  readAt: string | null;
}

export interface NotificationAssemblyInput {
  isAdmin: boolean;
  canReview?: boolean;
  tracksOjtHours?: boolean;
  todayManila: string;
  readAt: string | null;
  pendingReviewCount: number;
  latestPendingAt: string | null;
  rejectedPhotos: Array<{
    log_date: string;
    review_note: string;
    reviewed_at: string | null;
    created_at: string;
  }>;
  approvedPhotos: Array<{
    log_date: string;
    reviewerName: string;
    reviewed_at: string;
  }>;
  feedComments: Array<{
    id: string;
    authorName: string;
    body: string;
    created_at: string;
  }>;
  feedReplies?: Array<{
    id: string;
    authorName: string;
    body: string;
    created_at: string;
  }>;
  feedReactions: Array<{
    post_id: string;
    authorName: string;
    reaction: FeedReactionType;
    created_at: string;
  }>;
  hasTodayLog: boolean;
  storagePercentUsed?: number | null;
}

const MAX_NOTIFICATION_ITEMS = 25;

const REACTION_VERB: Record<FeedReactionType, string> = {
  like: "liked",
  heart: "loved",
  care: "cared about",
  laugh: "laughed at",
  wow: "was amazed by",
  sad: "felt sad about",
  angry: "reacted angrily to",
};

function truncateSnippet(raw: string, maxLen = 72): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

function isTimestampUnread(createdAt: string, readAtMs: number | null): boolean {
  if (readAtMs === null) return true;
  const itemMs = Date.parse(createdAt);
  if (Number.isNaN(itemMs)) return false;
  return itemMs > readAtMs;
}

export function buildWorkspaceNotifications(
  input: NotificationAssemblyInput,
): NotificationsPayload {
  const readAtMs =
    input.readAt && !Number.isNaN(Date.parse(input.readAt))
      ? Date.parse(input.readAt)
      : null;

  const actionableItems: WorkspaceNotificationItem[] = [];
  const activityItems: WorkspaceNotificationItem[] = [];

  if (
    input.isAdmin &&
    typeof input.storagePercentUsed === "number" &&
    input.storagePercentUsed >= 80
  ) {
    const isCritical = input.storagePercentUsed >= 90;
    const todayStartIso = `${input.todayManila}T00:00:00.000+08:00`;
    const todayStartMs = Date.parse(todayStartIso);
    actionableItems.push({
      id: `storage-warning:${input.todayManila}:${isCritical ? "90" : "80"}`,
      kind: "storage_warning",
      title: isCritical
        ? `Storage almost full (${input.storagePercentUsed.toFixed(0)}%)`
        : `Storage at ${input.storagePercentUsed.toFixed(0)}% capacity`,
      detail: "Open Workspace Settings to prune old feed photos and protect official docs.",
      href: "/settings?tab=workspace",
      createdAt: new Date(todayStartMs).toISOString(),
      unread: readAtMs === null || readAtMs < todayStartMs,
      actionable: true,
    });
  }

  const canReview = input.canReview ?? input.isAdmin;
  const tracksOjtHours = input.tracksOjtHours ?? true;

  if (canReview && input.pendingReviewCount > 0 && input.latestPendingAt) {
    actionableItems.push({
      id: `pending-review:${input.latestPendingAt}`,
      kind: "pending_review",
      title: `${input.pendingReviewCount} photo${input.pendingReviewCount === 1 ? "" : "s"} waiting for approval`,
      detail: "Open the review queue to approve or request edits.",
      href: "/review",
      createdAt: input.latestPendingAt,
      unread: isTimestampUnread(input.latestPendingAt, readAtMs),
      actionable: true,
    });
  }

  // Group rejected photos by day so each day needing edits appears once.
  const rejectedByDay = new Map<
    string,
    { count: number; latestAt: string; note: string }
  >();
  for (const photo of input.rejectedPhotos) {
    const ts = photo.reviewed_at ?? photo.created_at;
    const existing = rejectedByDay.get(photo.log_date);
    if (existing) {
      existing.count += 1;
      if (Date.parse(ts) > Date.parse(existing.latestAt)) existing.latestAt = ts;
      if (!existing.note && photo.review_note.trim()) {
        existing.note = photo.review_note.trim();
      }
    } else {
      rejectedByDay.set(photo.log_date, {
        count: 1,
        latestAt: ts,
        note: photo.review_note.trim(),
      });
    }
  }

  for (const [logDate, group] of rejectedByDay.entries()) {
    actionableItems.push({
      id: `rejected:${logDate}:${group.latestAt}`,
      kind: "photo_rejected",
      title: `${group.count} photo${group.count === 1 ? "" : "s"} need${group.count === 1 ? "s" : ""} edits · ${formatDayHeading(logDate)}`,
      detail: group.note
        ? `Reviewer note: "${truncateSnippet(group.note)}"`
        : "Update details and resubmit for approval.",
      href: `/day/${logDate}?scope=mine`,
      createdAt: group.latestAt,
      unread: isTimestampUnread(group.latestAt, readAtMs),
      actionable: true,
    });
  }

  // Group recent approvals by day.
  const approvedByDay = new Map<
    string,
    { count: number; latestAt: string; reviewerName: string }
  >();
  for (const photo of input.approvedPhotos) {
    const existing = approvedByDay.get(photo.log_date);
    if (existing) {
      existing.count += 1;
      if (Date.parse(photo.reviewed_at) > Date.parse(existing.latestAt)) {
        existing.latestAt = photo.reviewed_at;
        existing.reviewerName = photo.reviewerName;
      }
    } else {
      approvedByDay.set(photo.log_date, {
        count: 1,
        latestAt: photo.reviewed_at,
        reviewerName: photo.reviewerName,
      });
    }
  }

  for (const [logDate, group] of approvedByDay.entries()) {
    activityItems.push({
      id: `approved:${logDate}:${group.latestAt}`,
      kind: "photo_approved",
      title: `${group.count} photo${group.count === 1 ? "" : "s"} approved · ${formatDayHeading(logDate)}`,
      detail: `Approved by ${group.reviewerName}`,
      href: `/day/${logDate}?scope=mine`,
      createdAt: group.latestAt,
      unread: isTimestampUnread(group.latestAt, readAtMs),
    });
  }

  const replyIds = new Set<string>();
  for (const reply of input.feedReplies ?? []) {
    if (replyIds.has(reply.id)) continue;
    replyIds.add(reply.id);
    activityItems.push({
      id: `comment:${reply.id}`,
      kind: "feed_comment",
      title: `${reply.authorName} replied to your comment`,
      detail: truncateSnippet(reply.body),
      href: "/feed",
      createdAt: reply.created_at,
      unread: isTimestampUnread(reply.created_at, readAtMs),
    });
  }

  for (const comment of input.feedComments) {
    if (replyIds.has(comment.id)) continue;
    activityItems.push({
      id: `comment:${comment.id}`,
      kind: "feed_comment",
      title: `${comment.authorName} commented on your post`,
      detail: truncateSnippet(comment.body),
      href: "/feed",
      createdAt: comment.created_at,
      unread: isTimestampUnread(comment.created_at, readAtMs),
    });
  }

  // Group reactions by post so multiple reactions collapse neatly.
  const reactionsByPost = new Map<
    string,
    {
      names: string[];
      latestReaction: FeedReactionType;
      latestAt: string;
    }
  >();
  for (const rx of input.feedReactions) {
    const existing = reactionsByPost.get(rx.post_id);
    if (existing) {
      if (!existing.names.includes(rx.authorName)) {
        existing.names.push(rx.authorName);
      }
      if (Date.parse(rx.created_at) > Date.parse(existing.latestAt)) {
        existing.latestAt = rx.created_at;
        existing.latestReaction = rx.reaction;
      }
    } else {
      reactionsByPost.set(rx.post_id, {
        names: [rx.authorName],
        latestReaction: rx.reaction,
        latestAt: rx.created_at,
      });
    }
  }

  for (const [postId, group] of reactionsByPost.entries()) {
    const first = group.names[0] ?? "A teammate";
    const othersCount = group.names.length - 1;
    const title =
      othersCount > 0
        ? `${first} and ${othersCount} other${othersCount === 1 ? "" : "s"} reacted to your post`
        : `${first} ${REACTION_VERB[group.latestReaction] ?? "reacted to"} your post`;
    activityItems.push({
      id: `reaction:${postId}:${group.latestAt}`,
      kind: "feed_reaction",
      title,
      detail: "View activity in Team Feed",
      href: "/feed",
      createdAt: group.latestAt,
      unread: isTimestampUnread(group.latestAt, readAtMs),
    });
  }

  if (tracksOjtHours && !input.hasTodayLog) {
    const todayStartIso = `${input.todayManila}T00:00:00.000+08:00`;
    const todayStartMs = Date.parse(todayStartIso);
    const reminderUnread = readAtMs === null || readAtMs < todayStartMs;
    activityItems.push({
      id: `log-reminder:${input.todayManila}`,
      kind: "log_reminder",
      title: "Log today's shift hours",
      detail: `No DTR entry recorded yet for ${formatDayHeading(input.todayManila)}.`,
      href: `/day/${input.todayManila}`,
      createdAt: new Date(todayStartMs).toISOString(),
      unread: reminderUnread,
    });
  }

  actionableItems.sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  activityItems.sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );

  const items = [...actionableItems, ...activityItems].slice(
    0,
    MAX_NOTIFICATION_ITEMS,
  );
  const unreadCount = items.filter((item) => item.unread).length;

  return {
    items,
    unreadCount,
    readAt: input.readAt,
  };
}
