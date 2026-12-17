"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ShareLinkListItem } from "@/lib/share/share-service";
import { toManilaDateParts } from "@/lib/time";
import { cn } from "@/lib/utils";

interface ShareLinkRowProps {
  link: ShareLinkListItem;
  status: { label: string; tone: "active" | "revoked" | "expired" };
  isAdmin: boolean;
  canRevoke?: boolean;
  showCreator?: boolean;
  isConfirmingRevoke: boolean;
  isRevoking: boolean;
  onRequestRevoke: () => void;
  onCancelRevoke: () => void;
  onConfirmRevoke: () => void;
}

export function ShareLinkRow({
  link,
  status,
  isAdmin,
  canRevoke = true,
  showCreator = isAdmin,
  isConfirmingRevoke,
  isRevoking,
  onRequestRevoke,
  onCancelRevoke,
  onConfirmRevoke,
}: ShareLinkRowProps) {
  const expiryDateManila = link.expires_at
    ? toManilaDateParts(link.expires_at).logDate
    : null;

  const metaParts = [
    link.scope_type === "team" ? "All Team" : link.target_user_name ?? "Intern",
    link.date_from || link.date_to
      ? `${link.date_from ?? "Start"} to ${link.date_to ?? "Latest"}`
      : "All dates",
    expiryDateManila ? `Expires ${expiryDateManila}` : "No expiry",
    showCreator && link.created_by_name ? `by ${link.created_by_name}` : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 space-y-1 sm:flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 truncate text-[13.5px] font-medium text-foreground">
            {link.label}
          </p>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
              status.tone === "active"
                ? "bg-status-success/12 text-status-success"
                : "bg-subtle text-muted-foreground",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                status.tone === "active"
                  ? "bg-status-success"
                  : "bg-muted-foreground/60",
              )}
            />
            {status.label}
          </span>
        </div>
        <p className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
          {metaParts.join(" · ")}
        </p>
      </div>

      {status.tone === "active" && canRevoke ? (
        isConfirmingRevoke ? (
          <div className="flex shrink-0 items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancelRevoke}
              className="h-8"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isRevoking}
              onClick={onConfirmRevoke}
              className="h-8"
            >
              {isRevoking ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              Revoke
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRevoking}
            onClick={onRequestRevoke}
            className="h-8 self-start text-muted-foreground hover:border-destructive/40 hover:text-destructive sm:self-auto"
          >
            Revoke
          </Button>
        )
      ) : null}
    </div>
  );
}
