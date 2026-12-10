import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/layout/workspace-nav";
import { requireWorkspaceMember } from "@/lib/auth/session";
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

  return (
    <div
      data-accent={settings.accent_preset}
      className="min-h-screen bg-background pb-24 text-foreground md:pb-0"
    >
      <WorkspaceNav
        workspaceName={settings.workspace_name}
        fullName={profile.full_name}
        role={profile.role}
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
