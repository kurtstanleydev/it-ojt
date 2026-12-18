import "server-only";
import { hasModuleAccess, isOjtTrackedUser } from "@/lib/auth/modules";
import { canReviewSubmissions, isWorkspaceAdmin } from "@/lib/auth/roles";
import {
  buildWorkspaceNotifications,
  type NotificationsPayload,
} from "@/lib/notifications/notification-helpers";
import { parseUserUiPreferences } from "@/lib/preferences/ui-preferences";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getTodayInManila } from "@/lib/time";
import { getWorkspaceStorageUsage } from "@/lib/workspace/storage-usage";
import type { Json, ProfileRole } from "@/types/database.types";

const APPROVAL_LOOKBACK_DAYS = 7;
const FEED_LOOKBACK_DAYS = 14;

export async function getUserNotifications(params: {
  userId: string;
  role: ProfileRole;
  enabledModules?: readonly string[] | null;
  rawUiPreferences: Json;
}): Promise<NotificationsPayload> {
  const { userId, role, enabledModules = null, rawUiPreferences } = params;
  const isAdmin = isWorkspaceAdmin(role);
  const canReview =
    canReviewSubmissions(role) &&
    hasModuleAccess(role, enabledModules, "review");
  const tracksOjtHours = isOjtTrackedUser(role, enabledModules);
  const canUseFeed = hasModuleAccess(role, enabledModules, "feed");
  const canUsePhotos =
    tracksOjtHours || hasModuleAccess(role, enabledModules, "upload");
  const todayManila = getTodayInManila();
  const prefs = parseUserUiPreferences(rawUiPreferences);

  const now = Date.now();
  const approvalSinceIso = new Date(
    now - APPROVAL_LOOKBACK_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
  const feedSinceIso = new Date(
    now - FEED_LOOKBACK_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const supabase = await createServerSupabaseClient();
  const emptyList = Promise.resolve({ data: [] as never[], error: null });

  const [
    memberNamesRes,
    pendingRes,
    rejectedRes,
    approvedRes,
    ownPostsRes,
    ownCommentsRes,
    directRepliesRes,
    todayLogRes,
    storageUsage,
  ] = await Promise.all([
    canReview || canUsePhotos || canUseFeed
      ? supabase.from("profiles").select("id, full_name")
      : emptyList,
    canReview
      ? supabase
          .from("photos")
          .select("id, created_at", { count: "exact" })
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
      : Promise.resolve({ data: null, count: 0, error: null }),
    canUsePhotos
      ? supabase
          .from("photos")
          .select("log_date, review_note, reviewed_at, created_at")
          .eq("user_id", userId)
          .eq("status", "rejected")
          .order("reviewed_at", { ascending: false })
          .limit(30)
      : emptyList,
    canUsePhotos
      ? supabase
          .from("photos")
          .select("log_date, reviewed_by, reviewed_at")
          .eq("user_id", userId)
          .eq("status", "approved")
          .neq("reviewed_by", userId)
          .gte("reviewed_at", approvalSinceIso)
          .order("reviewed_at", { ascending: false })
          .limit(50)
      : emptyList,
    canUseFeed
      ? supabase
          .from("feed_posts")
          .select("id")
          .eq("user_id", userId)
          .order("posted_at", { ascending: false })
          .limit(30)
      : emptyList,
    canUseFeed
      ? supabase
          .from("feed_comments")
          .select("id")
          .eq("user_id", userId)
          .is("parent_comment_id", null)
          .order("created_at", { ascending: false })
          .limit(40)
      : emptyList,
    canUseFeed
      ? supabase
          .from("feed_comments")
          .select("id, user_id, body, created_at")
          .eq("reply_to_user_id", userId)
          .neq("user_id", userId)
          .gte("created_at", feedSinceIso)
          .order("created_at", { ascending: false })
          .limit(15)
      : emptyList,
    tracksOjtHours
      ? supabase
          .from("daily_logs")
          .select("id")
          .eq("user_id", userId)
          .eq("log_date", todayManila)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    isAdmin ? getWorkspaceStorageUsage() : Promise.resolve(null),
  ]);

  const ownPostIds = (ownPostsRes.data ?? []).map((p) => p.id);
  const ownRootCommentIds =
    ownCommentsRes.error?.code === "42703"
      ? []
      : (ownCommentsRes.data ?? []).map((c) => c.id);

  const [commentsRes, reactionsRes, threadRepliesRes] = await Promise.all([
    ownPostIds.length > 0
      ? supabase
          .from("feed_comments")
          .select("id, user_id, body, created_at")
          .in("post_id", ownPostIds)
          .neq("user_id", userId)
          .gte("created_at", feedSinceIso)
          .order("created_at", { ascending: false })
          .limit(15)
      : Promise.resolve({ data: [], error: null }),
    ownPostIds.length > 0
      ? supabase
          .from("feed_reactions")
          .select("post_id, user_id, reaction, created_at")
          .in("post_id", ownPostIds)
          .neq("user_id", userId)
          .gte("created_at", feedSinceIso)
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [], error: null }),
    ownRootCommentIds.length > 0
      ? supabase
          .from("feed_comments")
          .select("id, user_id, body, created_at")
          .in("parent_comment_id", ownRootCommentIds)
          .neq("user_id", userId)
          .gte("created_at", feedSinceIso)
          .order("created_at", { ascending: false })
          .limit(15)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const nameById = new Map(
    (memberNamesRes.data ?? []).map((m) => [m.id, m.full_name]),
  );

  const approvedPhotos = (approvedRes.data ?? [])
    .filter((row): row is typeof row & { reviewed_at: string } =>
      Boolean(row.reviewed_at),
    )
    .map((row) => ({
      log_date: row.log_date,
      reviewerName: row.reviewed_by
        ? (nameById.get(row.reviewed_by) ?? "Reviewer")
        : "Reviewer",
      reviewed_at: row.reviewed_at,
    }));

  const feedComments = (commentsRes.data ?? []).map((row) => ({
    id: row.id,
    authorName: nameById.get(row.user_id) ?? "Teammate",
    body: row.body,
    created_at: row.created_at,
  }));

  const rawReplies = [
    ...(directRepliesRes.error ? [] : (directRepliesRes.data ?? [])),
    ...(threadRepliesRes.error ? [] : (threadRepliesRes.data ?? [])),
  ];
  const feedReplies = rawReplies.map((row) => ({
    id: row.id,
    authorName: nameById.get(row.user_id) ?? "Teammate",
    body: row.body,
    created_at: row.created_at,
  }));

  const feedReactions = (reactionsRes.data ?? []).map((row) => ({
    post_id: row.post_id,
    authorName: nameById.get(row.user_id) ?? "Teammate",
    reaction: row.reaction,
    created_at: row.created_at,
  }));

  return buildWorkspaceNotifications({
    isAdmin,
    canReview,
    tracksOjtHours,
    todayManila,
    readAt: prefs.notificationsReadAt ?? null,
    pendingReviewCount: pendingRes.count ?? 0,
    latestPendingAt: pendingRes.data?.[0]?.created_at ?? null,
    rejectedPhotos: rejectedRes.data ?? [],
    approvedPhotos,
    feedComments,
    feedReplies,
    feedReactions,
    hasTodayLog: Boolean(todayLogRes.data),
    storagePercentUsed: storageUsage?.percentUsed ?? null,
  });
}
