import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/layout/workspace-nav";
import {
  checkProfileCompleteness,
  hasModuleAccess,
  isOjtTrackedUser,
} from "@/lib/auth/modules";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";
import { getPendingReviewCount } from "@/lib/photos/review-service";
import {
  clampSidebarWidth,
  parseUserUiPreferences,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_WIDTH_COOKIE_NAME,
} from "@/lib/preferences/ui-preferences";
import {
  computeOjtPaceProjection,
  getOjtWeekNumber,
  getTodayInManila,
} from "@/lib/time";
import { summarizeOjtProgress } from "@/lib/timeline/grouping";
import { getInternHoursMetrics } from "@/lib/timeline/queries";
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

  // Start profile-dependent lookups immediately once profile resolves so they
  // overlap with getInternHoursMetrics() and getPublicWorkspaceSettings().
  const authBundlePromise = getAuthUserAndProfile().then(async (auth) => {
    if (!auth.profile) {
      return {
        ...auth,
        resolvedAvatarUrl: null as string | null,
        pendingReviewCount: 0,
        hoursMetrics: { totalRendered: 0, loggedDays: [] as Array<{ log_date: string; rendered_hours: number }> },
      };
    }
    const tracksOjt = isOjtTrackedUser(
      auth.profile.role,
      auth.profile.enabled_modules,
    );
    const canReview =
      canReviewSubmissions(auth.profile.role) &&
      hasModuleAccess(auth.profile.role, auth.profile.enabled_modules, "review");
    const [resolvedAvatarUrl, pendingReviewCount, hoursMetrics] =
      await Promise.all([
        resolveAvatarUrl(auth.profile.avatar_url),
        canReview ? getPendingReviewCount() : Promise.resolve(0),
        tracksOjt
          ? getInternHoursMetrics(user.id)
          : Promise.resolve({ totalRendered: 0, loggedDays: [] }),
      ]);
    return { ...auth, resolvedAvatarUrl, pendingReviewCount, hoursMetrics };
  });

  const [
    { profile, profileError, resolvedAvatarUrl, pendingReviewCount, hoursMetrics },
    settings,
    cookieStore,
  ] = await Promise.all([
    authBundlePromise,
    getPublicWorkspaceSettings(),
    cookies(),
  ]);

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  if (!checkProfileCompleteness(profile).complete) {
    redirect("/complete-profile");
  }
  const uiPrefs = parseUserUiPreferences(profile.ui_preferences);
  const cookieCollapsed =
    cookieStore.get(SIDEBAR_COOKIE_NAME)?.value === "1";
  const initialSidebarCollapsed = uiPrefs.sidebarCollapsed ?? cookieCollapsed;
  const cookieWidthRaw = Number(
    cookieStore.get(SIDEBAR_WIDTH_COOKIE_NAME)?.value,
  );
  const initialSidebarWidth =
    uiPrefs.sidebarWidth ??
    (Number.isFinite(cookieWidthRaw) && cookieWidthRaw > 0
      ? clampSidebarWidth(cookieWidthRaw)
      : SIDEBAR_DEFAULT_WIDTH);

  const todayManila = getTodayInManila();
  const baseProgress = summarizeOjtProgress(
    hoursMetrics.totalRendered,
    Number(profile.required_hours),
  );
  const progress = summarizeOjtProgress(
    hoursMetrics.totalRendered,
    Number(profile.required_hours),
    computeOjtPaceProjection({
      loggedDays: hoursMetrics.loggedDays,
      remainingHours: baseProgress.remainingHours,
      todayManila,
    }),
  );
  const currentOjtWeek = getOjtWeekNumber(profile.ojt_start_date, todayManila);

  return (
    <div data-accent={settings.accent_preset}>
      <WorkspaceNav
        userId={user.id}
        workspaceName={settings.workspace_name}
        organizationName={settings.organization_name}
        fullName={profile.full_name}
        avatarUrl={resolvedAvatarUrl}
        role={profile.role}
        enabledModules={profile.enabled_modules ?? null}
        progress={progress}
        currentOjtWeek={currentOjtWeek}
        todayManila={todayManila}
        pendingReviewCount={pendingReviewCount}
        initialSidebarCollapsed={initialSidebarCollapsed}
        savedSidebarCollapsed={uiPrefs.sidebarCollapsed ?? null}
        initialSidebarWidth={initialSidebarWidth}
        savedSidebarWidth={uiPrefs.sidebarWidth ?? null}
        savedTheme={uiPrefs.theme ?? null}
        tutorialCompletedAt={uiPrefs.tutorialCompletedAt ?? null}
        announcement={settings.announcement}
      >
        {children}
      </WorkspaceNav>
    </div>
  );
}
