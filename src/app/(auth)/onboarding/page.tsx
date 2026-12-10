import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Join · ${settings.workspace_name}`,
  };
}

function extractDefaultName(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object") {
    return "";
  }
  const record = metadata as Record<string, unknown>;
  const name = record.full_name ?? record.name;
  return typeof name === "string" ? name : "";
}

export default async function OnboardingPage() {
  const [{ user, profile }, settings] = await Promise.all([
    getAuthUserAndProfile(),
    getPublicWorkspaceSettings(),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (profile) {
    redirect("/");
  }

  return (
    <OnboardingForm
      email={user.email ?? "your account"}
      defaultFullName={extractDefaultName(user.user_metadata)}
      workspaceName={settings.workspace_name}
      defaultRequiredHours={settings.default_required_hours}
    />
  );
}
