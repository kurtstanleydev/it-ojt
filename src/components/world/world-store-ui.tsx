"use client";

import { Minus, Plus, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function StoreModalShell({
  title,
  icon: Icon,
  iconClassName,
  walletBalance,
  onClose,
  children,
}: {
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  walletBalance: number;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Icon className={`h-4 w-4 ${iconClassName}`} aria-hidden="true" />
            <h2 className="text-sm font-semibold">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums">
              ₱{walletBalance.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function StoreQtyStepper({
  qty,
  label,
  addText = "Add",
  plusClassName = "bg-primary text-primary-foreground",
  onAdd,
  onRemove,
}: {
  qty: number;
  label: string;
  addText?: string;
  plusClassName?: string;
  onAdd: () => void;
  onRemove: () => void;
}) {
  if (qty <= 0) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onAdd}
        className="h-7 px-2.5 text-xs"
      >
        {addText}
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface hover:bg-subtle"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">{qty}</span>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add ${label}`}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${plusClassName}`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
