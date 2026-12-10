import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/layout/workspace-nav";
import { requireWorkspaceMember } from "@/lib/auth/session";

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({
  children,
}: WorkspaceLayoutProps) {
  const { profile } = await requireWorkspaceMember();

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <WorkspaceNav fullName={profile.full_name} role={profile.role} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
