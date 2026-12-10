import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/layout/workspace-nav";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getOjtWeekNumber, getTodayInManila } from "@/lib/time";
import { summarizeOjtProgress } from "@/lib/timeline/grouping";
import { getInternTotalRenderedHours } from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({
  children,
}: WorkspaceLayoutProps) {
  const [{ profile }, settings] = await Promise.all([
    requireWorkspaceMember(),
    getPublicWorkspaceSettings(),
  ]);

  const totalRendered = await getInternTotalRenderedHours(profile.id);
  const progress = summarizeOjtProgress(
    totalRendered,
    Number(profile.required_hours),
  );
  const todayManila = getTodayInManila();
  const currentOjtWeek = getOjtWeekNumber(profile.ojt_start_date, todayManila);

  return (
    <div data-accent={settings.accent_preset}>
      <WorkspaceNav
        workspaceName={settings.workspace_name}
        organizationName={settings.organization_name}
        fullName={profile.full_name}
        role={profile.role}
        progress={progress}
        currentOjtWeek={currentOjtWeek}
      >
        {children}
      </WorkspaceNav>
    </div>
  );
}
