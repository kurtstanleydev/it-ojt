import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Reset password · ${settings.workspace_name}`,
  };
}

interface ForgotPasswordPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;
  const initialError =
    params.error === "reset_link_expired"
      ? "That password reset link is invalid or has expired. Request a new one below."
      : "";

  return <ForgotPasswordForm initialError={initialError} />;
}
