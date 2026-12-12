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
    expiryDateManila ? `Exp ${expiryDateManila}` : "No expiry",
    isAdmin && link.created_by_name ? `by ${link.created_by_name}` : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="min-w-0 space-y-0.5 sm:flex-1">
        <div className="flex items-baseline gap-2">
          <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
            {link.label}
          </p>
          <span
            className={cn(
              "shrink-0 font-mono text-[11px] font-medium",
              status.tone === "active"
                ? "text-status-success"
                : "text-muted-foreground",
            )}
          >
            {status.label}
          </span>
        </div>
        <p className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
          {metaParts.join(" · ")}
        </p>
      </div>

      {status.tone === "active" ? (
        isConfirmingRevoke ? (
          <div className="flex shrink-0 items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancelRevoke}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isRevoking}
              onClick={onConfirmRevoke}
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
            variant="ghost"
            size="sm"
            disabled={isRevoking}
            onClick={onRequestRevoke}
            className="self-start text-muted-foreground hover:text-destructive sm:self-auto"
          >
            Revoke
          </Button>
        )
      ) : null}
    </div>
  );
}
