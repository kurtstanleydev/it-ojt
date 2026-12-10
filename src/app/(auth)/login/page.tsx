import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { sanitizeNextPath } from "@/lib/auth/redirects";

export const metadata: Metadata = {
  title: "Sign in · IT OJT Documentation",
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next, "/");
  const initialError =
    params.error === "auth_callback_failed"
      ? "Sign-in link expired or failed. Please sign in again."
      : "";

  return <LoginForm nextPath={nextPath} initialError={initialError} />;
}
