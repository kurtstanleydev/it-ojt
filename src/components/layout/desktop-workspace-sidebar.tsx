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
import { useSidebarResize } from "@/components/layout/use-sidebar-resize";
import { DesktopPresenceBar } from "@/components/presence/desktop-presence-bar";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { getRoleLabel, isInternTrackedRole } from "@/lib/auth/roles";
import {
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
} from "@/lib/preferences/constants";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

export {
  getSidebarSnapshot,
  getSidebarWidthSnapshot,
  notifySidebarListeners,
  subscribeSidebar,
} from "@/components/layout/use-sidebar-resize";

export type DesktopIconComponent =
  | (typeof MOBILE_NAV_ITEMS)[number]["icon"]
  | typeof Globe2
  | typeof ShieldCheck;

export interface DesktopNavItem {
  href: string;
  label: string;
  icon: DesktopIconComponent;
  group: "workspace" | "docs" | "system";
  badge?: number;
  badgeTone?: "primary" | "live";
}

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
        className="h-[17px] w-[17px] shrink-0 animate-spin text-primary"
        aria-hidden="true"
      />
    );
  }
  return (
    <Icon
      strokeWidth={active ? 2 : 1.75}
      className={cn(
        "h-[17px] w-[17px] shrink-0 transition-colors duration-120",
        active
          ? "text-primary"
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
  tracksOjtHours?: boolean;
  homeHref?: string;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  collapsed: boolean;
  width: number;
  isSigningOut: boolean;
  notifications: ReturnType<typeof useWorkspaceNotifications>;
  navItems: DesktopNavItem[];
  isActive: (href: string) => boolean;
  onToggleSidebar: () => void;
  onResizeCommit: (next: { collapsed: boolean; width?: number }) => void;
  onResetWidth: () => void;
  onSignOut: () => void;
}

export function DesktopWorkspaceSidebar({
  userId,
  workspaceName,
  organizationName,
  fullName,
  avatarUrl,
  role,
  tracksOjtHours: tracksOjtHoursProp,
  homeHref = "/",
  progress,
  currentOjtWeek,
  todayManila,
  collapsed,
  width,
  isSigningOut,
  notifications,
  navItems,
  isActive,
  onToggleSidebar,
  onResizeCommit,
  onResetWidth,
  onSignOut,
}: DesktopWorkspaceSidebarProps) {
  const {
    isDragging,
    effectiveCollapsed,
    effectiveWidth,
    handleResizePointerDown,
    handleResizePointerMove,
    finishDrag,
    handleSeparatorKeyDown,
  } = useSidebarResize({ collapsed, width, onToggleSidebar, onResizeCommit });

  return (
    <aside
      aria-label="Workspace sidebar"
      style={{ width: `${effectiveWidth}px` }}
      className={cn(
        "no-print relative hidden shrink-0 select-none flex-col justify-between border-r border-border bg-sidebar md:flex md:h-full [@media(max-height:540px)_and_(orientation:landscape)]:hidden",
        !isDragging && "transition-[width] duration-150 ease-[var(--ease-out)]",
      )}
    >
      {/* Top Brand + Navigation */}
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          !effectiveCollapsed && "overflow-x-hidden",
        )}
      >
        {/* Header Bar */}
        <div
          className={cn(
            "shrink-0 border-b border-border/70",
            effectiveCollapsed
              ? "flex flex-col items-center gap-2 px-2 py-3"
              : "flex h-13 items-center justify-between gap-2 px-3",
          )}
        >
          <Link
            href={homeHref}
            title={workspaceName}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-md text-foreground transition-opacity duration-120 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              effectiveCollapsed ? "justify-center p-0.5" : "py-1",
            )}
          >
            <BrandIcon />
            {!effectiveCollapsed ? (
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
              effectiveCollapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"
            }
            title={
              effectiveCollapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"
            }
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              effectiveCollapsed ? "h-8 w-8" : "h-7 w-7",
            )}
          >
            {effectiveCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav
          aria-label="Primary workspace navigation"
          className={cn(
            "flex flex-1 flex-col gap-0.5 py-3",
            effectiveCollapsed
              ? "px-2"
              : "overflow-y-auto overflow-x-hidden px-2.5",
          )}
        >
          {navItems.map(({ href, label, icon, badge, badgeTone, group }, index) => {
            const active = isActive(href);
            const showBadge = typeof badge === "number" && badge > 0;
            const isLiveBadge = badgeTone === "live";
            const prevGroup = index > 0 ? navItems[index - 1]?.group : group;
            const showDivider = index > 0 && prevGroup !== group;

            return (
              <div key={href} className="flex flex-col">
                {showDivider ? (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "my-2 border-t border-border/70",
                      effectiveCollapsed ? "mx-auto w-5" : "mx-2",
                    )}
                  />
                ) : null}
                <Link
                  href={href}
                  prefetch={href !== "/world"}
                  aria-current={active ? "page" : undefined}
                  aria-label={effectiveCollapsed ? label : undefined}
                  className={cn(
                    "group relative flex items-center text-[13px] transition-[color,background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    effectiveCollapsed
                      ? cn(
                          "mx-auto h-9 w-9 justify-center rounded-lg",
                          active
                            ? "bg-primary/12 text-primary ring-1 ring-inset ring-primary/20"
                            : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                        )
                      : cn(
                          "h-8.5 gap-2.5 rounded-lg px-2.5",
                          active
                            ? "bg-subtle font-medium text-foreground"
                            : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                        ),
                  )}
                >
                  {!effectiveCollapsed && active ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 h-4 w-[2px] rounded-r-sm bg-primary"
                    />
                  ) : null}
                  <DesktopNavIcon icon={icon} active={active} />
                  {!effectiveCollapsed ? (
                    <span className="truncate">{label}</span>
                  ) : null}
                  {!effectiveCollapsed && showBadge ? (
                    <span
                      className={cn(
                        "ml-auto inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none tabular-nums",
                        isLiveBadge
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          : "bg-primary/12 text-primary",
                      )}
                    >
                      {isLiveBadge ? (
                        <span
                          aria-hidden="true"
                          className="cozy-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500"
                        />
                      ) : null}
                      {badge}
                    </span>
                  ) : null}
                  {effectiveCollapsed && showBadge ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ring-2 ring-sidebar",
                        isLiveBadge ? "bg-emerald-500" : "bg-primary",
                      )}
                    />
                  ) : null}
                  {effectiveCollapsed ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[calc(100%+10px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                    >
                      {showBadge
                        ? isLiveBadge
                          ? `${label} (${badge} live)`
                          : `${label} (${badge})`
                        : label}
                    </span>
                  ) : null}
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer: Online Presence + Progress + Account */}
      <div
        data-tour="progress-bell"
        className={cn(
          "shrink-0 border-t border-border/70",
          effectiveCollapsed
            ? "flex flex-col items-center gap-2.5 px-2 py-3"
            : "flex flex-col gap-2.5 p-2.5 pb-3",
        )}
      >
        <DesktopPresenceBar
          collapsed={effectiveCollapsed}
          isWorldActive={isActive("/world")}
        />

        {(tracksOjtHoursProp ?? isInternTrackedRole(role)) ? (
          <SidebarProgressWidget
            progress={progress}
            currentOjtWeek={currentOjtWeek}
            todayManila={todayManila}
            collapsed={effectiveCollapsed}
          />
        ) : null}

        <div
          className={cn(
            "flex items-center",
            effectiveCollapsed
              ? "w-full flex-col gap-1.5 border-t border-border/60 pt-2.5"
              : "justify-between gap-1 px-0.5",
          )}
        >
          <Link
            href={`/profile/${userId}`}
            title={`View ${fullName}'s profile`}
            className={cn(
              "group relative flex min-w-0 items-center rounded-lg transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              effectiveCollapsed
                ? "h-9 w-9 justify-center [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
                : "flex-1 gap-2 px-1 py-1 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/70",
            )}
          >
            <SettingsAvatar
              name={fullName}
              seed={userId}
              avatarUrl={avatarUrl}
              size="xs"
            />
            {!effectiveCollapsed ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium leading-tight text-foreground">
                  {fullName}
                </p>
                <p className="truncate text-[10.5px] leading-tight text-muted-foreground">
                  {getRoleLabel(role)}
                </p>
              </div>
            ) : (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[calc(100%+10px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
              >
                {fullName} · {getRoleLabel(role)}
              </span>
            )}
          </Link>

          <div
            className={cn(
              "flex shrink-0 items-center",
              effectiveCollapsed ? "flex-col gap-1" : "gap-0.5",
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
              className="h-8 w-8 rounded-lg text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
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

      {/* Right-Edge Drag-to-Resize Handle */}
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize workspace sidebar"
        aria-valuenow={effectiveWidth}
        aria-valuemin={SIDEBAR_COLLAPSED_WIDTH}
        aria-valuemax={SIDEBAR_MAX_WIDTH}
        title={
          effectiveCollapsed
            ? "Drag right to expand · Double-click to reset"
            : `Drag to resize (${SIDEBAR_MIN_WIDTH}–${SIDEBAR_MAX_WIDTH}px) · Double-click to reset (${SIDEBAR_DEFAULT_WIDTH}px)`
        }
        onPointerDown={handleResizePointerDown}
        onPointerMove={handleResizePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onDoubleClick={onResetWidth}
        onKeyDown={handleSeparatorKeyDown}
        className="group/resize absolute inset-y-0 -right-[4px] z-20 flex w-[8px] cursor-col-resize touch-none items-center justify-center focus-visible:outline-none"
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-full w-[2px] transition-colors duration-120",
            isDragging
              ? "bg-primary"
              : "bg-transparent group-focus-visible/resize:bg-primary [@media(hover:hover)_and_(pointer:fine)]:group-hover/resize:bg-primary/55",
          )}
        />
      </div>
    </aside>
  );
}
