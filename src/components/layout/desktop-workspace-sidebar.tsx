"use client";

import {
  Globe2,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { BrandIcon } from "@/components/layout/brand-mark";
import { MOBILE_NAV_ITEMS } from "@/components/layout/mobile-workspace-chrome";
import {
  NotificationBell,
  type useWorkspaceNotifications,
} from "@/components/layout/notification-bell";
import { SidebarProgressWidget } from "@/components/layout/sidebar-progress-widget";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { getRoleLabel, isInternTrackedRole } from "@/lib/auth/roles";
import { SIDEBAR_STORAGE_KEY } from "@/lib/preferences/constants";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

const sidebarListeners = new Set<() => void>();

export function notifySidebarListeners(): void {
  sidebarListeners.forEach((listener) => listener());
}

export function subscribeSidebar(listener: () => void): () => void {
  sidebarListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    sidebarListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getSidebarSnapshot(fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export type DesktopIconComponent =
  | (typeof MOBILE_NAV_ITEMS)[number]["icon"]
  | typeof Globe2
  | typeof ShieldCheck;

function DesktopNavIcon({
  icon: Icon,
  active,
}: {
  icon: DesktopIconComponent;
  active: boolean;
}) {
  const { pending } = useLinkStatus();
  if (pending) {
    return (
      <Loader2
        className="h-4 w-4 shrink-0 animate-spin text-primary"
        aria-hidden="true"
      />
    );
  }
  return (
    <Icon
      strokeWidth={1.9}
      className={cn(
        "h-4 w-4 shrink-0 transition-colors duration-150",
        active
          ? "text-foreground"
          : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground",
      )}
      aria-hidden="true"
    />
  );
}

interface DesktopWorkspaceSidebarProps {
  userId: string;
  workspaceName: string;
  organizationName?: string;
  fullName: string;
  avatarUrl: string | null;
  role: ProfileRole;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  collapsed: boolean;
  isSigningOut: boolean;
  notifications: ReturnType<typeof useWorkspaceNotifications>;
  navItems: Array<{
    href: string;
    label: string;
    icon: DesktopIconComponent;
    badge?: number;
  }>;
  isActive: (href: string) => boolean;
  onToggleSidebar: () => void;
  onSignOut: () => void;
}

export function DesktopWorkspaceSidebar({
  userId,
  workspaceName,
  organizationName,
  fullName,
  avatarUrl,
  role,
  progress,
  currentOjtWeek,
  todayManila,
  collapsed,
  isSigningOut,
  notifications,
  navItems,
  isActive,
  onToggleSidebar,
  onSignOut,
}: DesktopWorkspaceSidebarProps) {
  return (
    <aside
      aria-label="Workspace sidebar"
      className={cn(
        "no-print hidden shrink-0 flex-col justify-between border-r border-border bg-sidebar md:flex md:h-full [@media(max-height:540px)_and_(orientation:landscape)]:hidden",
        collapsed ? "w-[56px]" : "w-[220px]",
      )}
    >
      <div className="flex flex-col gap-4 p-2.5">
        <div
          className={cn(
            "flex items-center gap-1.5 pt-0.5",
            collapsed ? "flex-col" : "justify-between px-1.5",
          )}
        >
          <Link
            href="/"
            title={workspaceName}
            className="flex min-w-0 items-center gap-2 rounded-md py-1 text-foreground transition-opacity duration-120 hover:opacity-80"
          >
            <BrandIcon />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
                  {workspaceName}
                </p>
                {organizationName ? (
                  <p className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
                    {organizationName}
                  </p>
                ) : null}
              </div>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={
              collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"
            }
            title={collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav
          aria-label="Primary workspace navigation"
          className="flex flex-col gap-0.5"
        >
          {navItems.map(({ href, label, icon, badge }) => {
            const active = isActive(href);
            const showBadge = typeof badge === "number" && badge > 0;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? label : undefined}
                className={cn(
                  "group relative flex items-center rounded-md text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  collapsed
                    ? "mx-auto h-9 w-9 justify-center"
                    : "h-8 gap-2.5 px-2.5",
                  active
                    ? "bg-subtle font-medium text-foreground"
                    : "text-muted-foreground hover:bg-subtle/70 hover:text-foreground",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 h-4 w-[2px] rounded-r-sm bg-primary"
                  />
                ) : null}
                <DesktopNavIcon icon={icon} active={active} />
                {!collapsed ? <span className="truncate">{label}</span> : null}
                {!collapsed && showBadge ? (
                  <span className="ml-auto rounded-sm bg-primary/12 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none text-primary tabular-nums">
                    {badge}
                  </span>
                ) : null}
                {collapsed && showBadge ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-primary"
                  />
                ) : null}
                {collapsed ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[calc(100%+8px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                  >
                    {showBadge ? `${label} (${badge})` : label}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div data-tour="progress-bell" className="flex flex-col gap-2.5 p-2.5">
        {isInternTrackedRole(role) ? (
          <SidebarProgressWidget
            progress={progress}
            currentOjtWeek={currentOjtWeek}
            todayManila={todayManila}
            collapsed={collapsed}
          />
        ) : null}

        <div
          className={cn(
            "flex items-center border-t border-border pt-2.5",
            collapsed ? "flex-col gap-1" : "justify-between gap-1 px-1",
          )}
        >
          <Link
            href={`/profile/${userId}`}
            title={`View ${fullName}'s profile`}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-0.5 transition-opacity duration-120 hover:opacity-80"
          >
            <SettingsAvatar
              name={fullName}
              seed={userId}
              avatarUrl={avatarUrl}
              size="xs"
            />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium leading-tight text-foreground">
                  {fullName}
                </p>
                <p className="truncate text-[10.5px] leading-tight text-muted-foreground">
                  {getRoleLabel(role)}
                </p>
              </div>
            ) : null}
          </Link>

          <div
            className={cn(
              "flex shrink-0 items-center",
              collapsed ? "flex-col gap-0.5" : "gap-0.5",
            )}
          >
            <NotificationBell variant="desktop-sidebar" state={notifications} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              title="Sign out"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              {isSigningOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
