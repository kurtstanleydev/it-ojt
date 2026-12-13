import "server-only";
import { normalizeDayStatus } from "@/lib/daily-log/constants";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { generateShareToken, hashShareToken } from "@/lib/share/tokens";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  groupPhotosByHour,
  type DailyLogSummaryItem,
  type HourBucketModel,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";
import type { CreateShareLinkInput } from "@/lib/validators/settings";
import type { Database } from "@/types/database.types";

export type ShareLinkRow = Database["public"]["Tables"]["share_links"]["Row"];

export interface ShareLinkListItem {
  id: string;
  label: string;
  scope_type: "intern" | "team";
  target_user_id: string | null;
  target_user_name: string | null;
  created_by: string;
  created_by_name: string;
  date_from: string | null;
  date_to: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface SharedDayGroup {
  date: string;
  logs: DailyLogSummaryItem[];
  hourBuckets: HourBucketModel[];
  renderedHours: number;
  photoCount: number;
}

export type PublicShareLinkRow = Omit<ShareLinkRow, "token_hash">;

const PUBLIC_SHARE_LINK_COLUMNS =
  "id, label, scope_type, target_user_id, created_by, date_from, date_to, expires_at, revoked_at, created_at" as const;

const SHARE_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, day_status, summary" as const;
const LEGACY_SHARE_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary" as const;

const SHARE_PHOTO_COLUMNS =
  "id, user_id, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes" as const;

export type PublicShareViewResult =
  | { status: "not_found" | "revoked" | "expired" | "error" }
  | {
      status: "ok";
      workspaceName: string;
      organizationName: string;
      supervisorName: string;
      shareLabel: string;
      scopeType: "intern" | "team";
      scopeTitle: string;
      subjectOjtStartDate: string | null;
      subjectSchoolName: string;
      subjectProgramSection: string;
      subjectStudentId: string;
      subjectAdviserName: string;
      dateFrom: string | null;
      dateTo: string | null;
      expiresAt: string | null;
      totalRenderedHours: number;
      totalPhotos: number;
      days: SharedDayGroup[];
      allPhotos: TimelinePhotoItem[];
    };

export async function listManageableShareLinks(): Promise<ShareLinkListItem[]> {
  const supabase = await createServerSupabaseClient();
  const [linksRes, members] = await Promise.all([
    supabase
      .from("share_links")
      .select(
        "id, label, scope_type, target_user_id, created_by, date_from, date_to, expires_at, revoked_at, created_at",
      )
      .order("created_at", { ascending: false }),
    getWorkspaceMembers(),
  ]);

  if (linksRes.error) {
    console.error("Failed to list share links:", linksRes.error.message);
    return [];
  }

  const nameById = new Map(
    members.map((member) => [member.id, member.full_name]),
  );

  return (linksRes.data ?? []).map((row) => ({
    ...row,
    target_user_name: row.target_user_id
      ? (nameById.get(row.target_user_id) ?? "Intern")
      : null,
    created_by_name: nameById.get(row.created_by) ?? "Member",
  }));
}

export async function createShareLinkRecord(
  userId: string,
  isAdmin: boolean,
  input: CreateShareLinkInput,
): Promise<
  | { ok: true; shareLink: PublicShareLinkRow; plaintextToken: string }
  | { ok: false; status: 403 | 500; error: string }
> {
  if (
    input.scopeType === "intern" &&
    input.targetUserId !== userId &&
    !isAdmin
  ) {
    return {
      ok: false,
      status: 403,
      error: "Only workspace admins can create share links for another intern.",
    };
  }

  const { plaintextToken, tokenHash } = generateShareToken();
  const expiresAt = input.expiresInDays
    ? new Date(
        Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000,
      ).toISOString()
    : null;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("share_links")
    .insert({
      token_hash: tokenHash,
      created_by: userId,
      label: input.label,
      scope_type: input.scopeType,
      target_user_id: input.scopeType === "intern" ? input.targetUserId : null,
      date_from: input.dateFrom,
      date_to: input.dateTo,
      expires_at: expiresAt,
    })
    .select(PUBLIC_SHARE_LINK_COLUMNS)
    .single();

  if (error || !data) {
    console.error("Failed to create share link:", error?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to create share link right now.",
    };
  }

  return { ok: true, shareLink: data, plaintextToken };
}

export async function revokeShareLinkRecord(
  linkId: string,
): Promise<
  | { ok: true; revokedId: string; revokedLabel?: string }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("share_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", linkId)
    .is("revoked_at", null)
    .select("id, label")
    .maybeSingle();

  if (error) {
    console.error("Failed to revoke share link:", error.message);
    return { ok: false, status: 500, error: "Unable to revoke share link." };
  }

  if (!data) {
    return {
      ok: false,
      status: 404,
      error: "Share link not found or already revoked.",
    };
  }

  return { ok: true, revokedId: data.id, revokedLabel: data.label };
}

const SHARE_QUERY_TIMEOUT_MS = 5_000;

