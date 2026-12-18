import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WorldWorkspace } from "@/components/world/world-workspace";
import {
  enforceProfileModuleAccess,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import { getWorldInitialData } from "@/lib/world/world-queries";

export const metadata: Metadata = {
  title: "OJT World · IT OJT Documentation",
};

export default async function WorldPage() {
  const { user, profile } = await getAuthUserAndProfile();
  if (!user) {
    redirect("/login");
  }
  if (!profile) {
    redirect("/onboarding");
  }

  enforceProfileModuleAccess(profile, "world");

  const initialData = await getWorldInitialData({
    currentUserId: user.id,
    role: profile.role,
    enabledModules: profile.enabled_modules,
    rawUiPreferences: profile.ui_preferences,
  });

  return <WorldWorkspace initialData={initialData} />;
}
