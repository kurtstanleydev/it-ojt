"use client";

import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Compass,
  Link2,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  MobileSettingsHub,
  type MobileSettingsHubStats,
  type SettingsSectionId,
} from "@/components/settings/mobile-settings-hub";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { RoleBadge } from "@/components/ui/role-badge";
import { triggerWorkspaceTutorial } from "@/lib/preferences/client";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface SettingsTabsProps {
  isAdmin: boolean;
  canReview: boolean;
  tracksOjtHours?: boolean;
  canShareLinks?: boolean;
  canTakeTour?: boolean;
  initialTab?: string;
  userSummary: {
    id: string;
    fullName: string;
    headline?: string;
    email: string;
    role: ProfileRole;
    avatarUrl?: string | null;
  };
  hubStats: MobileSettingsHubStats;
  profilePanel: ReactNode;
  directoryPanel: ReactNode;
  sharingPanel?: ReactNode;
  progressPanel?: ReactNode;
  workspacePanel?: ReactNode;
  teamPanel?: ReactNode;
}

interface SettingsNavItem {
  id: SettingsSectionId;
  label: string;
  mobileTitle: string;
  icon: typeof User;
  group: "account" | "oversight" | "admin";
  count?: string;
}

function parseExplicitTabParam(
  raw: string | undefined,
  isAdmin: boolean,
  canReview: boolean,
): SettingsSectionId | null {
  if (raw === "profile") return "profile";
  if (raw === "directory") return "directory";
  if (raw === "sharing") return "sharing";
  if (raw === "progress" && !isAdmin && canReview) return "progress";
  if (raw === "workspace" && isAdmin) return "workspace";
  if (raw === "team" && isAdmin) return "team";
  return null;
}

