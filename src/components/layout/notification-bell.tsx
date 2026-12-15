"use client";

import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Clock,
  HardDrive,
  Heart,
  Loader2,
  MessageSquare,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  useWorkspaceNotifications,
  type WorkspaceNotificationsState,
} from "@/components/layout/use-workspace-notifications";
import {
  isBrowserNotificationSupported,
  readBrowserAlertsEnabled,
  toggleBrowserAlerts,
} from "@/lib/notifications/browser-alerts";
import type { NotificationKind } from "@/lib/notifications/notification-helpers";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import { toManilaDateParts } from "@/lib/time";
import { cn } from "@/lib/utils";

export { useWorkspaceNotifications, type WorkspaceNotificationsState };

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - Date.parse(iso);
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return "Now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `${days}d`;
  return toManilaDateParts(new Date(iso)).logDate.slice(5, 10);
}

function NotificationKindIcon({ kind }: { kind: NotificationKind }) {
  switch (kind) {
    case "pending_review":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "photo_rejected":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-destructive/12 text-destructive">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "photo_approved":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "feed_comment":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/12 text-blue-600 dark:text-blue-400">
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "feed_reaction":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "log_reminder":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
    case "storage_warning":
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-300">
          <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      );
  }
}

interface NotificationPanelContentProps {
  state: WorkspaceNotificationsState;
  onClose: () => void;
}

function NotificationPanelContent({
  state,
  onClose,
}: NotificationPanelContentProps) {
  const [alertsEnabled, setAlertsEnabled] = useState(() =>
    readBrowserAlertsEnabled(),
  );
  const alertsSupported = isBrowserNotificationSupported();

  async function handleToggleAlerts() {
    const result = await toggleBrowserAlerts(alertsEnabled);
    setAlertsEnabled(result.enabled);
    persistUserUiPreferences({ browserNotifications: result.enabled });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold tracking-[-0.01em] text-foreground">
            Notifications
          </h2>
          {state.unreadCount > 0 ? (
            <span className="rounded-full bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary tabular-nums">
              {state.unreadCount}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          {alertsSupported ? (
            <button
              type="button"
              onClick={() => void handleToggleAlerts()}
              title={
                alertsEnabled
                  ? "Disable browser alerts"
                  : "Enable browser alerts for urgent updates"
              }
              aria-label={
                alertsEnabled ? "Disable browser alerts" : "Enable browser alerts"
              }
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-subtle",
                alertsEnabled ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {alertsEnabled ? (
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          ) : null}
          {state.unreadCount > 0 ? (
            <button
              type="button"
              onClick={state.markAllRead}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-primary transition-colors hover:bg-subtle"
            >
              <CheckCheck className="h-3 w-3" aria-hidden="true" />
              Mark read
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-[min(60dvh,380px)] overflow-y-auto overscroll-contain">
        {!state.hasLoaded && state.isLoading ? (
          <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Loading updates…
          </div>
        ) : state.items.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <span
              aria-hidden="true"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-muted-foreground"
            >
              <Bell className="h-4 w-4" />
            </span>
            <p className="mt-2.5 text-xs font-medium text-foreground">
              All caught up
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {state.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-start gap-2.5 px-3.5 py-3 text-left transition-colors duration-120 active:bg-subtle/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/50",
                    item.unread && "bg-primary/[0.035]",
                  )}
                >
                  <NotificationKindIcon kind={item.kind} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "text-xs leading-snug text-foreground",
                          item.unread ? "font-semibold" : "font-medium",
                        )}
                      >
                        {item.title}
                      </p>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="line-clamp-2 [overflow-wrap:anywhere] text-[11px] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                  {item.unread ? (
                    <span
                      aria-label="Unread"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

interface NotificationBellProps {
  variant: "mobile-header" | "desktop-sidebar";
  state: WorkspaceNotificationsState;
}

export function NotificationBell({
  variant,
  state,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) state.refresh(false);
  }

  const badgeText = state.unreadCount > 9 ? "9+" : String(state.unreadCount);
  const hasUrgent = state.items.some(
    (item) => item.unread && item.kind === "photo_rejected",
  );

  if (variant === "mobile-header") {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            state.unreadCount > 0
              ? `Notifications (${state.unreadCount} unread)`
              : "Notifications"
          }
          className={cn(
            "relative inline-flex h-8 w-8 items-center justify-center rounded-full transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open
              ? "bg-primary/14 text-primary"
              : "bg-foreground/[0.05] text-foreground/80 active:bg-foreground/[0.1] dark:bg-white/[0.07] dark:text-zinc-200 dark:ring-1 dark:ring-inset dark:ring-white/[0.08] dark:active:bg-white/[0.14]",
          )}
        >
          <Bell className="h-[15px] w-[15px]" aria-hidden="true" />
          {state.unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className={cn(
                "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[9.5px] font-bold leading-none text-white tabular-nums ring-2 ring-canvas",
                hasUrgent ? "bg-destructive" : "bg-primary",
              )}
            >
              {badgeText}
            </span>
          ) : null}
        </button>

        {open && typeof document !== "undefined"
          ? createPortal(
              <>
                <button
                  type="button"
                  aria-label="Dismiss notifications"
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 z-40 bg-black/25 dark:bg-black/50"
                />
                <div
                  ref={panelRef}
                  role="dialog"
                  aria-label="Notifications"
                  className="popover-enter fixed inset-x-3 top-[calc(3.5rem+env(safe-area-inset-top))] z-50 mx-auto max-w-sm overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-popover)] dark:border-white/[0.1]"
                >
                  <NotificationPanelContent
                    state={state}
                    onClose={() => setOpen(false)}
                  />
                </div>
              </>,
              document.body,
            )
          : null}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          state.unreadCount > 0
            ? `Notifications (${state.unreadCount} unread)`
            : "Notifications"
        }
        title={
          state.unreadCount > 0
            ? `Notifications (${badgeText} unread)`
            : "Notifications"
        }
        className={cn(
          "relative inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open
            ? "bg-subtle text-foreground"
            : "text-muted-foreground hover:bg-subtle hover:text-foreground",
        )}
      >
        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
        {state.unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 font-mono text-[9px] font-bold leading-none text-white tabular-nums ring-2 ring-sidebar",
              hasUrgent ? "bg-destructive" : "bg-primary",
            )}
          >
            {badgeText}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          className="popover-enter absolute bottom-[calc(100%+10px)] left-0 z-50 w-80 origin-bottom-left overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-popover)] dark:border-white/[0.1]"
        >
          <NotificationPanelContent
            state={state}
            onClose={() => setOpen(false)}
          />
        </div>
      ) : null}
    </div>
  );
}
