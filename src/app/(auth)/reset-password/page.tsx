import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getAuthUserAndProfile } from "@/lib/auth/session";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Set new password · ${settings.workspace_name}`,
  };
}

export default async function ResetPasswordPage() {
  const { user, profile } = await getAuthUserAndProfile();

  return (
    <ResetPasswordForm
      hasSession={Boolean(user)}
      hasProfile={Boolean(profile)}
    />
  );
}