export function SettingsTabs({
  isAdmin,
  canReview,
  tracksOjtHours = true,
  canShareLinks = true,
  canTakeTour = true,
  initialTab,
  userSummary,
  hubStats,
  profilePanel,
  directoryPanel,
  sharingPanel,
  progressPanel,
  workspacePanel,
  teamPanel,
}: SettingsTabsProps) {
  const initialExplicit = parseExplicitTabParam(
    initialTab === "sharing" && !canShareLinks ? undefined : initialTab,
    isAdmin,
    canReview,
  );
  const [selection, setSelection] = useState<{
    tab: SettingsSectionId | null;
    forInitialTab: string | undefined;
  }>({ tab: initialExplicit, forInitialTab: initialTab });

  const mobileActiveSection =
    selection.forInitialTab === initialTab ? selection.tab : initialExplicit;
  const desktopActiveTab: SettingsSectionId = mobileActiveSection ?? "profile";

  function syncUrlTab(id: SettingsSectionId | null) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!id) {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", id);
    }
    window.history.replaceState(null, "", url.toString());
  }

  function selectTab(id: SettingsSectionId) {
    setSelection({ tab: id, forInitialTab: initialTab });
    syncUrlTab(id);
  }

  function backToMobileHub() {
    setSelection({ tab: null, forInitialTab: initialTab });
    syncUrlTab(null);
  }

  const allTabs: SettingsNavItem[] = [
    {
      id: "profile",
      label: "Profile",
      mobileTitle: "Edit Profile",
      icon: User,
      group: "account",
    },
    {
      id: "directory",
      label: "Team Directory",
      mobileTitle: "Team Directory",
      icon: Users,
      group: "account",
      count: String(hubStats.memberCount),
    },
    ...(canShareLinks
      ? [
          {
            id: "sharing" as const,
            label: "Share Links",
            mobileTitle: "Share Links",
            icon: Link2,
            group: "account" as const,
            count:
              hubStats.activeShareLinksCount > 0
                ? String(hubStats.activeShareLinksCount)
                : undefined,
          },
        ]
      : []),
    ...(!isAdmin && canReview
      ? [
          {
            id: "progress" as const,
            label: "Intern Progress",
            mobileTitle: "Intern Progress",
            icon: Activity,
            group: "oversight" as const,
            count: String(hubStats.internCount),
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: "workspace" as const,
            label: "Workspace",
            mobileTitle: "Workspace & Storage",
            icon: SlidersHorizontal,
            group: "admin" as const,
            count:
              hubStats.storagePercentUsed !== null
                ? `${hubStats.storagePercentUsed.toFixed(0)}%`
                : undefined,
          },
          {
            id: "team" as const,
            label: "Team & Access",
            mobileTitle: "Team & Access",
            icon: ShieldCheck,
            group: "admin" as const,
            count: String(hubStats.memberCount),
          },
        ]
      : []),
  ];

  const accountTabs = allTabs.filter((t) => t.group === "account");
  const oversightTabs = allTabs.filter((t) => t.group === "oversight");
  const adminTabs = allTabs.filter((t) => t.group === "admin");
  const activeMobileMeta = allTabs.find((t) => t.id === mobileActiveSection);

  function renderPanel(tab: SettingsSectionId) {
    if (tab === "profile") return profilePanel;
    if (tab === "directory") return directoryPanel;
    if (tab === "sharing") return sharingPanel;
    if (tab === "progress" && !isAdmin && canReview) return progressPanel;
    if (tab === "workspace" && isAdmin) return workspacePanel;
    if (tab === "team" && isAdmin) return teamPanel;
    return profilePanel;
  }

  function renderNavGroup(
    heading: string,
    items: SettingsNavItem[],
    withBorder = false,
  ) {
    if (items.length === 0) return null;
    return (
      <div className={cn("space-y-1", withBorder && "border-t border-border pt-4")}>
        <p className="px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
          {heading}
        </p>
        <div role="tablist" aria-orientation="vertical" className="space-y-0.5">
          {items.map(({ id, label, icon: Icon, count }) => {
            const isActive = desktopActiveTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectTab(id)}
                className={cn(
                  "relative flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-subtle font-semibold text-foreground"
                    : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 h-4 w-[2px] rounded-r-sm bg-primary"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {count ? (
                  <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* Mobile / Tablet: Hub or Drill-down Header */}
      {mobileActiveSection === null ? (
        <MobileSettingsHub
          userId={userSummary.id}
          fullName={userSummary.fullName}
          headline={userSummary.headline}
          email={userSummary.email}
          role={userSummary.role}
          avatarUrl={userSummary.avatarUrl}
          isAdmin={isAdmin}
          tracksOjtHours={tracksOjtHours}
          canReviewAccess={canReview}
          canShareLinks={canShareLinks}
          canTakeTour={canTakeTour}
          stats={hubStats}
          onSelectSection={selectTab}
        />
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3 lg:hidden">
          <button
            type="button"
            onClick={backToMobileHub}
            className="inline-flex h-9 items-center gap-1.5 rounded-md pr-2 text-xs font-medium text-primary transition-opacity active:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Settings
          </button>
          <span className="truncate text-sm font-semibold tracking-[-0.015em] text-foreground">
            {activeMobileMeta?.mobileTitle ?? "Settings"}
          </span>
          <span className="w-14" aria-hidden="true" />
        </div>
      )}

      {/* Desktop: Sticky Categorized Settings Rail */}
      <nav
        aria-label="Settings sections"
        className="hidden space-y-5 lg:sticky lg:top-0 lg:block"
      >
        {/* Signed-in Identity Stamp */}
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <SettingsAvatar
            name={userSummary.fullName}
            seed={userSummary.id}
            avatarUrl={userSummary.avatarUrl}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
                {userSummary.fullName}
              </p>
              <RoleBadge role={userSummary.role} size="xs" />
            </div>
            {userSummary.email ? (
              <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">
                {userSummary.email}
              </p>
            ) : null}
          </div>
        </div>

        {renderNavGroup("Account", accountTabs)}
        {renderNavGroup("Oversight", oversightTabs, true)}
        {!isAdmin && canReview ? (
          <div className="-mt-3.5 space-y-0.5">
            <Link
              href="/review"
              className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-muted-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate">Review Queue</span>
              {hubStats.pendingReviewCount > 0 ? (
                <span className="shrink-0 rounded-sm bg-primary/12 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none text-primary tabular-nums">
                  {hubStats.pendingReviewCount}
                </span>
              ) : null}
            </Link>
          </div>
        ) : null}
        {renderNavGroup("Administration", adminTabs, true)}

        {canTakeTour ? (
          <div className="space-y-1 border-t border-border pt-4">
            <p className="px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
              Guide
            </p>
            <button
              type="button"
              data-tour="settings-walkthrough"
              onClick={triggerWorkspaceTutorial}
              className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-muted-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Compass
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>Workspace Walkthrough</span>
            </button>
          </div>
        ) : null}
      </nav>

      {/* Active Settings Content */}
      <div
        key={desktopActiveTab}
        role="tabpanel"
        className={cn(
          "module-enter min-w-0",
          mobileActiveSection === null && "hidden lg:block",
        )}
      >
        {renderPanel(desktopActiveTab)}
      </div>
    </div>
  );
}
