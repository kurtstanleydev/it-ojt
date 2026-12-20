import "server-only";
import { hasModuleAccess, isOjtTrackedUser } from "@/lib/auth/modules";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { getUserNotifications } from "@/lib/notifications/notification-service";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { parseUserUiPreferences } from "@/lib/preferences/ui-preferences";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { getWeeklyReflectionForUser } from "@/lib/reports/weekly-reflection-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getIsoWeekBounds, getTodayInManila } from "@/lib/time";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import { computeDeskTier } from "@/lib/world/layout";
import type {
  WorldCorkboardPost,
  WorldInitialData,
  WorldMemberSnapshot,
  WorldPolaroidItem,
  WorldShiftStatus,
} from "@/lib/world/types";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";
import type { Json, ProfileRole } from "@/types/database.types";

const MAX_POLAROIDS = 6;
const MAX_CORKBOARD_POSTS = 10;
const PAGE_SIZE = 1000;

interface WorldLogHoursRow {
  user_id: string;
  rendered_hours: number;
}

interface TodayLogDetailRow {
  user_id: string;
  time_in: string | null;
  time_out: string | null;
  rendered_hours: number;
  break_minutes: number | null;
  day_status?: string | null;
  summary: string | null;
}

export async function getWorldInitialData(params: {
  currentUserId: string;
  role: ProfileRole;
  enabledModules?: readonly string[] | null;
  rawUiPreferences: Json | null;
}): Promise<WorldInitialData> {
  const {
    currentUserId,
    role,
    enabledModules = null,
    rawUiPreferences,
  } = params;
  const isAdmin =
    canReviewSubmissions(role) &&
    hasModuleAccess(role, enabledModules, "review");
  const canSeeTimeline = hasModuleAccess(role, enabledModules, "timeline");
  const canSeeFeed = hasModuleAccess(role, enabledModules, "feed");
  const canSeeReports = hasModuleAccess(role, enabledModules, "reports");
  const canUpload = hasModuleAccess(role, enabledModules, "upload");
  const supabase = await createServerSupabaseClient();
  const todayManila = getTodayInManila();
  const weekBounds = getIsoWeekBounds(todayManila);
  const parsedPrefs = parseUserUiPreferences(rawUiPreferences);

  async function fetchAllTeamLogs(): Promise<WorldLogHoursRow[]> {
    const rows: WorldLogHoursRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("daily_logs")
        .select("user_id, rendered_hours")
        .gt("rendered_hours", 0)
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error("Failed loading world daily logs:", error.message);
        break;
      }
      const batch = data ?? [];
      for (const item of batch) {
        rows.push({
          user_id: item.user_id,
          rendered_hours: Number(item.rendered_hours) || 0,
        });
      }
      if (batch.length < PAGE_SIZE) break;
    }
    return rows;
  }

  async function fetchTodayDetails(): Promise<TodayLogDetailRow[]> {
    const res = await supabase
      .from("daily_logs")
      .select("user_id, time_in, time_out, rendered_hours, break_minutes, day_status, summary")
      .eq("log_date", todayManila);
    if (res.error?.code === "42703") {
      const legacy = await supabase
        .from("daily_logs")
        .select("user_id, time_in, time_out, rendered_hours, break_minutes, summary")
        .eq("log_date", todayManila);
      return (legacy.data ?? []).map((r) => ({
        ...r,
        rendered_hours: Number(r.rendered_hours) || 0,
        day_status: "regular",
      }));
    }
    return (res.data ?? []).map((r) => ({
      ...r,
      rendered_hours: Number(r.rendered_hours) || 0,
    }));
  }

  const [
    settings,
    rawMembers,
    memberPrefsRes,
    allLogs,
    todayDetails,
    approvedDocsRes,
    pendingReviewRes,
    feedCountRes,
    recentMediaRes,
    recentPostsRes,
    reflectionRow,
    initialNotifications,
  ] = await Promise.all([
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    supabase
      .from("profiles")
      .select("id, ui_preferences")
      .then((res) => (res.error ? [] : (res.data ?? []))),
    canSeeTimeline ? fetchAllTeamLogs() : Promise.resolve([] as WorldLogHoursRow[]),
    canSeeTimeline ? fetchTodayDetails() : Promise.resolve([] as TodayLogDetailRow[]),
    canSeeTimeline
      ? supabase
          .from("photos")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved")
      : Promise.resolve({ count: 0 }),
    isAdmin
      ? supabase
          .from("photos")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      : Promise.resolve({ count: 0 }),
    canSeeFeed
      ? supabase
          .from("feed_posts")
          .select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
    canSeeFeed
      ? supabase
          .from("feed_post_media")
          .select("id, post_id, thumb_r2_key, created_at")
          .order("created_at", { ascending: false })
          .limit(MAX_POLAROIDS)
      : Promise.resolve({ data: [] as Array<{ id: string; post_id: string; thumb_r2_key: string; created_at: string }> }),
    canSeeFeed
      ? supabase
          .from("feed_posts")
          .select("id, user_id, body, posted_at")
          .eq("visibility", "team")
          .order("posted_at", { ascending: false })
          .limit(MAX_CORKBOARD_POSTS)
      : Promise.resolve({ data: [] as Array<{ id: string; user_id: string; body: string; posted_at: string }> }),
    canSeeReports
      ? getWeeklyReflectionForUser(currentUserId, weekBounds.weekStart)
      : Promise.resolve(null),
    getUserNotifications({
      userId: currentUserId,
      role,
      enabledModules,
      rawUiPreferences,
    }).catch(() => ({ items: [], unreadCount: 0, readAt: null })),
  ]);

  const mediaRows = recentMediaRes.data ?? [];
  const polaroidPostIds = Array.from(new Set(mediaRows.map((m) => m.post_id)));

  const [polaroidPostsRes, signedThumbs] = await Promise.all([
    polaroidPostIds.length > 0
      ? supabase
          .from("feed_posts")
          .select("id, user_id, body, posted_at")
          .in("id", polaroidPostIds)
      : Promise.resolve({ data: [], error: null }),
    mediaRows.length > 0
      ? presignPhotoReadBatch(mediaRows.map((m) => m.thumb_r2_key)).catch(
          () => ({}) as Record<string, string>,
        )
      : Promise.resolve({} as Record<string, string>),
  ]);

  const hoursByUser = new Map<string, number>();
  const daysByUser = new Map<string, number>();
  const todayDetailByUser = new Map<string, TodayLogDetailRow>();

  for (const log of allLogs) {
    hoursByUser.set(
      log.user_id,
      (hoursByUser.get(log.user_id) ?? 0) + log.rendered_hours,
    );
    daysByUser.set(log.user_id, (daysByUser.get(log.user_id) ?? 0) + 1);
  }
  for (const row of todayDetails) {
    todayDetailByUser.set(row.user_id, row);
    if (row.time_in && row.rendered_hours <= 0) {
      daysByUser.set(row.user_id, (daysByUser.get(row.user_id) ?? 0) + 1);
    }
  }

  const sortedMembers = [...rawMembers].sort((a, b) => {
    const aCreated = a.created_at ?? "";
    const bCreated = b.created_at ?? "";
    if (aCreated !== bCreated) return aCreated.localeCompare(bCreated);
    return a.full_name.localeCompare(b.full_name);
  });

  const defaultBreak = settings.default_break_minutes ?? 60;
  const prefsByUser = new Map<
    string,
    {
      worldStyle?: ReturnType<typeof parseUserUiPreferences>["worldStyle"];
      worldDeskStyle?: ReturnType<typeof parseUserUiPreferences>["worldDeskStyle"];
      worldDeskIndex?: number;
    }
  >();
  for (const row of memberPrefsRes) {
    const parsed = parseUserUiPreferences(row.ui_preferences);
    prefsByUser.set(row.id, {
      worldStyle: parsed.worldStyle,
      worldDeskStyle: parsed.worldDeskStyle,
      worldDeskIndex: parsed.worldDeskIndex,
    });
  }

  const members: WorldMemberSnapshot[] = sortedMembers.map((m) => {
    const totalRendered = Number((hoursByUser.get(m.id) ?? 0).toFixed(2));
    const required = Math.max(1, Number(m.required_hours) || 486);
    const pct = Math.min(100, (totalRendered / required) * 100);
    const todayDetail = todayDetailByUser.get(m.id);

    let shiftStatus: WorldShiftStatus = "offline";
    if (todayDetail) {
      if (todayDetail.time_in && !todayDetail.time_out) {
        shiftStatus = "clocked_in";
      } else if (todayDetail.time_out || todayDetail.rendered_hours > 0) {
        shiftStatus = "completed";
      }
    }

    const firstName = m.full_name.trim().split(/\s+/)[0] ?? "Intern";
    const todayDayStatus = normalizeDayStatus(todayDetail?.day_status);
    const mPrefs = prefsByUser.get(m.id);
    const hasDesk = isOjtTrackedUser(m.role, m.enabled_modules);

    return {
      id: m.id,
      fullName: m.full_name,
      firstName,
      avatarUrl: m.avatar_url ?? null,
      headline: m.headline?.trim() ?? "",
      role: m.role,
      totalRenderedHours: totalRendered,
      requiredHours: required,
      percentComplete: pct,
      deskTier: computeDeskTier(totalRendered, required),
      shiftStatus,
      todayTimeIn: todayDetail?.time_in ?? null,
      todayTimeOut: todayDetail?.time_out ?? null,
      todayBreakMinutes: todayDetail?.break_minutes ?? defaultBreak,
      todayDayStatus,
      todayRenderedHours: todayDetail?.rendered_hours ?? 0,
      todaySummary: todayDetail?.summary?.trim() ?? "",
      loggedDaysCount: daysByUser.get(m.id) ?? 0,
      hasDesk,
      preferredDeskIndex: hasDesk ? (mPrefs?.worldDeskIndex ?? null) : null,
      worldStyle: mPrefs?.worldStyle ?? null,
      deskStyle: mPrefs?.worldDeskStyle ?? null,
    };
  });

  const nameById = new Map(members.map((m) => [m.id, m.fullName]));
  const firstNameById = new Map(members.map((m) => [m.id, m.firstName]));
  const postById = new Map(
    (polaroidPostsRes.data ?? []).map((p) => [p.id, p]),
  );

  const polaroids: WorldPolaroidItem[] = [];
  for (const media of mediaRows) {
    const post = postById.get(media.post_id);
    const thumbUrl = signedThumbs[media.thumb_r2_key];
    if (!post || !thumbUrl) continue;
    polaroids.push({
      id: media.id,
      postId: post.id,
      authorName: nameById.get(post.user_id) ?? "Intern",
      caption: post.body.trim(),
      postedAt: post.posted_at,
      thumbUrl,
    });
  }

  const corkboardPosts: WorldCorkboardPost[] = [];
  for (const post of recentPostsRes.data ?? []) {
    const body = post.body.trim();
    if (!body) continue;
    corkboardPosts.push({
      id: post.id,
      authorId: post.user_id,
      authorName: firstNameById.get(post.user_id) ?? "Intern",
      body,
      postedAt: post.posted_at,
    });
  }

  let totalTeamHours = 0;
  let totalRequiredHours = 0;
  let clockedInTodayCount = 0;
  let completedTodayCount = 0;
  let graduatedCount = 0;

  for (const m of members) {
    if (m.hasDesk === false) continue;
    totalTeamHours += m.totalRenderedHours;
    totalRequiredHours += m.requiredHours;
    if (m.shiftStatus === "clocked_in") clockedInTodayCount += 1;
    if (m.shiftStatus === "completed") completedTodayCount += 1;
    if (m.percentComplete >= 100) graduatedCount += 1;
  }

  return {
    workspaceName: settings.workspace_name,
    organizationName: settings.organization_name,
    viewerPermissions: {
      canSeeTimeline,
      canSeeFeed,
      canUpload,
    },
    currentUserId,
    isAdmin,
    initialWorldStyle: parsedPrefs.worldStyle ?? null,
    initialWorldDeskStyle: parsedPrefs.worldDeskStyle ?? null,
    initialWorldRenderSettings: parsedPrefs.worldRenderSettings ?? null,
    initialWorldControlSettings: parsedPrefs.worldControlSettings ?? null,
    initialDeskIndex: parsedPrefs.worldDeskIndex ?? null,
    worldOnboardedAt: parsedPrefs.worldOnboardedAt ?? null,
    members,
    polaroids,
    corkboardPosts,
    weeklyReflection: {
      isoWeekStart: weekBounds.weekStart,
      isoWeekEnd: weekBounds.weekEnd,
      keyLearnings: reflectionRow?.key_learnings ?? "",
      challenges: reflectionRow?.challenges ?? "",
      nextSteps: reflectionRow?.next_steps ?? "",
    },
    initialNotifications,
    stats: {
      totalTeamHours: Number(totalTeamHours.toFixed(1)),
      totalRequiredHours: Math.round(totalRequiredHours),
      clockedInTodayCount,
      completedTodayCount,
      approvedDocsCount: approvedDocsRes.count ?? 0,
      pendingReviewCount: pendingReviewRes.count ?? 0,
      totalFeedPostsCount: feedCountRes.count ?? 0,
      graduatedCount,
      todayManila,
      defaultBreakMinutes: defaultBreak,
    },
  };
}
