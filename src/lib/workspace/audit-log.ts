import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";

export type AuditAction =
  | "member.updated"
  | "member.removed"
  | "invite_code.rotated"
  | "guest_invite_code.rotated"
  | "guest_invite_code.cleared"
  | "workspace.settings_updated"
  | "workspace.announcement_published"
  | "workspace.announcement_cleared"
  | "share_link.created"
  | "share_link.revoked"
  | "photos.reviewed"
  | "storage.feed_pruned";

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string | null;
  target_label: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface RecordAuditLogInput {
  actorId: string | null;
  actorName: string;
  action: AuditAction;
  targetType: string;
  targetId?: string | null;
  targetLabel?: string;
  metadata?: Record<string, Json>;
}

export async function recordAuditLog(input: RecordAuditLogInput): Promise<void> {
  try {
    const admin = createAdminSupabaseClient();
    const { error } = await admin.from("workspace_audit_logs").insert({
      actor_id: input.actorId,
      actor_name: input.actorName.trim() || "Admin",
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      target_label: (input.targetLabel ?? "").slice(0, 160),
      metadata: (input.metadata ?? {}) as Json,
    });
    if (error && error.code !== "42P01") {
      console.error("Failed recording audit log:", error.message);
    }
  } catch (err) {
    console.error("Failed recording audit log:", err);
  }
}

export async function getRecentAuditLogs(limit = 25): Promise<AuditLogEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("workspace_audit_logs")
    .select(
      "id, actor_id, actor_name, action, target_type, target_id, target_label, metadata, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(Math.min(100, Math.max(1, limit)));

  if (error) {
    if (error.code !== "42P01") {
      console.error("Failed loading audit logs:", error.message);
    }
    return [];
  }

  return (data ?? []).map((row) => ({
    ...row,
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
  }));
}
