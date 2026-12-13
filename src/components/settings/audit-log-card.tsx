import { History } from "lucide-react";
import { toManilaDateParts } from "@/lib/time";
import type { AuditLogEntry } from "@/lib/workspace/audit-log";

interface AuditLogCardProps {
  entries: AuditLogEntry[];
}

const ACTION_LABELS: Record<string, string> = {
  "member.updated": "Updated member",
  "member.removed": "Removed member",
  "invite_code.rotated": "Rotated invite code",
  "workspace.settings_updated": "Updated workspace",
  "share_link.created": "Created share link",
  "share_link.revoked": "Revoked share link",
  "photos.reviewed": "Reviewed photos",
  "storage.feed_pruned": "Pruned feed media",
};

function formatAuditTimestamp(iso: string): string {
  try {
    const parts = toManilaDateParts(iso);
    return `${parts.logDate} ${parts.timeHHmm.slice(0, 2)}:${parts.timeHHmm.slice(2, 4)}`;
  } catch {
    return iso.slice(0, 16);
  }
}

export function AuditLogCard({ entries }: AuditLogCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">
            Admin activity log
          </h2>
        </div>
        <span className="rounded-full bg-subtle px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          {entries.length}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
          No recorded admin actions yet.
        </div>
      ) : (
        <ul className="max-h-80 divide-y divide-border overflow-y-auto">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-0.5 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5"
            >
              <div className="min-w-0">
                <span className="font-medium text-foreground">
                  {entry.actor_name}
                </span>{" "}
                <span className="text-muted-foreground">
                  {ACTION_LABELS[entry.action] ?? entry.action}
                </span>
                {entry.target_label ? (
                  <>
                    {" · "}
                    <span className="font-medium text-foreground">
                      {entry.target_label}
                    </span>
                  </>
                ) : null}
              </div>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatAuditTimestamp(entry.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
