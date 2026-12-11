"use client";

import { Link2, Palette, Shield, User } from "lucide-react";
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

function parseTabParam(raw: string | undefined, isAdmin: boolean): SettingsTabId {
  if (raw === "sharing") {
    return "sharing";
  }
  if (raw === "workspace" && isAdmin) {
    return "workspace";
  }
  if (raw === "team" && isAdmin) {
    return "team";
  }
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

  const tabs: Array<{
    id: SettingsTabId;
    label: string;
    icon: typeof User;
  }> = [
    { id: "profile", label: "Profile", icon: User },
    { id: "sharing", label: "Share Links", icon: Link2 },
    ...(isAdmin
      ? [
          { id: "workspace" as const, label: "Workspace", icon: Palette },
          { id: "team" as const, label: "Team & Access", icon: Shield },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Settings sections"
        className="grid w-full grid-cols-2 gap-1 rounded-xl bg-subtle p-1 sm:inline-flex sm:w-auto"
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(id)}
              className={cn(
                "pressable inline-flex h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:justify-start sm:text-[13px]",
                isActive
                  ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "h-3.5 w-3.5",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
                aria-hidden="true"
              />
              {label}
            </button>
          );
        })}
      </div>

      <div key={activeTab} role="tabpanel" className="page-enter space-y-5">
        {activeTab === "profile" ? profilePanel : null}
        {activeTab === "sharing" ? sharingPanel : null}
        {activeTab === "workspace" && isAdmin ? workspacePanel : null}
        {activeTab === "team" && isAdmin ? teamPanel : null}
      </div>
    </div>
  );
}
