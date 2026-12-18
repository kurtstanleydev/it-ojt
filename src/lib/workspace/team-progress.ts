import "server-only";
import { isOjtTrackedUser } from "@/lib/auth/modules";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getTodayInManila } from "@/lib/time";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import {
  aggregateTeamProgress,
  type TeamProgressOverview,
} from "@/lib/workspace/team-progress-csv";
import type { DailyLogStatus } from "@/types/database.types";

const PAGE_SIZE = 1000;

export interface RawTeamProgressData {
  todayManila: string;
  logs: Array<{
    user_id: string;
    log_date: string;
    rendered_hours: number;
    day_status?: DailyLogStatus;
  }>;
  photos: Array<{ user_id: string; status: string }>;
}

/**
 * Fetches raw logs & photo status rows without requiring `members` first,
 * allowing callers (e.g. /settings SSR) to overlap with getWorkspaceMembers().
 */
export async function fetchTeamProgressRaw(): Promise<RawTeamProgressData> {
  const todayManila = getTodayInManila();
  const admin = createAdminSupabaseClient();

  async function fetchAllLogs() {
    let useLegacy = false;
    const rows: RawTeamProgressData["logs"] = [];

    for (let from = 0; ; from += PAGE_SIZE) {
      let data: Array<{
        user_id: string;
        log_date: string;
        rendered_hours: number;
        day_status?: string;
      }> | null = null;
      let errMessage: string | null = null;

      if (!useLegacy) {
        const primary = await admin
          .from("daily_logs")
          .select("user_id, log_date, rendered_hours, day_status")
          .order("id", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (primary.error?.code === "42703") {
          useLegacy = true;
        } else if (primary.error) {
          errMessage = primary.error.message;
        } else {
          data = primary.data;
        }
      }

      if (useLegacy) {
        const fallback = await admin
          .from("daily_logs")
          .select("user_id, log_date, rendered_hours")
          .order("id", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (fallback.error) {
          errMessage = fallback.error.message;
        } else {
          data = fallback.data;
        }
      }

      if (errMessage) {
        console.error("Failed loading team progress logs:", errMessage);
        break;
      }

      const batch = data ?? [];
      for (const item of batch) {
        rows.push({
          user_id: item.user_id,
          log_date: item.log_date,
          rendered_hours: Number(item.rendered_hours) || 0,
          day_status: normalizeDayStatus(item.day_status),
        });
      }
      if (batch.length < PAGE_SIZE) break;
    }

    return rows;
  }

  async function fetchAllPhotoStatuses() {
    const rows: Array<{ user_id: string; status: string }> = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await admin
        .from("photos")
        .select("user_id, status")
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error("Failed loading team progress photos:", error.message);
        break;
      }

      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    return rows;
  }

  const [logs, photos] = await Promise.all([
    fetchAllLogs(),
    fetchAllPhotoStatuses(),
  ]);
  return { todayManila, logs, photos };
}

export function buildTeamProgressOverview(
  members: readonly WorkspaceMemberSummary[],
  raw: RawTeamProgressData,
): TeamProgressOverview {
  const trackedMembers = members.filter((m) =>
    isOjtTrackedUser(m.role, m.enabled_modules),
  );
  return aggregateTeamProgress({
    todayManila: raw.todayManila,
    members: trackedMembers,
    logs: raw.logs,
    photos: raw.photos,
  });
}

export async function getTeamProgressOverview(
  members: readonly WorkspaceMemberSummary[],
): Promise<TeamProgressOverview> {
  const todayManila = getTodayInManila();
  if (members.length === 0) {
    return aggregateTeamProgress({
      todayManila,
      members: [],
      logs: [],
      photos: [],
    });
  }
  const raw = await fetchTeamProgressRaw();
  return buildTeamProgressOverview(members, raw);
}
