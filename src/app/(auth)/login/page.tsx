import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Sign in · ${settings.workspace_name}`,
  };
}

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [params, settings] = await Promise.all([
    searchParams,
    getPublicWorkspaceSettings(),
  ]);
  const nextPath = sanitizeNextPath(params.next, "/");
  const initialError =
    params.error === "auth_callback_failed"
      ? "Sign-in link expired or failed. Please try again."
      : "";

  return (
    <LoginForm
      nextPath={nextPath}
      initialError={initialError}
      workspaceName={settings.workspace_name}
    />
  );
}
