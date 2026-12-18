import "server-only";
import { generateShareToken } from "@/lib/share/tokens";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembersBasic } from "@/lib/timeline/member-queries";
import type { CreateShareLinkInput } from "@/lib/validators/settings";
import type { Database } from "@/types/database.types";

export {
  loadPublicShareView,
  type PublicShareViewResult,
  type SharedDayGroup,
} from "@/lib/share/share-public-queries";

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

export type PublicShareLinkRow = Omit<ShareLinkRow, "token_hash">;

const PUBLIC_SHARE_LINK_COLUMNS =
  "id, label, scope_type, target_user_id, created_by, date_from, date_to, expires_at, revoked_at, created_at" as const;

export async function listManageableShareLinks(
  preloadedMembers?: ReadonlyArray<{ id: string; full_name: string }>,
): Promise<ShareLinkListItem[]> {
  const supabase = await createServerSupabaseClient();
  const [linksRes, members] = await Promise.all([
    supabase
      .from("share_links")
      .select(
        "id, label, scope_type, target_user_id, created_by, date_from, date_to, expires_at, revoked_at, created_at",
      )
      .order("created_at", { ascending: false }),
    preloadedMembers ? Promise.resolve(preloadedMembers) : getWorkspaceMembersBasic(),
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
  if (input.scopeType === "team" && !isAdmin) {
    return {
      ok: false,
      status: 403,
      error: "Only workspace admins and mentors can create whole-team share links.",
    };
  }

  if (
    input.scopeType === "intern" &&
    input.targetUserId !== userId &&
    !isAdmin
  ) {
    return {
      ok: false,
      status: 403,
      error:
        "Only workspace admins and mentors can create share links for another intern.",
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
