import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeamFeedClient } from "@/components/feed/team-feed-client";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  enforceProfileModuleAccess,
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { getFeedPageData } from "@/lib/feed/feed-service";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";

export const metadata: Metadata = {
  title: "Team Feed · IT OJT Documentation",
};

export default async function FeedPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const [{ profile, profileError, resolvedAvatarUrl }, initialData] =
    await Promise.all([
      getAuthUserAndProfile().then(async (res) => ({
        ...res,
        resolvedAvatarUrl: res.profile
          ? await resolveAvatarUrl(res.profile.avatar_url)
          : null,
      })),
      getFeedPageData({ currentUserId: user.id, includeSidebar: true }),
    ]);

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  enforceProfileModuleAccess(profile, "feed");

  return (
    <TeamFeedClient
      initialPosts={initialData.posts}
      initialNextCursor={initialData.nextCursor}
      initialSidebar={initialData.sidebar}
      currentUserId={user.id}
      currentUserName={profile.full_name}
      currentUserAvatarUrl={resolvedAvatarUrl}
      isAdmin={profile.role === "admin"}
      canViewStaffPosts={canReviewSubmissions(profile.role)}
      serverNowIso={new Date().toISOString()}
    />
  );
}
