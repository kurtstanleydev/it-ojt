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
  workspaceName?: string;
  defaultRequiredHours?: number;
}

export function OnboardingForm({
  email,
  defaultFullName,
  workspaceName = "workspace",
  defaultRequiredHours = 486,
}: OnboardingFormProps) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [fullName, setFullName] = useState(defaultFullName);
  const [ojtStartDate, setOjtStartDate] = useState("");
  const [requiredHours, setRequiredHours] = useState(
    String(defaultRequiredHours),
  );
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
          payload.error ?? "Invalid invite code. Please try again.",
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
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-primary">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Join {workspaceName}
          </h1>
          <p className="text-[13px] text-muted-foreground">
            Enter your team invite code to unlock the workspace.
          </p>
          <p className="truncate pt-1 text-xs text-muted-foreground">
            Signed in as{" "}
            <span className="font-mono text-[11px] font-medium text-foreground">
              {email}
            </span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="invite-code">Invite code</Label>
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
            placeholder="e.g., IT-OJT-2026"
            className="font-mono text-base sm:text-[13px]"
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
            <Label htmlFor="ojt-start-date">
              OJT start date{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id="ojt-start-date"
              name="ojtStartDate"
              type="date"
              value={ojtStartDate}
              onChange={(e) => setOjtStartDate(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="required-hours">Target hours</Label>
            <div className="relative">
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
                className="pr-10 tabular-nums"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
              >
                hrs
              </span>
            </div>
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
          {isSigningOut ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden="true" />
          )}
          Switch account
        </Button>
      </div>
    </div>
  );
}
