import "server-only";
import { cache } from "react";
import { resolveAvatarUrlMap } from "@/lib/photos/avatar-resolver";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeOjtPaceProjection, getTodayInManila } from "@/lib/time";
import {
  summarizeOjtProgress,
  type OjtProgressSummary,
} from "@/lib/timeline/grouping";
import type { ProfileRole } from "@/types/database.types";

export const POSTGREST_PAGE_SIZE = 1000;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeMemberIdParam(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export async function fetchAllPages<T>(
  fetchPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  errorContext: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += POSTGREST_PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + POSTGREST_PAGE_SIZE - 1);
    if (error) {
      console.error(`${errorContext}:`, error.message);
      break;
    }
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < POSTGREST_PAGE_SIZE) {
      break;
    }
  }
  return rows;
}

export async function safeSignKeys(keys: string[]): Promise<Record<string, string>> {
  if (keys.length === 0) {
    return {};
  }
  try {
    return await presignPhotoReadBatch(keys);
  } catch (error) {
    console.error("Failed to sign R2 photo URLs:", error);
    return {};
  }
}

export interface WorkspaceMemberSummary {
  id: string;
  full_name: string;
  avatar_url?: string | null;
  headline?: string;
  bio?: string;
  school_name?: string;
  program_section?: string;
  student_id?: string;
  adviser_name?: string;
  role: ProfileRole;
  enabled_modules?: string[] | null;
  ojt_start_date: string | null;
  required_hours: number;
  created_at?: string;
}

export interface WorkspaceMemberBasic {
  id: string;
  full_name: string;
  role: ProfileRole;
  enabled_modules?: string[] | null;
  ojt_start_date: string | null;
  required_hours: number;
}

/**
 * Lightweight member directory query with ZERO Storage avatar URL signing.
 * Use wherever only teammate names, roles, or practicum baselines are needed.
 */
export const getWorkspaceMembersBasic = cache(
  async (): Promise<WorkspaceMemberBasic[]> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, role, enabled_modules, ojt_start_date, required_hours",
      )
      .order("full_name", { ascending: true });

    if (error?.code === "42703") {
      const legacy = await supabase
        .from("profiles")
        .select("id, full_name, role, ojt_start_date, required_hours")
        .order("full_name", { ascending: true });
      if (legacy.error) {
        console.error("Failed to load basic workspace members:", legacy.error.message);
        return [];
      }
      return (legacy.data ?? []).map((row) => ({
        id: row.id,
        full_name: row.full_name,
        role: row.role,
        enabled_modules: null,
        ojt_start_date: row.ojt_start_date,
        required_hours: Number(row.required_hours),
      }));
    }

    if (error) {
      console.error("Failed to load basic workspace members:", error.message);
      return [];
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      full_name: row.full_name,
      role: row.role,
      enabled_modules: row.enabled_modules ?? null,
      ojt_start_date: row.ojt_start_date,
      required_hours: Number(row.required_hours),
    }));
  },
);

export const getWorkspaceMembers = cache(
  async (): Promise<WorkspaceMemberSummary[]> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, enabled_modules, ojt_start_date, required_hours, created_at",
      )
      .order("full_name", { ascending: true });

    let rows: Array<{
      id: string;
      full_name: string;
      avatar_url: string | null;
      headline?: string;
      bio?: string;
      school_name?: string;
      program_section?: string;
      student_id?: string;
      adviser_name?: string;
      role: ProfileRole;
      enabled_modules?: string[] | null;
      ojt_start_date: string | null;
      required_hours: number;
      created_at: string;
    }> = [];

    if (error?.code === "42703") {
      const noMod = await supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, ojt_start_date, required_hours, created_at",
        )
        .order("full_name", { ascending: true });
      if (!noMod.error) {
        rows = (noMod.data ?? []).map((r) => ({ ...r, enabled_modules: null }));
      } else if (noMod.error.code === "42703") {
        const legacy = await supabase
          .from("profiles")
          .select(
            "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, created_at",
          )
          .order("full_name", { ascending: true });
        if (legacy.error?.code === "42703") {
          const minimal = await supabase
            .from("profiles")
            .select(
              "id, full_name, avatar_url, role, ojt_start_date, required_hours, created_at",
            )
            .order("full_name", { ascending: true });
          if (minimal.error) {
            console.error(
              "Failed to load workspace members:",
              minimal.error.message,
            );
            return [];
          }
          rows = minimal.data ?? [];
        } else if (legacy.error) {
          console.error(
            "Failed to load workspace members:",
            legacy.error.message,
          );
          return [];
        } else {
          rows = legacy.data ?? [];
        }
      } else {
        console.error("Failed to load workspace members:", noMod.error.message);
        return [];
      }
    } else if (error) {
      console.error("Failed to load workspace members:", error.message);
      return [];
    } else {
      rows = data ?? [];
    }

    const avatarMap = await resolveAvatarUrlMap(rows.map((r) => r.avatar_url));

    return rows.map((row) => ({
      id: row.id,
      full_name: row.full_name,
      avatar_url: row.avatar_url
        ? (avatarMap.get(row.avatar_url.trim()) ?? null)
        : null,
      headline: row.headline ?? "",
      bio: row.bio ?? "",
      school_name: row.school_name ?? "",
      program_section: row.program_section ?? "",
      student_id: row.student_id ?? "",
      adviser_name: row.adviser_name ?? "",
      role: row.role,
      enabled_modules: row.enabled_modules ?? null,
      ojt_start_date: row.ojt_start_date,
      required_hours: Number(row.required_hours),
      created_at: row.created_at,
    }));
  },
);

export interface InternHoursMetrics {
  totalRendered: number;
  loggedDays: Array<{ log_date: string; rendered_hours: number }>;
}

export const getInternHoursMetrics = cache(
  async (userId: string): Promise<InternHoursMetrics> => {
    const supabase = await createServerSupabaseClient();
    const rows = await fetchAllPages(
      (from, to) =>
        supabase
          .from("daily_logs")
          .select("log_date, rendered_hours")
          .eq("user_id", userId)
          .order("log_date", { ascending: false })
          .range(from, to),
      "Failed to sum intern hours",
    );

    const loggedDays = rows.map((row) => ({
      log_date: row.log_date,
      rendered_hours: Number(row.rendered_hours),
    }));
    const totalRendered = loggedDays.reduce(
      (sum, row) => sum + row.rendered_hours,
      0,
    );
    return { totalRendered, loggedDays };
  },
);

export const getInternTotalRenderedHours = cache(
  async (userId: string): Promise<number> => {
    const metrics = await getInternHoursMetrics(userId);
    return metrics.totalRendered;
  },
);

export async function getInternHoursProgress(
  userId: string,
  requiredHours: number,
): Promise<OjtProgressSummary> {
  const metrics = await getInternHoursMetrics(userId);
  const base = summarizeOjtProgress(metrics.totalRendered, requiredHours);
  const pace = computeOjtPaceProjection({
    loggedDays: metrics.loggedDays,
    remainingHours: base.remainingHours,
    todayManila: getTodayInManila(),
  });
  return summarizeOjtProgress(metrics.totalRendered, requiredHours, pace);
}
