import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuditLogCard } from "@/components/settings/audit-log-card";
import { GuestInviteCodeCard } from "@/components/settings/guest-invite-code-card";
import { InviteCodeManager } from "@/components/settings/invite-code-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { StorageUsageCard } from "@/components/settings/storage-usage-card";
import { TeamDirectoryCard } from "@/components/settings/team-directory-card";
import { TeamMembersManager } from "@/components/settings/team-members-manager";
import { TeamProgressCard } from "@/components/settings/team-progress-card";
import { WorkspaceCustomizationForm } from "@/components/settings/workspace-customization-form";
import { SystemAnnouncementForm } from "@/components/settings/system-announcement-form";
import { ShareLinkManager } from "@/components/share/share-link-manager";
import { hasModuleAccess, isOjtTrackedUser } from "@/lib/auth/modules";
import {
  canReviewSubmissions,
  isWorkspaceAdmin,
} from "@/lib/auth/roles";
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
import { getAdminGuestInviteCodeStatus } from "@/lib/workspace/guest-invite-code-service";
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

  const isAdmin = isWorkspaceAdmin(profile.role);
  const canReview =
    canReviewSubmissions(profile.role) &&
    hasModuleAccess(profile.role, profile.enabled_modules, "review");
  const tracksOjtHours = isOjtTrackedUser(
    profile.role,
    profile.enabled_modules,
  );
  const canShareLinks = hasModuleAccess(
    profile.role,
    profile.enabled_modules,
    "reports",
  );
  const canSeeFeed = hasModuleAccess(
    profile.role,
    profile.enabled_modules,
    "feed",
  );
  const canTakeTour = hasModuleAccess(
    profile.role,
    profile.enabled_modules,
    "timeline",
  );
  const supabase = await createServerSupabaseClient();

  const [
    params,
    workspaceSettings,
    members,
    storageUsage,
    totalRenderedHours,
    resolvedAvatarUrl,
    approvedDocsRes,
    feedPostsRes,
    rawPendingCount,
    rawInviteCodeStatus,
    rawGuestInviteCodeStatus,
    auditLogs,
    rawTeamProgress,
  ] = await Promise.all([
    searchParams,
    getPublicWorkspaceSettings(),
    getWorkspaceMembers(),
    isAdmin ? getWorkspaceStorageUsage() : Promise.resolve(null),
    tracksOjtHours ? getInternTotalRenderedHours(user.id) : Promise.resolve(0),
    resolveAvatarUrl(profile.avatar_url),
    tracksOjtHours
      ? supabase
          .from("photos")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("status", "approved")
      : Promise.resolve({ count: 0 }),
    canSeeFeed
      ? supabase
          .from("feed_posts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
      : Promise.resolve({ count: 0 }),
    canReview ? getPendingReviewCount() : Promise.resolve(0),
    isAdmin ? getAdminInviteCodeStatus() : Promise.resolve(null),
    isAdmin ? getAdminGuestInviteCodeStatus() : Promise.resolve(null),
    isAdmin ? getRecentAuditLogs(25) : Promise.resolve([]),
    canReview ? fetchTeamProgressRaw() : Promise.resolve(null),
  ]);

  const shareLinks = canShareLinks
    ? await listManageableShareLinks(members)
    : [];

  const teamProgress =
    canReview && rawTeamProgress
      ? buildTeamProgressOverview(members, rawTeamProgress)
      : null;

  const internCount = members.filter((m) =>
    isOjtTrackedUser(m.role, m.enabled_modules),
  ).length;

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
    <div className="w-full space-y-6">
      <header className="hidden sm:block sm:border-b sm:border-border sm:pb-4">
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground">
          Settings
        </h1>
      </header>

      <SettingsTabs
        isAdmin={isAdmin}
        canReview={canReview}
        tracksOjtHours={tracksOjtHours}
        canShareLinks={canShareLinks}
        canTakeTour={canTakeTour}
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
          internCount,
          activeShareLinksCount,
          pendingReviewCount: rawPendingCount,
          storagePercentUsed: storageUsage?.percentUsed ?? null,
        }}
        profilePanel={
          <ProfileSettingsForm
            userId={user.id}
            role={profile.role}
            enabledModules={profile.enabled_modules ?? null}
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
          canShareLinks ? (
            <ShareLinkManager
              currentUserId={user.id}
              isAdmin={isAdmin}
              canCreateForInterns={canReview}
              members={members}
              initialLinks={shareLinks}
              serverNowMs={serverNowMs}
            />
          ) : undefined
        }
        progressPanel={
          !isAdmin && canReview && teamProgress ? (
            <TeamProgressCard overview={teamProgress} />
          ) : undefined
        }
        workspacePanel={
          isAdmin ? (
            <div className="space-y-6">
              <SystemAnnouncementForm
                initialAnnouncement={workspaceSettings.announcement}
              />
              {storageUsage ? <StorageUsageCard usage={storageUsage} /> : null}
              <WorkspaceCustomizationForm initialSettings={workspaceSettings} />
            </div>
          ) : undefined
        }
        teamPanel={
          isAdmin ? (
            <div className="space-y-6">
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
              <GuestInviteCodeCard
                workspaceName={workspaceSettings.workspace_name}
                initialStatus={
                  rawGuestInviteCodeStatus ?? {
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
