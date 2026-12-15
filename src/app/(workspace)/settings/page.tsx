import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuditLogCard } from "@/components/settings/audit-log-card";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { StorageUsageCard } from "@/components/settings/storage-usage-card";
import { TeamDirectoryCard } from "@/components/settings/team-directory-card";
import { TeamMembersManager } from "@/components/settings/team-members-manager";
import { TeamProgressCard } from "@/components/settings/team-progress-card";
import { WorkspaceCustomizationForm } from "@/components/settings/workspace-customization-form";
import { ShareLinkManager } from "@/components/share/share-link-manager";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";
import { getPendingReviewCount } from "@/lib/photos/review-service";
import { listManageableShareLinks } from "@/lib/share/share-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getInternTotalRenderedHours,
  getWorkspaceMembers,
} from "@/lib/timeline/queries";
import { getRecentAuditLogs } from "@/lib/workspace/audit-log";
import { getAdminInviteCodeStatus } from "@/lib/workspace/invite-code-service";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";
import { getWorkspaceStorageUsage } from "@/lib/workspace/storage-usage";
import {
  buildTeamProgressOverview,
  fetchTeamProgressRaw,
} from "@/lib/workspace/team-progress";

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
  const supabase = await createServerSupabaseClient();

  const [
    params,
    workspaceSettings,
    members,
    shareLinks,
    storageUsage,
    totalRenderedHours,
    resolvedAvatarUrl,
    approvedDocsRes,
    feedPostsRes,
    rawPendingCount,
    rawInviteCodeStatus,
    auditLogs,
    rawTeamProgress,
  ] = await Promise.all([
    searchParams,
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    listManageableShareLinks(),
    isAdmin ? getWorkspaceStorageUsage() : Promise.resolve(null),
    getInternTotalRenderedHours(user.id),
    resolveAvatarUrl(profile.avatar_url),
    supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "approved"),
    supabase
      .from("feed_posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    isAdmin ? getPendingReviewCount() : Promise.resolve(0),
    isAdmin ? getAdminInviteCodeStatus() : Promise.resolve(null),
    isAdmin ? getRecentAuditLogs(25) : Promise.resolve([]),
    isAdmin ? fetchTeamProgressRaw() : Promise.resolve(null),
  ]);

  const teamProgress =
    isAdmin && rawTeamProgress
      ? buildTeamProgressOverview(members, rawTeamProgress)
      : null;

  const inviteCodeStatus = rawInviteCodeStatus
    ? {
        ...rawInviteCodeStatus,
        updatedByName: rawInviteCodeStatus.updatedById
          ? (members.find((m) => m.id === rawInviteCodeStatus.updatedById)
              ?.full_name ?? "Admin")
          : null,
      }
    : null;

  const serverNowMs = new Date().getTime();
  const activeShareLinksCount = shareLinks.filter(
    (link) =>
      !link.revoked_at &&
      (!link.expires_at || Date.parse(link.expires_at) > serverNowMs),
  ).length;

  return (
    <div className="w-full space-y-5">
      <header className="hidden sm:block sm:border-b sm:border-border sm:pb-3.5">
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
          Settings
        </h1>
      </header>

      <SettingsTabs
        isAdmin={isAdmin}
        initialTab={params.tab}
        userSummary={{
          id: user.id,
          fullName: profile.full_name,
          headline: profile.headline,
          email: user.email ?? "",
          role: profile.role,
          avatarUrl: resolvedAvatarUrl,
        }}
        hubStats={{
          renderedHours: totalRenderedHours,
          requiredHours: Number(profile.required_hours),
          approvedDocsCount: approvedDocsRes.count ?? 0,
          feedPostsCount: feedPostsRes.count ?? 0,
          memberCount: members.length,
          activeShareLinksCount,
          pendingReviewCount: rawPendingCount,
          storagePercentUsed: storageUsage?.percentUsed ?? null,
        }}
        profilePanel={
          <ProfileSettingsForm
            userId={user.id}
            role={profile.role}
            initialFullName={profile.full_name}
            initialHeadline={profile.headline}
            initialBio={profile.bio}
            initialSchoolName={profile.school_name}
            initialProgramSection={profile.program_section}
            initialStudentId={profile.student_id}
            initialAdviserName={profile.adviser_name}
            initialOjtStartDate={profile.ojt_start_date}
            initialRequiredHours={Number(profile.required_hours)}
            avatarUrl={resolvedAvatarUrl}
            email={user.email ?? ""}
          />
        }
        directoryPanel={
          <TeamDirectoryCard members={members} currentUserId={user.id} />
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
              {teamProgress ? <TeamProgressCard overview={teamProgress} /> : null}
              <TeamMembersManager members={members} currentUserId={user.id} />
              <InviteCodeManager
                workspaceName={workspaceSettings.workspace_name}
                initialStatus={
                  inviteCodeStatus ?? {
                    hasCode: false,
                    source: "none",
                    maskedCode: null,
                    activeCode: null,
                    updatedAt: null,
                    updatedByName: null,
                  }
                }
              />
              <AuditLogCard entries={auditLogs} />
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
