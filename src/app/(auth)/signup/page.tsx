import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicWorkspaceSettings();
  return {
    title: `Create account · ${settings.workspace_name}`,
  };
}

export default async function SignupPage() {
  const settings = await getPublicWorkspaceSettings();
  return <SignupForm workspaceName={settings.workspace_name} />;
}
