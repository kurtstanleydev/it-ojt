"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCheck,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type {
  NotificationsPayload,
  WorkspaceNotificationItem,
} from "@/lib/notifications/notification-helpers";
import { cn } from "@/lib/utils";

interface WorldMailboxPanelProps {
  notifications: NotificationsPayload;
  onNotificationsUpdated: (next: NotificationsPayload) => void;
  onClose: () => void;
}

function itemIcon(kind: WorkspaceNotificationItem["kind"]) {
  if (kind === "pending_review" || kind === "photo_approved") return ShieldCheck;
  if (kind === "photo_rejected" || kind === "storage_warning") return AlertTriangle;
  if (kind === "log_reminder") return Clock;
  return MessageSquare;
}

export function WorldMailboxPanel({
  notifications,
  onNotificationsUpdated,
  onClose,
}: WorldMailboxPanelProps) {
  const [busy, setBusy] = useState(false);

  async function handleRefresh() {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as NotificationsPayload;
        onNotificationsUpdated(data);
      }
    } catch (error) {
      console.error("Failed refreshing studio mailbox:", error);
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkAllRead() {
    setBusy(true);
    try {
      const readAt = new Date().toISOString();
      const res = await fetch("/api/profile/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationsReadAt: readAt }),
      });
      if (res.ok) {
        onNotificationsUpdated({
          readAt,
          unreadCount: 0,
          items: notifications.items.map((item) => ({ ...item, unread: false })),
        });
      }
    } catch (error) {
      console.error("Failed marking mailbox notifications as read:", error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Studio Mailbox</h2>
            {notifications.unreadCount > 0 ? (
              <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums">
                {notifications.unreadCount} new
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            {notifications.unreadCount > 0 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleMarkAllRead()}
                title="Mark all read"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 font-mono text-[10.5px] text-muted-foreground hover:bg-subtle hover:text-foreground disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Read all
              </button>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRefresh()}
              aria-label="Refresh mailbox"
              title="Refresh mailbox"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mailbox"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2 overflow-y-auto p-4">
          {notifications.items.length > 0 ? (
            notifications.items.map((item) => {
              const Icon = itemIcon(item.kind);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-subtle",
                    item.unread
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-border bg-canvas",
                  )}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <Icon
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        item.kind === "photo_rejected" || item.kind === "storage_warning"
                          ? "text-destructive"
                          : item.kind === "pending_review"
                            ? "text-amber-500"
                            : "text-primary",
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </Link>
              );
            })
          ) : (
            <p className="rounded-lg border border-dashed border-border py-8 text-center font-mono text-xs text-muted-foreground">
              Mailbox empty — all caught up!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
