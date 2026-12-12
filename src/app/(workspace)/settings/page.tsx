import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { StorageUsageCard } from "@/components/settings/storage-usage-card";
import { TeamMembersManager } from "@/components/settings/team-members-manager";
import { WorkspaceCustomizationForm } from "@/components/settings/workspace-customization-form";
import { ShareLinkManager } from "@/components/share/share-link-manager";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { listManageableShareLinks } from "@/lib/share/share-service";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";
import { getWorkspaceStorageUsage } from "@/lib/workspace/storage-usage";

export const metadata: Metadata = {
  title: "Settings · IT OJT Documentation",
};

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function SettingsPage({
  searchParams,
}: SettingsPageProps) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { profile, profileError } = await getAuthUserAndProfile();
  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }
  if (!profile) {
    redirect("/onboarding");
  }

  const isAdmin = profile.role === "admin";
  const [params, workspaceSettings, members, shareLinks, storageUsage] =
    await Promise.all([
      searchParams,
      getPublicWorkspaceSettings(),
      getWorkspaceMembers(),
      listManageableShareLinks(),
      isAdmin ? getWorkspaceStorageUsage() : Promise.resolve(null),
    ]);

  const serverNowMs = new Date().getTime();

  return (
    <div className="w-full space-y-5">
      <header className="sm:border-b sm:border-border sm:pb-4">
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
          Settings
        </h1>
        <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
          Manage your OJT profile, supervisor share links, and workspace
          preferences.
        </p>
      </header>

      <SettingsTabs
        isAdmin={isAdmin}
        initialTab={params.tab}
        profilePanel={
          <ProfileSettingsForm
            userId={user.id}
            role={profile.role}
            initialFullName={profile.full_name}
            initialOjtStartDate={profile.ojt_start_date}
            initialRequiredHours={Number(profile.required_hours)}
            avatarUrl={profile.avatar_url}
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
            <div className="space-y-5">
              {storageUsage ? <StorageUsageCard usage={storageUsage} /> : null}
              <WorkspaceCustomizationForm initialSettings={workspaceSettings} />
            </div>
          ) : undefined
        }
        teamPanel={
          isAdmin ? (
            <div className="space-y-5">
              <TeamMembersManager members={members} currentUserId={user.id} />
              <InviteCodeManager />
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
