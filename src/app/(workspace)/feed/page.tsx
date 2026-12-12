import type { Metadata } from "next";
import { TeamFeedClient } from "@/components/feed/team-feed-client";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getFeedPageData } from "@/lib/feed/feed-service";

export const metadata: Metadata = {
  title: "Team Feed · IT OJT Documentation",
};

export default async function FeedPage() {
  const { user, profile } = await requireWorkspaceMember();
  const [initialData, serverNowIso] = await Promise.all([
    getFeedPageData({ currentUserId: user.id, includeSidebar: true }),
    Promise.resolve(new Date().toISOString()),
  ]);

  return (
    <TeamFeedClient
      initialPosts={initialData.posts}
      initialNextCursor={initialData.nextCursor}
      initialSidebar={initialData.sidebar}
      currentUserId={user.id}
      currentUserName={profile.full_name}
      isAdmin={profile.role === "admin"}
      serverNowIso={serverNowIso}
    />
  );
}
