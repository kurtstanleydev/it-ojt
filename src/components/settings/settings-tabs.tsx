"use client";

import { Link2, Palette, Shield, User } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsTabId = "profile" | "sharing" | "workspace" | "team";

interface SettingsTabsProps {
  isAdmin: boolean;
  profilePanel: ReactNode;
  sharingPanel: ReactNode;
  workspacePanel?: ReactNode;
  teamPanel?: ReactNode;
}

export function SettingsTabs({
  isAdmin,
  profilePanel,
  sharingPanel,
  workspacePanel,
  teamPanel,
}: SettingsTabsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>("profile");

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
              onClick={() => setActiveTab(id)}
              className={cn(
                "pressable inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-medium sm:min-h-9 sm:justify-start sm:text-[13px]",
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

      <div key={activeTab} role="tabpanel" className="page-enter max-w-3xl space-y-5">
        {activeTab === "profile" ? profilePanel : null}
        {activeTab === "sharing" ? sharingPanel : null}
        {activeTab === "workspace" && isAdmin ? workspacePanel : null}
        {activeTab === "team" && isAdmin ? teamPanel : null}
      </div>
    </div>
  );
}
