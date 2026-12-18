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

interface CompleteProfileFormProps {
  email: string;
  workspaceName: string;
  landingPath: string;
  requiresOjtFields: boolean;
  missingFields: string[];
  initialValues: {
    fullName: string;
    headline: string;
    bio: string;
    adviserName: string;
    schoolName: string;
    programSection: string;
    studentId: string;
    ojtStartDate: string;
    requiredHours: number;
  };
}

export function CompleteProfileForm({
  email,
  workspaceName,
  landingPath,
  requiresOjtFields,
  missingFields,
  initialValues,
}: CompleteProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialValues.fullName);
  const [schoolName, setSchoolName] = useState(initialValues.schoolName);
  const [programSection, setProgramSection] = useState(
    initialValues.programSection,
  );
  const [studentId, setStudentId] = useState(initialValues.studentId);
  const [ojtStartDate, setOjtStartDate] = useState(initialValues.ojtStartDate);
  const [requiredHours, setRequiredHours] = useState(
    String(initialValues.requiredHours),
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (fullName.trim().length < 2) {
      setErrorMessage("Enter your full name.");
      return;
    }

    if (requiresOjtFields) {
      if (schoolName.trim().length < 2) {
        setErrorMessage("Enter your school name.");
        return;
      }
      if (programSection.trim().length < 2) {
        setErrorMessage("Enter your program and section.");
        return;
      }
      if (studentId.trim().length < 2) {
        setErrorMessage("Enter your student ID.");
        return;
      }
      if (!ojtStartDate.trim()) {
        setErrorMessage("Select your OJT start date.");
        return;
      }
      const hrs = Number(requiredHours);
      if (!Number.isFinite(hrs) || hrs <= 0) {
        setErrorMessage("Enter a valid required hours target.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          headline: initialValues.headline,
          bio: initialValues.bio,
          adviserName: initialValues.adviserName,
          schoolName: schoolName.trim(),
          programSection: programSection.trim(),
          studentId: studentId.trim(),
          ojtStartDate: ojtStartDate || null,
          requiredHours: Number(requiredHours) || initialValues.requiredHours,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save your profile.");
        setIsSubmitting(false);
        return;
      }

      startAuthTransition({
        mode: "signin",
        targetPath: landingPath,
        label: "Entering workspace…",
      });
      router.replace(landingPath);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving your profile.");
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
            Complete your profile
          </h1>
          <p className="text-xs text-muted-foreground">
            Fill in your required {workspaceName} details to continue
            {missingFields.length > 0
              ? ` (${missingFields.join(", ")})`
              : ""}
            .
          </p>
          {email ? (
            <p className="truncate font-mono text-xs text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="complete-name">Full name</Label>
            <Input
              id="complete-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className="h-11 rounded-xl bg-surface px-3.5 sm:h-10 sm:rounded-lg"
            />
          </div>

          {requiresOjtFields ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="complete-school">School</Label>
                <Input
                  id="complete-school"
                  type="text"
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
                  <Label htmlFor="complete-program">Program / Section</Label>
                  <Input
                    id="complete-program"
                    type="text"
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
                  <Label htmlFor="complete-student-id">Student ID</Label>
                  <Input
                    id="complete-student-id"
                    type="text"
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
                  <Label htmlFor="complete-start-date">OJT start date</Label>
                  <Input
                    id="complete-start-date"
                    type="date"
                    required
                    value={ojtStartDate}
                    onChange={(e) => setOjtStartDate(e.target.value)}
                    className="h-11 rounded-xl bg-surface px-3 font-mono tabular-nums sm:h-10 sm:rounded-lg"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="complete-hours">Required hours</Label>
                  <div className="relative">
                    <Input
                      id="complete-hours"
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
            Save &amp; continue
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
