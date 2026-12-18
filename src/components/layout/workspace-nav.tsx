"use client";

import { Globe2, ShieldCheck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DesktopWorkspaceSidebar,
  getSidebarSnapshot,
  getSidebarWidthSnapshot,
  notifySidebarListeners,
  subscribeSidebar,
  type DesktopNavItem,
} from "@/components/layout/desktop-workspace-sidebar";
import {
  MOBILE_NAV_ITEMS,
  MobileGlassDock,
  MobileWorkspaceHeader,
} from "@/components/layout/mobile-workspace-chrome";
import { useWorkspaceNotifications } from "@/components/layout/notification-bell";
import { SystemAnnouncementBanner } from "@/components/layout/system-announcement-banner";
import { UserPreferencesSync } from "@/components/layout/user-preferences-sync";
import {
  useWorkspacePresenceSnapshot,
  WorkspacePresenceBridge,
} from "@/components/presence/use-workspace-presence";
import { WorkspaceTourHost } from "@/components/walkthrough/workspace-tour-host";
import { signOutWithTransition } from "@/lib/auth/auth-transition";
import {
  getDefaultLandingPath,
  getEffectiveModules,
  isOjtTrackedUser,
  type WorkspaceModule,
} from "@/lib/auth/modules";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  persistUserUiPreferences,
  writeSidebarStateLocal,
  writeSidebarWidthLocal,
} from "@/lib/preferences/client";
import {
  clampSidebarWidth,
  SIDEBAR_DEFAULT_WIDTH,
  type SavedTheme,
} from "@/lib/preferences/constants";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { confirmAction } from "@/lib/ui/confirm";
import { cn } from "@/lib/utils";
import type { WorkspaceAnnouncement } from "@/lib/workspace/announcement";
import type { ProfileRole } from "@/types/database.types";

interface WorkspaceShellProps {
  userId: string;
  workspaceName: string;
  organizationName?: string;
  fullName: string;
  avatarUrl?: string | null;
  role: ProfileRole;
  enabledModules?: string[] | null;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  pendingReviewCount?: number;
  initialSidebarCollapsed?: boolean;
  savedSidebarCollapsed?: boolean | null;
  initialSidebarWidth?: number;
  savedSidebarWidth?: number | null;
  savedTheme?: SavedTheme | null;
  tutorialCompletedAt?: string | null;
  announcement?: WorkspaceAnnouncement | null;
  children: ReactNode;
}

