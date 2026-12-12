import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/layout/workspace-nav";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { getPendingReviewCount } from "@/lib/photos/review-service";
import { getOjtWeekNumber, getTodayInManila } from "@/lib/time";
import { summarizeOjtProgress } from "@/lib/timeline/grouping";
import { getInternTotalRenderedHours } from "@/lib/timeline/queries";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export default async function WorkspaceLayout({
  children,
}: WorkspaceLayoutProps) {
  // Local asymmetric JWKS verification (<1ms) lets us parallelize profile,
  // rendered hours, and workspace settings in a single server round-trip.
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const [{ profile, profileError }, totalRendered, settings, rawPendingCount] =
    await Promise.all([
      getAuthUserAndProfile(),
      getInternTotalRenderedHours(user.id),
      getPublicWorkspaceSettings(),
      getPendingReviewCount(),
    ]);

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  const pendingReviewCount = profile.role === "admin" ? rawPendingCount : 0;

  const progress = summarizeOjtProgress(
    totalRendered,
    Number(profile.required_hours),
  );
  const todayManila = getTodayInManila();
  const currentOjtWeek = getOjtWeekNumber(profile.ojt_start_date, todayManila);

  return (
    <div data-accent={settings.accent_preset}>
      <WorkspaceNav
        workspaceName={settings.workspace_name}
        organizationName={settings.organization_name}
        fullName={profile.full_name}
        role={profile.role}
        progress={progress}
        currentOjtWeek={currentOjtWeek}
        todayManila={todayManila}
        pendingReviewCount={pendingReviewCount}
      >
        {children}
      </WorkspaceNav>
    </div>
  );
}
