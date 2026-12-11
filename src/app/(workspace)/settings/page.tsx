import type { Metadata } from "next";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { SettingsTabs } from "@/components/settings/settings-tabs";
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

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const [{ user, profile }, params] = await Promise.all([
    requireWorkspaceMember(),
    searchParams,
  ]);

  const [workspaceSettings, members, shareLinks] = await Promise.all([
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    listManageableShareLinks(),
  ]);

  const isAdmin = profile.role === "admin";
  const serverNowMs = new Date().getTime();

  return (
    <div className="page-enter space-y-6">
      <h1 className="sr-only">Settings</h1>

      <SettingsTabs
        isAdmin={isAdmin}
        initialTab={params.tab}
        profilePanel={
          <ProfileSettingsForm
            initialFullName={profile.full_name}
            initialOjtStartDate={profile.ojt_start_date}
            initialRequiredHours={Number(profile.required_hours)}
            email={user.email ?? ""}
          />
        }
        sharingPanel={
          <ShareLinkManager
            currentUserId={user.id}
            isAdmin={isAdmin}
            members={members}
            initialLinks={shareLinks}
            serverNowMs={serverNowMs}
          />
        }
        workspacePanel={
          isAdmin ? (
            <WorkspaceCustomizationForm initialSettings={workspaceSettings} />
          ) : undefined
        }
        teamPanel={
          isAdmin ? (
            <>
              <TeamMembersManager members={members} currentUserId={user.id} />
              <InviteCodeManager />
            </>
          ) : undefined
        }
      />
    </div>
  );
}