export function WorkspaceNav({
  userId,
  workspaceName,
  organizationName,
  fullName,
  avatarUrl = null,
  role,
  enabledModules = null,
  progress,
  currentOjtWeek,
  todayManila,
  pendingReviewCount = 0,
  initialSidebarCollapsed = false,
  savedSidebarCollapsed = null,
  initialSidebarWidth = SIDEBAR_DEFAULT_WIDTH,
  savedSidebarWidth = null,
  savedTheme = null,
  tutorialCompletedAt = null,
  announcement = null,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const allowedModules = getEffectiveModules(role, enabledModules);
  const tracksOjtHours = isOjtTrackedUser(role, enabledModules);
  const homeHref = getDefaultLandingPath(role, enabledModules);
  const canReview = canReviewSubmissions(role) && allowedModules.has("review");
  const notifications = useWorkspaceNotifications(
    canReview ? pendingReviewCount : 0,
  );
  const { worldPeers } = useWorkspacePresenceSnapshot();
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    () => getSidebarSnapshot(initialSidebarCollapsed),
    () => initialSidebarCollapsed,
  );
  const sidebarWidth = useSyncExternalStore(
    subscribeSidebar,
    () => getSidebarWidthSnapshot(initialSidebarWidth),
    () => initialSidebarWidth,
  );

  const toggleSidebar = useCallback(() => {
    const next = !getSidebarSnapshot(initialSidebarCollapsed);
    writeSidebarStateLocal(next);
    notifySidebarListeners();
    persistUserUiPreferences({ sidebarCollapsed: next });
  }, [initialSidebarCollapsed]);

  const handleResizeCommit = useCallback(
    (next: { collapsed: boolean; width?: number }) => {
      writeSidebarStateLocal(next.collapsed);
      if (next.width !== undefined) {
        const clamped = clampSidebarWidth(next.width);
        writeSidebarWidthLocal(clamped);
        notifySidebarListeners();
        persistUserUiPreferences({
          sidebarCollapsed: next.collapsed,
          sidebarWidth: clamped,
        });
      } else {
        notifySidebarListeners();
        persistUserUiPreferences({ sidebarCollapsed: next.collapsed });
      }
    },
    [],
  );

  const handleResetWidth = useCallback(() => {
    writeSidebarStateLocal(false);
    writeSidebarWidthLocal(SIDEBAR_DEFAULT_WIDTH);
    notifySidebarListeners();
    persistUserUiPreferences({
      sidebarCollapsed: false,
      sidebarWidth: SIDEBAR_DEFAULT_WIDTH,
    });
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (
        !window.matchMedia("(min-width: 768px)").matches ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      toggleSidebar();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  function isActive(href: string): boolean {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/day/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const activeNavIndex = MOBILE_NAV_ITEMS.findIndex((item) =>
    isActive(item.href),
  );

  const desktopNavItems: DesktopNavItem[] = (
    [
      { ...MOBILE_NAV_ITEMS[0], group: "workspace" as const, mod: "timeline" as WorkspaceModule },
      { ...MOBILE_NAV_ITEMS[1], group: "workspace" as const, mod: "feed" as WorkspaceModule },
      {
        href: "/world",
        label: "World",
        icon: Globe2,
        group: "workspace" as const,
        badge: worldPeers.length,
        badgeTone: "live" as const,
        mod: "world" as WorkspaceModule,
      },
      { ...MOBILE_NAV_ITEMS[2], group: "docs" as const, mod: "upload" as WorkspaceModule },
      ...(canReview
        ? [
            {
              href: "/review",
              label: "Review",
              icon: ShieldCheck,
              group: "docs" as const,
              badge: pendingReviewCount,
              mod: "review" as WorkspaceModule,
            },
          ]
        : []),
      { ...MOBILE_NAV_ITEMS[3], group: "docs" as const, mod: "reports" as WorkspaceModule },
      { ...MOBILE_NAV_ITEMS[4], group: "system" as const, mod: null },
    ] as const
  ).filter((item) => item.mod === null || allowedModules.has(item.mod));

  async function handleSignOut() {
    const confirmed = await confirmAction({
      title: "Sign out?",
      description:
        "You'll need to sign back in to log shifts or upload documentation.",
      confirmLabel: "Sign out",
      tone: "destructive",
    });
    if (!confirmed) return;
    setIsSigningOut(true);
    const ok = await signOutWithTransition(router);
    if (!ok) {
      setIsSigningOut(false);
    }
  }

  return (
    <div
      data-workspace-shell=""
      className="relative flex min-h-dvh flex-col bg-canvas text-foreground print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white md:h-dvh md:flex-row md:overflow-hidden [@media(max-height:540px)_and_(orientation:landscape)]:h-auto [@media(max-height:540px)_and_(orientation:landscape)]:flex-col [@media(max-height:540px)_and_(orientation:landscape)]:overflow-visible"
    >
      <UserPreferencesSync
        userId={userId}
        savedTheme={savedTheme}
        savedSidebarCollapsed={savedSidebarCollapsed}
        savedSidebarWidth={savedSidebarWidth}
        onSidebarSynced={notifySidebarListeners}
      />
      <WorkspaceTourHost
        userId={userId}
        role={role}
        tutorialCompletedAt={tutorialCompletedAt}
        enabled={allowedModules.has("timeline")}
      />
      <WorkspacePresenceBridge
        userId={userId}
        fullName={fullName}
        avatarUrl={avatarUrl}
        role={role}
      />

      <DesktopWorkspaceSidebar
        userId={userId}
        workspaceName={workspaceName}
        organizationName={organizationName}
        fullName={fullName}
        avatarUrl={avatarUrl}
        role={role}
        tracksOjtHours={tracksOjtHours}
        homeHref={homeHref}
        progress={progress}
        currentOjtWeek={currentOjtWeek}
        todayManila={todayManila}
        collapsed={collapsed}
        width={sidebarWidth}
        isSigningOut={isSigningOut}
        notifications={notifications}
        navItems={desktopNavItems}
        isActive={isActive}
        onToggleSidebar={toggleSidebar}
        onResizeCommit={handleResizeCommit}
        onResetWidth={handleResetWidth}
        onSignOut={() => void handleSignOut()}
      />

      <MobileWorkspaceHeader
        workspaceName={workspaceName}
        role={role}
        tracksOjtHours={tracksOjtHours}
        canReviewAccess={canReview}
        homeHref={homeHref}
        progress={progress}
        currentOjtWeek={currentOjtWeek}
        todayManila={todayManila}
        pendingReviewCount={pendingReviewCount}
        notifications={notifications}
        isWorldActive={isActive("/world")}
      />

      <main
        className={cn(
          "min-w-0 flex-1 bg-canvas pb-[calc(6.75rem+env(safe-area-inset-bottom))] print:block print:h-auto print:overflow-visible print:bg-white print:p-0 md:h-full md:overflow-y-auto md:overscroll-contain md:pb-0 md:pt-0",
          isActive("/world")
            ? "[@media(max-height:540px)_and_(orientation:landscape)]:pb-0"
            : "[@media(max-height:540px)_and_(orientation:landscape)]:pb-[calc(5.25rem+env(safe-area-inset-bottom))]",
        )}
      >
        <div
          className={cn(
            "mx-auto w-full px-4 py-4 print:max-w-none print:p-0 sm:px-8 sm:py-6",
            pathname === "/world" || pathname.startsWith("/world/")
              ? "max-w-none p-0 sm:p-0"
              : pathname === "/feed" || pathname.startsWith("/feed/")
                ? "max-w-none lg:px-8 xl:px-10"
                : pathname === "/review" || pathname.startsWith("/review/")
                  ? "max-w-[1280px]"
                  : pathname === "/reports" || pathname.startsWith("/reports/")
                    ? "max-w-[1160px]"
                    : pathname === "/settings" || pathname.startsWith("/settings/")
                      ? "max-w-[1120px]"
                      : pathname === "/" ||
                          pathname.startsWith("/day/") ||
                          pathname === "/upload" ||
                          pathname.startsWith("/upload/")
                        ? "max-w-[1200px]"
                        : "max-w-[1080px]",
          )}
        >
          <SystemAnnouncementBanner
            announcement={announcement}
            hidden={pathname === "/world" || pathname.startsWith("/world/")}
          />
          <div
            key={pathname.split("/")[1] || "timeline"}
            className={
              pathname === "/world" || pathname.startsWith("/world/")
                ? undefined
                : "module-enter"
            }
          >
            {children}
          </div>
        </div>
      </main>

      <MobileGlassDock
        activeNavIndex={activeNavIndex}
        isActive={isActive}
        isWorldActive={isActive("/world")}
        allowedModules={allowedModules}
      />
    </div>
  );
}
