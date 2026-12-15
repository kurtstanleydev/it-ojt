"use client";

import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";

interface ForgotPasswordFormProps {
  initialError?: string;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm({
  initialError = "",
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState(initialError);

  const isCoolingDown = cooldown > 0;
  useEffect(() => {
    if (!isCoolingDown) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCoolingDown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || cooldown > 0) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const supabase = await loadBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo,
      });

      if (error && error.status === 429) {
        setErrorMessage("Too many reset attempts. Please wait a minute and try again.");
        setIsSubmitting(false);
        return;
      }

      // Always show a generic confirmation to avoid disclosing registered emails.
      setSentEmail(trimmed);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setIsSubmitting(false);
    } catch {
      setErrorMessage("Unable to connect right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/login"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
          Reset password
        </h1>
      </div>

      {sentEmail ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-xs"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-medium text-foreground">Check your inbox</p>
            <p className="text-muted-foreground">
              If an account exists for{" "}
              <span className="font-mono text-foreground">{sentEmail}</span>, a
              reset link is on its way. Check spam if it doesn&apos;t arrive in
              a minute.
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">Email</Label>
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="send"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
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
          disabled={isSubmitting || cooldown > 0}
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {cooldown > 0
            ? `Resend link in ${cooldown}s`
            : sentEmail
              ? "Send another link"
              : "Send reset link"}
        </Button>
      </form>
    </div>
  );
}
