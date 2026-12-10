"use client";

import { AlertCircle, KeyRound, Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OnboardingFormProps {
  email: string;
  defaultFullName: string;
}

export function OnboardingForm({
  email,
  defaultFullName,
}: OnboardingFormProps) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [fullName, setFullName] = useState(defaultFullName);
  const [ojtStartDate, setOjtStartDate] = useState("");
  const [requiredHours, setRequiredHours] = useState("486");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/auth/verify-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inviteCode: inviteCode.trim(),
          fullName: fullName.trim(),
          ojtStartDate: ojtStartDate || undefined,
          requiredHours: Number(requiredHours),
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setErrorMessage(
          payload.error ?? "Unable to verify invite code. Please try again.",
        );
        setIsSubmitting(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying invite code.");
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Enter team invite code
        </h1>
        <p className="text-sm text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{email}</span>.
          Verify your invite code to unlock the OJT workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="invite-code">Team invite code</Label>
          <Input
            id="invite-code"
            name="inviteCode"
            type="text"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="next"
            required
            minLength={4}
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="Ask your OJT team admin"
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onboarding-name">Full name</Label>
          <Input
            id="onboarding-name"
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
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ojt-start-date">OJT start date</Label>
            <Input
              id="ojt-start-date"
              name="ojtStartDate"
              type="date"
              value={ojtStartDate}
              onChange={(e) => setOjtStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="required-hours">Target hours</Label>
            <Input
              id="required-hours"
              name="requiredHours"
              type="number"
              inputMode="decimal"
              min={1}
              max={5000}
              step="0.5"
              required
              value={requiredHours}
              onChange={(e) => setRequiredHours(e.target.value)}
              className="font-mono tabular-nums"
            />
          </div>
        </div>

        <div aria-live="polite">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          Join workspace
        </Button>
      </form>

      <div className="border-t border-border pt-4">
        <Button
          type="button"
          variant="ghost"
          className="w-full text-muted-foreground"
          onClick={handleSignOut}
          disabled={isSigningOut}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Use a different account
        </Button>
      </div>
    </div>
  );
}
