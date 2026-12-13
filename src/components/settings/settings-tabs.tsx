"use client";

import {
  ArrowLeft,
  Compass,
  Link2,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  MobileSettingsHub,
  type MobileSettingsHubStats,
  type SettingsSectionId,
} from "@/components/settings/mobile-settings-hub";
import { triggerWorkspaceTutorial } from "@/lib/preferences/client";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface SettingsTabsProps {
  isAdmin: boolean;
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
  sharingPanel: ReactNode;
  workspacePanel?: ReactNode;
  teamPanel?: ReactNode;
}

interface SettingsNavItem {
  id: SettingsSectionId;
  label: string;
  mobileTitle: string;
  icon: typeof User;
  group: "account" | "admin";
}

function parseExplicitTabParam(
  raw: string | undefined,
  isAdmin: boolean,
): SettingsSectionId | null {
  if (raw === "profile") return "profile";
  if (raw === "directory") return "directory";
  if (raw === "sharing") return "sharing";
  if (raw === "workspace" && isAdmin) return "workspace";
  if (raw === "team" && isAdmin) return "team";
  return null;
}

export function SettingsTabs({
  isAdmin,
  initialTab,
  userSummary,
  hubStats,
  profilePanel,
  directoryPanel,
  sharingPanel,
  workspacePanel,
  teamPanel,
}: SettingsTabsProps) {
  const initialExplicit = parseExplicitTabParam(initialTab, isAdmin);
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
    },
    {
      id: "sharing",
      label: "Share Links",
      mobileTitle: "Share Links",
      icon: Link2,
      group: "account",
    },
    ...(isAdmin
      ? [
          {
            id: "workspace" as const,
            label: "Workspace",
            mobileTitle: "Workspace & Storage",
            icon: SlidersHorizontal,
            group: "admin" as const,
          },
          {
            id: "team" as const,
            label: "Team & Access",
            mobileTitle: "Team & Access",
            icon: ShieldCheck,
            group: "admin" as const,
          },
        ]
      : []),
  ];

  const accountTabs = allTabs.filter((t) => t.group === "account");
  const adminTabs = allTabs.filter((t) => t.group === "admin");
  const activeMobileMeta = allTabs.find((t) => t.id === mobileActiveSection);

  function renderPanel(tab: SettingsSectionId) {
    if (tab === "profile") return profilePanel;
    if (tab === "directory") return directoryPanel;
    if (tab === "sharing") return sharingPanel;
    if (tab === "workspace" && isAdmin) return workspacePanel;
    if (tab === "team" && isAdmin) return teamPanel;
    return profilePanel;
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[224px_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* Mobile / Tablet: Native iOS-style Hub when at root, or Drill-down Header when in a section */}
      {mobileActiveSection === null ? (
        <MobileSettingsHub
          userId={userSummary.id}
          fullName={userSummary.fullName}
          headline={userSummary.headline}
          email={userSummary.email}
          role={userSummary.role}
          avatarUrl={userSummary.avatarUrl}
          isAdmin={isAdmin}
          stats={hubStats}
          onSelectSection={selectTab}
        />
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3 lg:hidden">
          <button
            type="button"
            onClick={backToMobileHub}
            className="inline-flex h-8 items-center gap-1.5 rounded-md pr-2 text-xs font-medium text-primary transition-opacity active:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        <div className="space-y-1">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Account
          </p>
          <div role="tablist" aria-orientation="vertical" className="space-y-0.5">
            {accountTabs.map(({ id, label, icon: Icon }) => {
              const isActive = desktopActiveTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-subtle font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:bg-subtle/60 hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-primary" : "text-muted-foreground",
                    )}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {adminTabs.length > 0 ? (
          <div className="space-y-1 border-t border-border pt-4">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              Administration
            </p>
            <div role="tablist" aria-orientation="vertical" className="space-y-0.5">
              {adminTabs.map(({ id, label, icon: Icon }) => {
                const isActive = desktopActiveTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectTab(id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-subtle font-semibold text-foreground"
                        : "font-medium text-muted-foreground hover:bg-subtle/60 hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="space-y-1 border-t border-border pt-4">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Guide
          </p>
          <button
            type="button"
            data-tour="settings-walkthrough"
            onClick={triggerWorkspaceTutorial}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Compass
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Workspace Walkthrough</span>
          </button>
        </div>
      </nav>

      {/* Active Settings Content (hidden on mobile when viewing the root hub) */}
      <div
        key={desktopActiveTab}
        role="tabpanel"
        className={cn("min-w-0", mobileActiveSection === null && "hidden lg:block")}
      >
        {renderPanel(desktopActiveTab)}
      </div>
    </div>
  );
}
