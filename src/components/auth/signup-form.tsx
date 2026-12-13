"use client";

import { AlertCircle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startAuthTransition } from "@/lib/auth/auth-transition";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";

interface SignupFormProps {
  workspaceName?: string;
}

export function SignupForm({ workspaceName: _workspaceName }: SignupFormProps) {
  void _workspaceName;
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const supabase = await loadBrowserSupabaseClient();
      const emailRedirectTo = new URL(
        "/auth/callback?next=/onboarding",
        window.location.origin,
      ).toString();

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo,
        },
      });

      if (error) {
        setErrorMessage(
          "Unable to create account. Check your email or sign in instead.",
        );
        setIsSubmitting(false);
        return;
      }

      if (data.session) {
        startAuthTransition({
          mode: "signin",
          targetPath: "/onboarding",
          label: "Setting up workspace…",
        });
        router.replace("/onboarding");
        router.refresh();
        return;
      }

      setNeedsEmailConfirmation(true);
      setIsSubmitting(false);
    } catch {
      setErrorMessage("Unable to connect right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  if (needsEmailConfirmation) {
    return (
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-status-success">
          <Check className="h-4 w-4" aria-hidden="true" />
          Confirmation sent
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            Confirm your email
          </h1>
          <p className="text-xs text-muted-foreground">
            Check{" "}
            <span className="font-medium text-foreground">{email.trim()}</span>{" "}
            for your confirmation link.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-initial">
      <div className="space-y-5">
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
          Create account
        </h1>

        <GoogleAuthButton
          label="Continue with Google"
          nextPath="/onboarding"
          onError={setErrorMessage}
        />

        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-border" />
          <span className="bg-canvas px-3 text-xs text-muted-foreground">or</span>
          <div className="w-full border-t border-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full name</Label>
            <Input
              id="signup-name"
              name="fullName"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <div className="relative">
              <Input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                enterKeyHint="done"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-11 rounded-xl bg-surface pr-11 pl-3.5 sm:h-10 sm:rounded-lg"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-xl text-muted-foreground transition-colors duration-120 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-10 sm:rounded-r-lg"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div aria-live="polite">
            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive sm:rounded-lg"
              >
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            ) : null}
          </div>

          <Button
            type="submit"
            className="h-11 w-full rounded-xl text-sm font-semibold active:scale-[0.99] sm:h-10 sm:rounded-lg sm:text-[13px]"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            Create account
          </Button>
        </form>
      </div>

      <p className="mt-auto pt-8 text-center text-[13px] text-muted-foreground lg:mt-6 lg:pt-0 lg:text-xs">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
