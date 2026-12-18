import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CompleteProfileForm } from "@/components/auth/complete-profile-form";
import {
  checkProfileCompleteness,
  getDefaultLandingPath,
} from "@/lib/auth/modules";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Complete Profile · ${settings.workspace_name}`,
  };
}

export default async function CompleteProfilePage() {
  const [{ user, profile }, settings] = await Promise.all([
    getAuthUserAndProfile(),
    getPublicWorkspaceSettings(),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  const check = checkProfileCompleteness(profile);
  const landingPath = getDefaultLandingPath(
    profile.role,
    profile.enabled_modules,
  );
  if (check.complete) {
    redirect(landingPath);
  }

  return (
    <CompleteProfileForm
      email={user.email ?? ""}
      workspaceName={settings.workspace_name}
      landingPath={landingPath}
      requiresOjtFields={check.requiresOjtFields}
      missingFields={check.missing}
      initialValues={{
        fullName: profile.full_name,
        headline: profile.headline,
        bio: profile.bio,
        adviserName: profile.adviser_name,
        schoolName: profile.school_name,
        programSection: profile.program_section,
        studentId: profile.student_id,
        ojtStartDate: profile.ojt_start_date ?? "",
        requiredHours:
          Number(profile.required_hours) > 0
            ? Number(profile.required_hours)
            : settings.default_required_hours,
      }}
    />
  );
}
