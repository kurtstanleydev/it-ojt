"use client";

import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startAuthTransition } from "@/lib/auth/auth-transition";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";

interface ResetPasswordFormProps {
  hasSession: boolean;
  hasProfile: boolean;
}

export function ResetPasswordForm({
  hasSession,
  hasProfile,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!hasSession) {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            Reset link expired
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Open the password reset link from your email again, or request a
            fresh link below.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = await loadBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrorMessage(error.message || "Unable to update password.");
        setIsSubmitting(false);
        return;
      }

      setIsDone(true);
      setIsSubmitting(false);
      const destination = hasProfile ? "/" : "/onboarding";
      startAuthTransition({
        mode: "signin",
        targetPath: destination,
        label: "Password updated…",
      });
      router.replace(destination);
      router.refresh();
    } catch {
      setErrorMessage("Unable to connect right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        {hasProfile ? (
          <Link
            href="/settings"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:text-foreground"
          >
            ← Back to settings
          </Link>
        ) : null}
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
          Choose a new password
        </h1>
      </div>

      {isDone ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-xs"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
            aria-hidden="true"
          />
          <p className="text-foreground">
            Password updated. Redirecting you to the workspace…
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-password">New password</Label>
            <div className="relative">
              <Input
                id="reset-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                enterKeyHint="next"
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

          <div className="space-y-1.5">
            <Label htmlFor="reset-password-confirm">Confirm password</Label>
            <Input
              id="reset-password-confirm"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="done"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
            />
          </div>

          <div aria-live="polite">
            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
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
              <Loader2
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            Save new password
          </Button>
        </form>
      )}
    </div>
  );
}
