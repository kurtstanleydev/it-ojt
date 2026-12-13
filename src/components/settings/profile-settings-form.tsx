"use client";

import {
  AlertCircle,
  ArrowUpRight,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { PracticumFields } from "@/components/settings/practicum-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signOutWithTransition } from "@/lib/auth/auth-transition";
import { confirmAction } from "@/lib/ui/confirm";
import type { SavedTheme } from "@/lib/preferences/constants";
import { switchThemeWithTransition } from "@/lib/preferences/theme-transition";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface ProfileSettingsFormProps {
  userId: string;
  role: ProfileRole;
  initialFullName: string;
  initialHeadline?: string;
  initialBio?: string;
  initialSchoolName?: string;
  initialProgramSection?: string;
  initialStudentId?: string;
  initialAdviserName?: string;
  initialOjtStartDate: string | null;
  initialRequiredHours: number;
  avatarUrl?: string | null;
  email: string;
}

export function ProfileSettingsForm({
  userId,
  role,
  initialFullName,
  initialHeadline = "",
  initialBio = "",
  initialSchoolName = "",
  initialProgramSection = "",
  initialStudentId = "",
  initialAdviserName = "",
  initialOjtStartDate,
  initialRequiredHours,
  avatarUrl,
  email,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [fullName, setFullName] = useState(initialFullName);
  const [headline, setHeadline] = useState(initialHeadline);
  const [bio, setBio] = useState(initialBio);
  const [schoolName, setSchoolName] = useState(initialSchoolName);
  const [programSection, setProgramSection] = useState(initialProgramSection);
  const [studentId, setStudentId] = useState(initialStudentId);
  const [adviserName, setAdviserName] = useState(initialAdviserName);
  const [ojtStartDate, setOjtStartDate] = useState(initialOjtStartDate ?? "");
  const [requiredHours, setRequiredHours] = useState(
    String(initialRequiredHours),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    fullName: initialFullName,
    headline: initialHeadline,
    bio: initialBio,
    schoolName: initialSchoolName,
    programSection: initialProgramSection,
    studentId: initialStudentId,
    adviserName: initialAdviserName,
    ojtStartDate: initialOjtStartDate ?? "",
    requiredHours: String(initialRequiredHours),
  }));
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    fullName.trim() !== savedSnapshot.fullName.trim() ||
    headline.trim() !== savedSnapshot.headline.trim() ||
    bio.trim() !== savedSnapshot.bio.trim() ||
    schoolName.trim() !== savedSnapshot.schoolName.trim() ||
    programSection.trim() !== savedSnapshot.programSection.trim() ||
    studentId.trim() !== savedSnapshot.studentId.trim() ||
    adviserName.trim() !== savedSnapshot.adviserName.trim() ||
    ojtStartDate !== savedSnapshot.ojtStartDate ||
    requiredHours !== savedSnapshot.requiredHours;

  function handleSelectTheme(nextTheme: SavedTheme) {
    if (resolvedTheme === nextTheme) return;
    switchThemeWithTransition(nextTheme, setTheme, true);
  }

  async function handleSignOut() {
    const confirmed = await confirmAction({
      title: "Sign out?",
      description:
        "You'll need to sign back in to log shifts or upload documentation.",
      confirmLabel: "Sign out",
      tone: "destructive",
    });
    if (!confirmed) return;
    setIsSigningOut(true);
    const ok = await signOutWithTransition(router);
    if (!ok) {
      setIsSigningOut(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          headline: headline.trim(),
          bio: bio.trim(),
          schoolName: schoolName.trim(),
          programSection: programSection.trim(),
          studentId: studentId.trim(),
          adviserName: adviserName.trim(),
          ojtStartDate: ojtStartDate || null,
          requiredHours: Number(requiredHours),
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save profile.");
        setIsSaving(false);
        return;
      }

      setSavedSnapshot({
        fullName: fullName.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
        schoolName: schoolName.trim(),
        programSection: programSection.trim(),
        studentId: studentId.trim(),
        adviserName: adviserName.trim(),
        ojtStartDate,
        requiredHours,
      });
      setStatusMessage("Profile saved");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving profile.");
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Profile Photo & Identity Card */}
      <section className="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold text-foreground">
                {savedSnapshot.fullName}
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {role === "admin" ? (
                  <ShieldCheck
                    className="h-3 w-3 text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                {role === "admin" ? "Admin" : "Intern"}
              </span>
            </div>
            {email ? (
              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                {email}
              </p>
            ) : null}
          </div>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-8 w-full shrink-0 sm:w-auto"
          >
            <Link
              href={buildMemberProfileHref(userId, {
                from: "profile-settings",
              })}
            >
              View public profile
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="border-t border-border/75 pt-4">
          <AvatarUploader
            userId={userId}
            name={fullName || initialFullName}
            initialAvatarUrl={avatarUrl}
          />
        </div>
      </section>

      {/* Profile Form Card */}
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="border-b border-border/80 px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold text-foreground">
            Personal &amp; OJT details
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="settings-name">Full name</Label>
            <Input
              id="settings-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setStatusMessage("");
              }}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="settings-headline">Role / Track</Label>
            <Input
              id="settings-headline"
              name="headline"
              type="text"
              maxLength={80}
              value={headline}
              placeholder="e.g. Full-Stack Intern, IT Support"
              onChange={(e) => {
                setHeadline(e.target.value);
                setStatusMessage("");
              }}
            />
          </div>

          <div className="min-w-0 space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="settings-bio">Short bio</Label>
              <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                {bio.length}/300
              </span>
            </div>
            <textarea
              id="settings-bio"
              name="bio"
              rows={2}
              maxLength={300}
              value={bio}
              placeholder="School, department, or what you're focusing on during OJT…"
              onChange={(e) => {
                setBio(e.target.value);
                setStatusMessage("");
              }}
              className="flex min-h-[68px] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 [field-sizing:content] sm:text-[13px]"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="settings-start-date">OJT start date</Label>
            <Input
              id="settings-start-date"
              name="ojtStartDate"
              type="date"
              value={ojtStartDate}
              onChange={(e) => {
                setOjtStartDate(e.target.value);
                setStatusMessage("");
              }}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="settings-required-hours">Required hours</Label>
            <div className="relative">
              <Input
                id="settings-required-hours"
                name="requiredHours"
                type="number"
                inputMode="decimal"
                min={1}
                max={5000}
                step={0.5}
                required
                value={requiredHours}
                onChange={(e) => {
                  setRequiredHours(e.target.value);
                  setStatusMessage("");
                }}
                className="pr-10 font-mono tabular-nums"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
              >
                hrs
              </span>
            </div>
          </div>

          <PracticumFields
            schoolName={schoolName}
            programSection={programSection}
            studentId={studentId}
            adviserName={adviserName}
            onChange={(field, value) => {
              setStatusMessage("");
              if (field === "schoolName") setSchoolName(value);
              else if (field === "programSection") setProgramSection(value);
              else if (field === "studentId") setStudentId(value);
              else setAdviserName(value);
            }}
          />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-border bg-subtle/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
          <div aria-live="polite" className="min-h-5 text-xs">
            {errorMessage ? (
              <span
                role="alert"
                className="inline-flex items-center gap-1.5 text-destructive"
              >
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                {errorMessage}
              </span>
            ) : statusMessage ? (
              <span className="inline-flex items-center gap-1 font-medium text-status-success">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {statusMessage}
              </span>
            ) : isDirty ? (
              <span className="text-muted-foreground">Unsaved changes</span>
            ) : null}
          </div>

          <Button
            type="submit"
            size="sm"
            variant={isDirty ? "default" : "outline"}
            disabled={isSaving || !isDirty}
            className="h-9 w-full sm:h-8 sm:w-auto"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            {isDirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </form>

      {/* Appearance Card */}
      <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:px-5">
        <h3 className="text-sm font-semibold text-foreground">Appearance</h3>

        <div
          role="group"
          aria-label="Color theme"
          className="inline-grid h-8 grid-cols-2 items-center rounded-lg bg-subtle/80 p-0.5"
        >
          {(
            [
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = (resolvedTheme ?? "light") === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectTheme(id)}
                className={cn(
                  "inline-flex h-full items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "seg-active"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    id === "dark" && active && "text-amber-300",
                  )}
                  aria-hidden="true"
                />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Session / Sign Out Card */}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0 space-y-0.5">
          <h3 className="text-sm font-semibold text-foreground">Session</h3>
          <p className="truncate text-xs text-muted-foreground">
            {email ? `Signed in as ${email}` : "Signed in to this workspace"}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 w-full shrink-0 sm:h-8 sm:w-auto"
          >
            <Link href="/reset-password">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Change password
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="h-9 w-full shrink-0 text-destructive hover:text-destructive sm:h-8 sm:w-auto"
          >
            {isSigningOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}
