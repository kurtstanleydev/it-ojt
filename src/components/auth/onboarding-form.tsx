"use client";

import { AlertCircle, Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signOutWithTransition,
  startAuthTransition,
} from "@/lib/auth/auth-transition";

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
  const [joinMode, setJoinMode] = useState<"intern" | "guest">("intern");
  const [inviteCode, setInviteCode] = useState("");
  const [fullName, setFullName] = useState(defaultFullName);
  const [schoolName, setSchoolName] = useState("");
  const [programSection, setProgramSection] = useState("");
  const [studentId, setStudentId] = useState("");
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
          schoolName: joinMode === "intern" ? schoolName.trim() : "",
          programSection: joinMode === "intern" ? programSection.trim() : "",
          studentId: joinMode === "intern" ? studentId.trim() : "",
          ojtStartDate:
            joinMode === "intern" ? ojtStartDate || undefined : undefined,
          requiredHours:
            joinMode === "intern" ? Number(requiredHours) : undefined,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        landingPath?: string;
      };

      if (!response.ok) {
        setErrorMessage(
          payload.error ?? "Invalid invite code. Please try again.",
        );
        setIsSubmitting(false);
        return;
      }

      const targetPath = payload.landingPath || "/";
      startAuthTransition({
        mode: "signin",
        targetPath,
        label: targetPath === "/world" ? "Entering OJT World…" : "Entering workspace…",
      });
      router.replace(targetPath);
      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying invite code.");
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    const ok = await signOutWithTransition(router);
    if (!ok) {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-initial">
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
            Join {workspaceName}
          </h1>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {email}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            role="radiogroup"
            aria-label="Account type"
            className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-subtle/60 p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={joinMode === "intern"}
              onClick={() => {
                setJoinMode("intern");
                setErrorMessage("");
              }}
              className={`h-8 rounded-lg text-xs font-medium transition-colors duration-150 ${
                joinMode === "intern"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              OJT Intern
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={joinMode === "guest"}
              onClick={() => {
                setJoinMode("guest");
                setErrorMessage("");
              }}
              className={`h-8 rounded-lg text-xs font-medium transition-colors duration-150 ${
                joinMode === "guest"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Guest (World only)
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="invite-code">
              {joinMode === "guest" ? "Guest invite code" : "Invite code"}
            </Label>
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
              placeholder={
                joinMode === "guest" ? "e.g., WORLD-XXXX" : "e.g., IT-OJT-2026"
              }
              className="h-11 rounded-xl bg-surface px-3.5 font-mono text-base sm:h-10 sm:rounded-lg sm:text-[13px]"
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
              className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
            />
          </div>

          {joinMode === "intern" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="onboarding-school">School</Label>
                <Input
                  id="onboarding-school"
                  name="schoolName"
                  type="text"
                  enterKeyHint="next"
                  required
                  minLength={2}
                  maxLength={120}
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g., National College of Science & Technology"
                  className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="onboarding-program">Program / Section</Label>
                  <Input
                    id="onboarding-program"
                    name="programSection"
                    type="text"
                    enterKeyHint="next"
                    required
                    minLength={2}
                    maxLength={80}
                    value={programSection}
                    onChange={(e) => setProgramSection(e.target.value)}
                    placeholder="e.g., BSIT 4A"
                    className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="onboarding-student-id">Student ID</Label>
                  <Input
                    id="onboarding-student-id"
                    name="studentId"
                    type="text"
                    enterKeyHint="next"
                    required
                    minLength={2}
                    maxLength={40}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., 2022-00123"
                    className="h-11 rounded-xl bg-surface px-3.5 font-mono sm:h-10 sm:rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="ojt-start-date">OJT start date</Label>
                  <Input
                    id="ojt-start-date"
                    name="ojtStartDate"
                    type="date"
                    required
                    value={ojtStartDate}
                    onChange={(e) => setOjtStartDate(e.target.value)}
                    className="h-11 rounded-xl bg-surface px-3 font-mono tabular-nums sm:h-10 sm:rounded-lg"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="required-hours">Required hours</Label>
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
                      className="h-11 rounded-xl bg-surface pr-10 pl-3.5 font-mono tabular-nums sm:h-10 sm:rounded-lg"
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
            </>
          ) : null}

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
            Join workspace
          </Button>
        </form>
      </div>

      <div className="mt-auto border-t border-border pt-4 lg:mt-6">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-10 w-full rounded-xl sm:h-9 sm:rounded-lg"
          onClick={handleSignOut}
          disabled={isSigningOut}
        >
          {isSigningOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Switch account
        </Button>
      </div>
    </div>
  );
}
