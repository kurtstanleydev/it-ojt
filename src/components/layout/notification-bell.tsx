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
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "photo_rejected":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-destructive/12 text-destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "photo_approved":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "feed_comment":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "feed_reaction":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
          <Heart className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "log_reminder":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    case "storage_warning":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/14 text-amber-700 dark:text-amber-300">
          <HardDrive className="h-4 w-4" aria-hidden="true" />
        </span>
      );
  }
}

function NotificationRow({
  item,
  onClose,
}: {
  item: WorkspaceNotificationsState["items"][number];
  onClose: () => void;
}) {
  return (
    <li>
      <Link
        href={item.href}
        onClick={onClose}
        className={cn(
          "group relative flex items-start gap-3 px-4 py-3 text-left transition-colors duration-150 active:bg-subtle/75 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/55",
          item.unread && "bg-primary/[0.045]",
        )}
      >
        {item.unread ? (
          <span
            aria-hidden="true"
            className="absolute inset-y-2.5 left-0.5 w-[2.5px] rounded-full bg-primary"
          />
        ) : null}
        <NotificationKindIcon kind={item.kind} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <p
              className={cn(
                "text-[13px] leading-snug text-foreground",
                item.unread ? "font-semibold" : "font-medium",
              )}
            >
              {item.title}
            </p>
            <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {formatRelativeTime(item.createdAt)}
            </span>
          </div>
          <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
            {item.detail}
          </p>
        </div>
        {item.unread ? (
          <span
            aria-label="Unread"
            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
          />
        ) : null}
      </Link>
    </li>
  );
}

interface NotificationOverlayProps {
  state: WorkspaceNotificationsState;
  onClose: () => void;
}

function NotificationOverlay({ state, onClose }: NotificationOverlayProps) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [alertsEnabled, setAlertsEnabled] = useState(() =>
    readBrowserAlertsEnabled(),
  );
  const alertsSupported = isBrowserNotificationSupported();

  async function handleToggleAlerts() {
    const result = await toggleBrowserAlerts(alertsEnabled);
    setAlertsEnabled(result.enabled);
    persistUserUiPreferences({ browserNotifications: result.enabled });
  }

  const visibleItems =
    filter === "unread"
      ? state.items.filter((item) => item.unread)
      : state.items;
  const unreadItems = visibleItems.filter((item) => item.unread);
  const earlierItems = visibleItems.filter((item) => !item.unread);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-end bg-black/35 backdrop-blur-[2px] md:items-stretch md:p-3.5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mobile-sheet-panel flex max-h-[84dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-[var(--shadow-popover)] dark:border-white/[0.1] md:h-full md:max-h-none md:w-[min(400px,calc(100vw-2rem))] md:rounded-2xl">
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="flex justify-center pt-2 pb-0.5 md:hidden"
        >
          <span className="h-1 w-9 rounded-full bg-border" />
        </div>

        {/* Overlay Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-foreground">
              Notifications
            </h2>
            {state.unreadCount > 0 ? (
              <span className="rounded-full bg-primary/14 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-primary tabular-nums">
                {state.unreadCount} new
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
                    : "Enable browser alerts"
                }
                aria-label={
                  alertsEnabled
                    ? "Disable browser alerts"
                    : "Enable browser alerts"
                }
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle sm:h-8 sm:w-8",
                  alertsEnabled
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {alertsEnabled ? (
                  <BellRing className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
            {state.unreadCount > 0 ? (
              <button
                type="button"
                onClick={state.markAllRead}
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-primary transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/10 sm:h-8"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark read
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* All / Unread Filter Pills */}
        <div className="flex items-center gap-1.5 border-b border-border/60 bg-canvas/40 px-4 py-2">
          {(
            [
              { id: "all", label: "All", count: state.items.length },
              { id: "unread", label: "Unread", count: state.unreadCount },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-150 sm:h-7",
                  active
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <span>{tab.label}</span>
                {tab.count > 0 ? (
                  <span className="font-mono text-[10.5px] opacity-80 tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Scrollable Notification Feed */}
        <div className="flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
          {!state.hasLoaded && state.isLoading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-14 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading updates…
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <span
                aria-hidden="true"
                className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-subtle text-muted-foreground"
              >
                <Bell className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-foreground">
                {filter === "unread" ? "No unread updates" : "All caught up"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {filter === "unread"
                  ? "New comments, reactions, and approvals will show here."
                  : "You're up to date with everything in the workspace."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {unreadItems.length > 0 ? (
                <div>
                  <p className="bg-subtle/40 px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    New
                  </p>
                  <ul className="divide-y divide-border/60">
                    {unreadItems.map((item) => (
                      <NotificationRow
                        key={item.id}
                        item={item}
                        onClose={onClose}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}

              {earlierItems.length > 0 ? (
                <div>
                  {unreadItems.length > 0 ? (
                    <p className="bg-subtle/40 px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Earlier
                    </p>
                  ) : null}
                  <ul className="divide-y divide-border/60">
                    {earlierItems.map((item) => (
                      <NotificationRow
                        key={item.id}
                        item={item}
                        onClose={onClose}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface NotificationBellProps {
  variant: "mobile-header" | "desktop-sidebar";
  state: WorkspaceNotificationsState;
}

export function NotificationBell({ variant, state }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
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

  return (
    <div className="relative">
      <button
        ref={triggerRef}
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
        className={
          variant === "mobile-header"
            ? cn(
                "relative inline-flex h-8 w-8 items-center justify-center rounded-full transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                open
                  ? "bg-primary/14 text-primary"
                  : "bg-foreground/[0.05] text-foreground/80 active:bg-foreground/[0.1] dark:bg-white/[0.07] dark:text-zinc-200 dark:ring-1 dark:ring-inset dark:ring-white/[0.08] dark:active:bg-white/[0.14]",
              )
            : cn(
                "relative inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                open
                  ? "bg-subtle text-foreground"
                  : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )
        }
      >
        <Bell
          className={
            variant === "mobile-header" ? "h-[15px] w-[15px]" : "h-3.5 w-3.5"
          }
          aria-hidden="true"
        />
        {state.unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute flex items-center justify-center rounded-full font-mono font-bold leading-none text-white tabular-nums ring-2",
              variant === "mobile-header"
                ? "-top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[9.5px] ring-canvas"
                : "top-0.5 right-0.5 h-3.5 min-w-3.5 px-0.5 text-[9px] ring-sidebar",
              hasUrgent ? "bg-destructive" : "bg-primary",
            )}
          >
            {badgeText}
          </span>
        ) : null}
      </button>

      {open && typeof document !== "undefined" ? (
        <NotificationOverlay state={state} onClose={() => setOpen(false)} />
      ) : null}
    </div>
  );
}
