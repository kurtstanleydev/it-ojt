"use client";

import { Link2, SlidersHorizontal, User, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsTabId = "profile" | "sharing" | "workspace" | "team";

interface SettingsTabsProps {
  isAdmin: boolean;
  initialTab?: string;
  profilePanel: ReactNode;
  sharingPanel: ReactNode;
  workspacePanel?: ReactNode;
  teamPanel?: ReactNode;
}

interface SettingsNavItem {
  id: SettingsTabId;
  label: string;
  description: string;
  icon: typeof User;
  group: "account" | "admin";
}

function parseTabParam(
  raw: string | undefined,
  isAdmin: boolean,
): SettingsTabId {
  if (raw === "sharing") return "sharing";
  if (raw === "workspace" && isAdmin) return "workspace";
  if (raw === "team" && isAdmin) return "team";
  return "profile";
}

export function SettingsTabs({
  isAdmin,
  initialTab,
  profilePanel,
  sharingPanel,
  workspacePanel,
  teamPanel,
}: SettingsTabsProps) {
  const defaultTab = parseTabParam(initialTab, isAdmin);
  const [selection, setSelection] = useState<{
    tab: SettingsTabId;
    forInitialTab: string | undefined;
  }>({ tab: defaultTab, forInitialTab: initialTab });

  const activeTab =
    selection.forInitialTab === initialTab ? selection.tab : defaultTab;

  function selectTab(id: SettingsTabId) {
    setSelection({ tab: id, forInitialTab: initialTab });
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (id === "profile") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", id);
      }
      window.history.replaceState(null, "", url.toString());
    }
  }

  const allTabs: SettingsNavItem[] = [
    {
      id: "profile",
      label: "Profile",
      description: "Name, start date & hour target",
      icon: User,
      group: "account",
    },
    {
      id: "sharing",
      label: "Share Links",
      description: "Read-only supervisor links",
      icon: Link2,
      group: "account",
    },
    ...(isAdmin
      ? [
          {
            id: "workspace" as const,
            label: "Workspace",
            description: "Branding, accent & task tags",
            icon: SlidersHorizontal,
            group: "admin" as const,
          },
          {
            id: "team" as const,
            label: "Team & Access",
            description: "Roles, targets & invite code",
            icon: Users,
            group: "admin" as const,
          },
        ]
      : []),
  ];

  const accountTabs = allTabs.filter((t) => t.group === "account");
  const adminTabs = allTabs.filter((t) => t.group === "admin");

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[224px_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* Mobile / Tablet: Horizontal Segmented Pill Bar */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:px-0 lg:hidden"
      >
        {allTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(id)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-foreground text-background"
                  : "bg-subtle/75 text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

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
              const isActive = activeTab === id;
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
                const isActive = activeTab === id;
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
      </nav>

      {/* Active Settings Content */}
      <div key={activeTab} role="tabpanel" className="min-w-0">
        {activeTab === "profile" ? profilePanel : null}
        {activeTab === "sharing" ? sharingPanel : null}
        {activeTab === "workspace" && isAdmin ? workspacePanel : null}
        {activeTab === "team" && isAdmin ? teamPanel : null}
      </div>
    </div>
  );
}
