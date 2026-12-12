import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeamFeedClient } from "@/components/feed/team-feed-client";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { getFeedPageData } from "@/lib/feed/feed-service";

export const metadata: Metadata = {
  title: "Team Feed · IT OJT Documentation",
};

export default async function FeedPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const [{ profile, profileError }, initialData] = await Promise.all([
    getAuthUserAndProfile(),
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

  return (
    <TeamFeedClient
      initialPosts={initialData.posts}
      initialNextCursor={initialData.nextCursor}
      initialSidebar={initialData.sidebar}
      currentUserId={user.id}
      currentUserName={profile.full_name}
      isAdmin={profile.role === "admin"}
      serverNowIso={new Date().toISOString()}
    />
  );
}
