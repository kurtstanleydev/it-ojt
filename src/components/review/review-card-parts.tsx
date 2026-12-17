"use client";

import { Check, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PhotoApprovalStatus } from "@/types/database.types";

export function ReviewStatusPill({
  status,
  compact = false,
}: {
  status: PhotoApprovalStatus;
  compact?: boolean;
}) {
  if (status === "pending") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-amber-500/12 font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
          compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]",
        )}
      >
        <Clock className="h-2.5 w-2.5" aria-hidden="true" />
        Pending
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-destructive/10 font-medium text-destructive",
          compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]",
        )}
      >
        Rejected
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-status-success/12 font-medium text-status-success",
        compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]",
      )}
    >
      <Check className="h-2.5 w-2.5" aria-hidden="true" />
      Approved
    </span>
  );
}

export function ReviewSelectionCheck({
  checked,
  label,
  onToggle,
  className,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className={cn(
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-surface/95 text-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/45",
        className,
      )}
    >
      <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
    </button>
  );
}
