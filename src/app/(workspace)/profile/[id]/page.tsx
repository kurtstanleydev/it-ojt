import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MemberProfileView } from "@/components/profile/member-profile-view";
import {
  getDefaultLandingPath,
  hasModuleAccess,
} from "@/lib/auth/modules";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { parseProfileReturnSource } from "@/lib/profile/profile-links";
import { getMemberProfilePageData } from "@/lib/profile/profile-queries";
import { sanitizeMemberIdParam } from "@/lib/timeline/queries";

interface MemberProfilePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; from?: string }>;
}

export async function generateMetadata({
  params,
}: MemberProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const safeId = sanitizeMemberIdParam(id);
  if (!safeId) {
    return { title: "Profile not found · IT OJT Documentation" };
  }
  return {
    title: "Member Profile · IT OJT Documentation",
  };
}

export default async function MemberProfilePage({
  params,
  searchParams,
}: MemberProfilePageProps) {
  const [user, { id }, query] = await Promise.all([
    getAuthenticatedUser(),
    params,
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  const targetUserId = sanitizeMemberIdParam(id);
  if (!targetUserId) {
    notFound();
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

  const viewerCanSeeTimeline = hasModuleAccess(
    profile.role,
    profile.enabled_modules,
    "timeline",
  );
  const viewerCanSeeFeed = hasModuleAccess(
    profile.role,
    profile.enabled_modules,
    "feed",
  );

  if (!viewerCanSeeTimeline && !viewerCanSeeFeed && targetUserId !== user.id) {
    redirect(getDefaultLandingPath(profile.role, profile.enabled_modules));
  }

  const data = await getMemberProfilePageData({
    targetUserId,
    viewerUserId: user.id,
    includeTimeline: viewerCanSeeTimeline,
    includeFeed: viewerCanSeeFeed,
  });

  if (!data) {
    notFound();
  }

  const initialTab =
    query.tab === "docs" && viewerCanSeeTimeline ? "docs" : "posts";
  const returnSource = parseProfileReturnSource(query.from);

  return (
    <MemberProfileView
      data={data}
      currentUserId={user.id}
      currentUserName={profile.full_name}
      isAdmin={profile.role === "admin"}
      viewerCanSeeTimeline={viewerCanSeeTimeline}
      viewerCanSeeFeed={viewerCanSeeFeed}
      initialTab={initialTab}
      returnSource={returnSource}
      serverNowIso={new Date().toISOString()}
    />
  );
}
