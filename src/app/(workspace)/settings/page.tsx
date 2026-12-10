import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { TeamMembersManager } from "@/components/settings/team-members-manager";
import { WorkspaceCustomizationForm } from "@/components/settings/workspace-customization-form";
import { ShareLinkManager } from "@/components/share/share-link-manager";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { listManageableShareLinks } from "@/lib/share/share-service";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const metadata: Metadata = {
  title: "Settings · IT OJT Documentation",
};

export default async function SettingsPage() {
  const { user, profile } = await requireWorkspaceMember();

  const [workspaceSettings, members, shareLinks] = await Promise.all([
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    listManageableShareLinks(),
  ]);

  const isAdmin = profile.role === "admin";

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Settings
        </h1>
        <span className="rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
          {profile.role}
        </span>
      </div>

      <div className="space-y-5">
        <ProfileSettingsForm
          initialFullName={profile.full_name}
          initialOjtStartDate={profile.ojt_start_date}
          initialRequiredHours={Number(profile.required_hours)}
          email={user.email ?? ""}
        />

        <ShareLinkManager
          currentUserId={user.id}
          isAdmin={isAdmin}
          members={members}
          initialLinks={shareLinks}
        />
      </div>

      {isAdmin ? (
        <div className="space-y-5 border-t border-border pt-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Workspace Administration</span>
          </div>

          <WorkspaceCustomizationForm initialSettings={workspaceSettings} />

          <TeamMembersManager members={members} currentUserId={user.id} />

          <InviteCodeManager />
        </div>
      ) : null}
    </div>
  );
}
