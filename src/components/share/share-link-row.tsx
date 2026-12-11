"use client";

import { Loader2, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ShareLinkListItem } from "@/lib/share/share-service";
import { toManilaDateParts } from "@/lib/time";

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

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-canvas p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="min-w-0 space-y-1.5 sm:flex-1">
        <div className="flex items-start justify-between gap-2 sm:items-center sm:justify-start">
          <p className="min-w-0 text-sm font-medium leading-snug text-foreground sm:truncate">
            {link.label}
          </p>
          <span
            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
              status.tone === "active"
                ? "border-status-success/30 bg-status-success/10 text-status-success"
                : "border-border bg-secondary text-muted-foreground"
            }`}
          >
            {status.label}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          <span className="whitespace-nowrap rounded-md bg-subtle px-1.5 py-0.5 font-medium text-foreground/85">
            {link.scope_type === "team"
              ? "All Team"
              : link.target_user_name ?? "Intern"}
          </span>
          <span className="whitespace-nowrap rounded-md bg-subtle px-1.5 py-0.5">
            {link.date_from || link.date_to
              ? `${link.date_from ?? "Start"} to ${link.date_to ?? "Latest"}`
              : "All dates"}
          </span>
          <span className="whitespace-nowrap rounded-md bg-subtle px-1.5 py-0.5">
            {expiryDateManila ? `Exp ${expiryDateManila}` : "No expiry"}
          </span>
          {isAdmin && link.created_by_name ? (
            <span className="whitespace-nowrap rounded-md bg-subtle px-1.5 py-0.5">
              by {link.created_by_name}
            </span>
          ) : null}
        </div>
      </div>

      {status.tone === "active" ? (
        isConfirmingRevoke ? (
          <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-border pt-2.5 sm:border-t-0 sm:pt-0">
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
              ) : (
                <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Confirm
            </Button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
            <span className="text-[11px] text-muted-foreground sm:hidden">
              One-time URL hidden
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRevoking}
              onClick={onRequestRevoke}
              className="shrink-0 bg-surface text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive sm:border-transparent sm:bg-transparent sm:text-muted-foreground sm:shadow-none sm:hover:text-destructive"
            >
              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              Revoke
            </Button>
          </div>
        )
      ) : null}
    </div>
  );
}
