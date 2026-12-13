import "server-only";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getTodayInManila } from "@/lib/time";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import { computeDeskTier } from "@/lib/world/layout";
import type {
  WorldInitialData,
  WorldMemberSnapshot,
  WorldPolaroidItem,
  WorldShiftStatus,
} from "@/lib/world/types";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

const MAX_POLAROIDS = 6;
const PAGE_SIZE = 1000;

interface WorldLogSummaryRow {
  user_id: string;
  log_date: string;
  time_in: string | null;
  time_out: string | null;
  rendered_hours: number;
}

export async function getWorldInitialData(
  currentUserId: string,
): Promise<WorldInitialData> {
  const supabase = await createServerSupabaseClient();
  const todayManila = getTodayInManila();

  // Fetch only slim numeric/date columns across history (omit `summary` text to cut DB egress ~80%!)
  async function fetchAllTeamLogs(): Promise<WorldLogSummaryRow[]> {
    const rows: WorldLogSummaryRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("daily_logs")
        .select("user_id, log_date, time_in, time_out, rendered_hours")
        .order("log_date", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error("Failed loading world daily logs:", error.message);
        break;
      }
      const batch = data ?? [];
      for (const item of batch) {
        rows.push({
          user_id: item.user_id,
          log_date: item.log_date,
          time_in: item.time_in,
          time_out: item.time_out,
          rendered_hours: Number(item.rendered_hours) || 0,
        });
      }
      if (batch.length < PAGE_SIZE) break;
    }
    return rows;
  }

  const [
    settings,
    rawMembers,
    allLogs,
    todaySummariesRes,
    approvedDocsRes,
    feedCountRes,
    recentMediaRes,
  ] = await Promise.all([
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    fetchAllTeamLogs(),
    supabase
      .from("daily_logs")
      .select("user_id, summary")
      .eq("log_date", todayManila),
    supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
    supabase
      .from("feed_posts")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("feed_post_media")
      .select("id, post_id, thumb_r2_key, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_POLAROIDS),
  ]);

  // Hydrate post metadata for the <= 6 recent feed polaroids (RLS-enforced)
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

  // Aggregate rendered hours & today's shift state per intern
  const hoursByUser = new Map<string, number>();
  const daysByUser = new Map<string, number>();
  const todayLogByUser = new Map<string, WorldLogSummaryRow>();
  const todaySummaryByUser = new Map<string, string>();
  for (const row of todaySummariesRes.data ?? []) {
    if (row.summary) todaySummaryByUser.set(row.user_id, row.summary.trim());
  }

  for (const log of allLogs) {
    hoursByUser.set(
      log.user_id,
      (hoursByUser.get(log.user_id) ?? 0) + log.rendered_hours,
    );
    if (log.rendered_hours > 0 || log.time_in) {
      daysByUser.set(log.user_id, (daysByUser.get(log.user_id) ?? 0) + 1);
    }
    if (log.log_date === todayManila) {
      todayLogByUser.set(log.user_id, log);
    }
  }

  // Deterministic desk assignment order (stable across visits)
  const sortedMembers = [...rawMembers].sort((a, b) => {
    const aCreated = a.created_at ?? "";
    const bCreated = b.created_at ?? "";
    if (aCreated !== bCreated) return aCreated.localeCompare(bCreated);
    return a.full_name.localeCompare(b.full_name);
  });

  const members: WorldMemberSnapshot[] = sortedMembers.map((m) => {
    const totalRendered = Number((hoursByUser.get(m.id) ?? 0).toFixed(2));
    const required = Math.max(1, Number(m.required_hours) || 486);
    const pct = Math.min(100, (totalRendered / required) * 100);
    const todayLog = todayLogByUser.get(m.id);

    let shiftStatus: WorldShiftStatus = "offline";
    if (todayLog) {
      if (todayLog.time_in && !todayLog.time_out) {
        shiftStatus = "clocked_in";
      } else if (todayLog.time_out || todayLog.rendered_hours > 0) {
        shiftStatus = "completed";
      }
    }

    const firstName = m.full_name.trim().split(/\s+/)[0] ?? "Intern";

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
      todayTimeIn: todayLog?.time_in ?? null,
      todayTimeOut: todayLog?.time_out ?? null,
      todayRenderedHours: todayLog?.rendered_hours ?? 0,
      todaySummary: todaySummaryByUser.get(m.id) ?? "",
      loggedDaysCount: daysByUser.get(m.id) ?? 0,
    };
  });

  const nameById = new Map(members.map((m) => [m.id, m.fullName]));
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

  let totalTeamHours = 0;
  let totalRequiredHours = 0;
  let clockedInTodayCount = 0;
  let completedTodayCount = 0;
  let graduatedCount = 0;

  for (const m of members) {
    totalTeamHours += m.totalRenderedHours;
    totalRequiredHours += m.requiredHours;
    if (m.shiftStatus === "clocked_in") clockedInTodayCount += 1;
    if (m.shiftStatus === "completed") completedTodayCount += 1;
    if (m.percentComplete >= 100) graduatedCount += 1;
  }

  return {
    workspaceName: settings.workspace_name,
    organizationName: settings.organization_name,
    currentUserId,
    members,
    polaroids,
    stats: {
      totalTeamHours: Number(totalTeamHours.toFixed(1)),
      totalRequiredHours: Math.round(totalRequiredHours),
      clockedInTodayCount,
      completedTodayCount,
      approvedDocsCount: approvedDocsRes.count ?? 0,
      totalFeedPostsCount: feedCountRes.count ?? 0,
      graduatedCount,
      todayManila,
    },
  };
}