export async function loadPublicShareView(
  rawToken: string,
): Promise<PublicShareViewResult> {
  const trimmed = rawToken.trim();
  if (trimmed.length < 24 || trimmed.length > 128) {
    return { status: "not_found" };
  }

  const tokenHash = hashShareToken(trimmed);
  const admin = createAdminSupabaseClient();

  let shareLink: Pick<
    ShareLinkRow,
    | "id"
    | "label"
    | "scope_type"
    | "target_user_id"
    | "date_from"
    | "date_to"
    | "expires_at"
    | "revoked_at"
  > | null = null;
  try {
    const { data, error: linkError } = await admin
      .from("share_links")
      .select(
        "id, label, scope_type, target_user_id, date_from, date_to, expires_at, revoked_at",
      )
      .eq("token_hash", tokenHash)
      .abortSignal(AbortSignal.timeout(SHARE_QUERY_TIMEOUT_MS))
      .maybeSingle();

    if (linkError || !data) {
      return { status: "not_found" };
    }
    shareLink = data;
  } catch (error) {
    console.error(
      "Timed out verifying share link:",
      error instanceof Error ? error.message : "unknown",
    );
    return { status: "not_found" };
  }

  if (shareLink.revoked_at !== null) {
    return { status: "revoked" };
  }

  if (shareLink.expires_at && Date.parse(shareLink.expires_at) <= Date.now()) {
    return { status: "expired" };
  }

  const PAGE_SIZE = 1000;

  async function fetchAllScopedLogs() {
    let useLegacy = false;
    const rows: Array<{
      id: string;
      user_id: string;
      log_date: string;
      time_in: string | null;
      time_out: string | null;
      break_minutes: number;
      rendered_hours: number;
      day_status?: string;
      summary: string;
    }> = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const isSingleIntern =
        shareLink!.scope_type === "intern" && Boolean(shareLink!.target_user_id);
      const build = (cols: string) => {
        let query = admin
          .from("daily_logs")
          .select(cols)
          .order("log_date", { ascending: false });

        if (!isSingleIntern) {
          query = query.order("id", { ascending: true });
        }
        query = query
          .range(from, from + PAGE_SIZE - 1)
          .abortSignal(AbortSignal.timeout(SHARE_QUERY_TIMEOUT_MS));

        if (isSingleIntern && shareLink!.target_user_id) {
          query = query.eq("user_id", shareLink!.target_user_id);
        }
        if (shareLink!.date_from) {
          query = query.gte("log_date", shareLink!.date_from);
        }
        if (shareLink!.date_to) {
          query = query.lte("log_date", shareLink!.date_to);
        }
        return query;
      };

      let res = await build(useLegacy ? LEGACY_SHARE_LOG_COLUMNS : SHARE_LOG_COLUMNS);
      if (!useLegacy && res.error?.code === "42703") {
        useLegacy = true;
        res = await build(LEGACY_SHARE_LOG_COLUMNS);
      }
      if (res.error) {
        throw new Error(`Failed loading shared logs: ${res.error.message}`);
      }
      const batch = (res.data ?? []) as unknown as typeof rows;
      rows.push(...batch);
      if (batch.length < PAGE_SIZE) {
        break;
      }
    }
    return rows;
  }

  async function fetchAllScopedPhotos() {
    const rows: Array<{
      id: string;
      user_id: string;
      thumb_r2_key: string;
      captured_at: string;
      log_date: string;
      captured_hour: number;
      caption: string;
      tags: string[];
      width: number | null;
      height: number | null;
      size_bytes: number;
    }> = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      let query = admin
        .from("photos")
        .select(SHARE_PHOTO_COLUMNS)
        .eq("status", "approved")
        .order("log_date", { ascending: false })
        .order("captured_hour", { ascending: true })
        .order("captured_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1)
        .abortSignal(AbortSignal.timeout(SHARE_QUERY_TIMEOUT_MS));

      if (shareLink!.scope_type === "intern" && shareLink!.target_user_id) {
        query = query.eq("user_id", shareLink!.target_user_id);
      }
      if (shareLink!.date_from) {
        query = query.gte("log_date", shareLink!.date_from);
      }
      if (shareLink!.date_to) {
        query = query.lte("log_date", shareLink!.date_to);
      }

      const { data, error } = await query;
      if (error) {
        throw new Error(`Failed loading shared photos: ${error.message}`);
      }
      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < PAGE_SIZE) {
        break;
      }
    }
    return rows;
  }

  interface ShareProfileRow {
    id: string;
    full_name: string;
    ojt_start_date: string | null;
    school_name?: string;
    program_section?: string;
    student_id?: string;
    adviser_name?: string;
  }

  async function fetchShareProfiles(): Promise<ShareProfileRow[]> {
    const build = (cols: string) =>
      shareLink!.scope_type === "intern" && shareLink!.target_user_id
        ? admin
            .from("profiles")
            .select(cols)
            .eq("id", shareLink!.target_user_id)
            .abortSignal(AbortSignal.timeout(SHARE_QUERY_TIMEOUT_MS))
        : admin
            .from("profiles")
            .select(cols)
            .abortSignal(AbortSignal.timeout(SHARE_QUERY_TIMEOUT_MS));

    let res = await build(
      "id, full_name, ojt_start_date, school_name, program_section, student_id, adviser_name",
    );
    if (res.error?.code === "42703") {
      res = await build("id, full_name, ojt_start_date");
    }
    if (res.error) {
      throw new Error(`Failed loading profiles: ${res.error.message}`);
    }
    return (res.data ?? []) as unknown as ShareProfileRow[];
  }

  let workspaceSettings;
  let profilesData: ShareProfileRow[];
  let rawLogs: Awaited<ReturnType<typeof fetchAllScopedLogs>>;
  let rawPhotos: Awaited<ReturnType<typeof fetchAllScopedPhotos>>;

  try {
    const [settings, profiles, logs, photos] = await Promise.all([
      getPublicWorkspaceSettings(),
      fetchShareProfiles(),
      fetchAllScopedLogs(),
      fetchAllScopedPhotos(),
    ]);

    workspaceSettings = settings;
    profilesData = profiles;
    rawLogs = logs;
    rawPhotos = photos;
  } catch (error) {
    console.error("Failed loading public share view:", error);
    return { status: "error" };
  }

  const nameById = new Map(profilesData.map((p) => [p.id, p.full_name]));

  // Sign thumbnails only on SSR; full-resolution URLs are fetched lazily via
  // POST /api/media/sign (with shareToken) when opening the lightbox so large
  // team shares stay fast and never thrash the signed-URL cache.
  const thumbKeys = rawPhotos.map((row) => row.thumb_r2_key);

  let signedMap: Record<string, string> = {};
  if (thumbKeys.length > 0) {
    try {
      signedMap = await presignPhotoReadBatch(thumbKeys);
    } catch (error) {
      console.error("Failed to sign share view thumbnails:", error);
    }
  }

  const allPhotos: TimelinePhotoItem[] = rawPhotos.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    r2_key: "",
    thumb_r2_key: "",
    captured_at: row.captured_at,
    log_date: row.log_date,
    captured_hour: row.captured_hour,
    caption: row.caption,
    tags: row.tags,
    width: row.width,
    height: row.height,
    size_bytes: row.size_bytes,
    authorName: nameById.get(row.user_id) ?? "Intern",
    thumbUrl: signedMap[row.thumb_r2_key],
  }));

  const logsByDate = new Map<string, DailyLogSummaryItem[]>();
  let totalRenderedHours = 0;

  for (const row of rawLogs) {
    const rendered = Number(row.rendered_hours);
    totalRenderedHours += rendered;
    const list = logsByDate.get(row.log_date) ?? [];
    list.push({
      ...row,
      rendered_hours: rendered,
      day_status: normalizeDayStatus(row.day_status),
      authorName: nameById.get(row.user_id) ?? "Intern",
    });
    logsByDate.set(row.log_date, list);
  }

  const photosByDate = new Map<string, TimelinePhotoItem[]>();
  for (const photo of allPhotos) {
    const list = photosByDate.get(photo.log_date) ?? [];
    list.push(photo);
    photosByDate.set(photo.log_date, list);
  }

  const allDates = [
    ...new Set([...logsByDate.keys(), ...photosByDate.keys()]),
  ].sort((a, b) => b.localeCompare(a));

  const days: SharedDayGroup[] = allDates.map((date) => {
    const dayLogs = logsByDate.get(date) ?? [];
    const dayPhotos = photosByDate.get(date) ?? [];
    const dayHours =
      Math.round(
        dayLogs.reduce((sum, l) => sum + Number(l.rendered_hours), 0) * 100,
      ) / 100;

    return {
      date,
      logs: dayLogs,
      hourBuckets: groupPhotosByHour(dayPhotos),
      renderedHours: dayHours,
      photoCount: dayPhotos.length,
    };
  });

  const singleProfile =
    shareLink.scope_type === "intern" && shareLink.target_user_id
      ? (profilesData.find((p) => p.id === shareLink.target_user_id) ?? null)
      : null;

  const scopeTitle = singleProfile
    ? singleProfile.full_name
    : "All Team Members";

  return {
    status: "ok",
    workspaceName: workspaceSettings.workspace_name,
    organizationName: workspaceSettings.organization_name,
    supervisorName: workspaceSettings.supervisor_name,
    shareLabel: shareLink.label,
    scopeType: shareLink.scope_type,
    scopeTitle,
    subjectOjtStartDate: singleProfile?.ojt_start_date ?? null,
    subjectSchoolName: singleProfile?.school_name ?? "",
    subjectProgramSection: singleProfile?.program_section ?? "",
    subjectStudentId: singleProfile?.student_id ?? "",
    subjectAdviserName: singleProfile?.adviser_name ?? "",
    dateFrom: shareLink.date_from,
    dateTo: shareLink.date_to,
    expiresAt: shareLink.expires_at,
    totalRenderedHours: Math.round(totalRenderedHours * 100) / 100,
    totalPhotos: allPhotos.length,
    days,
    allPhotos,
  };
}
