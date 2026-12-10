import type { Metadata } from "next";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { ShareLinkManager } from "@/components/share/share-link-manager";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { listManageableShareLinks } from "@/lib/share/share-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/timeline/queries";

export const metadata: Metadata = {
  title: "Settings · IT OJT Documentation",
};

export default async function SettingsPage() {
  const { user, profile } = await requireWorkspaceMember();
  const supabase = await createServerSupabaseClient();

  const [settingsRes, members, shareLinks] = await Promise.all([
    supabase
      .from("workspace_settings")
      .select("workspace_name")
      .eq("id", 1)
      .maybeSingle(),
    getWorkspaceMembers(),
    listManageableShareLinks(),
  ]);

  const workspaceName =
    settingsRes.data?.workspace_name ?? "IT OJT Documentation";

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your OJT target hours, team invite code, and supervisor share
          links.
        </p>
      </div>

      <ProfileSettingsForm
        initialFullName={profile.full_name}
        initialOjtStartDate={profile.ojt_start_date}
        initialRequiredHours={Number(profile.required_hours)}
        email={user.email ?? ""}
      />

      {profile.role === "admin" ? (
        <InviteCodeManager initialWorkspaceName={workspaceName} />
      ) : null}

      <ShareLinkManager
        currentUserId={user.id}
        isAdmin={profile.role === "admin"}
        members={members}
        initialLinks={shareLinks}
      />
    </div>
  );
}
