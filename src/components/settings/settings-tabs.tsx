"use client";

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
  }> = [
    { id: "profile", label: "Profile" },
    { id: "sharing", label: "Share Links" },
    ...(isAdmin
      ? [
          { id: "workspace" as const, label: "Workspace" },
          { id: "team" as const, label: "Team & Access" },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Settings sections"
        className="no-scrollbar -mx-4 flex items-center gap-5 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:px-0"
      >
        {tabs.map(({ id, label }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(id)}
              className={cn(
                "relative -mb-px inline-flex h-10 shrink-0 items-center border-b-2 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-[13px]",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div key={activeTab} role="tabpanel">
        {activeTab === "profile" ? profilePanel : null}
        {activeTab === "sharing" ? sharingPanel : null}
        {activeTab === "workspace" && isAdmin ? workspacePanel : null}
        {activeTab === "team" && isAdmin ? teamPanel : null}
      </div>
    </div>
  );
}
