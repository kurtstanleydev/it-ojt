"use client";

import { AlertCircle, ArrowUpRight, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AccountSessionSection } from "@/components/settings/account-session-section";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { PracticumFields } from "@/components/settings/practicum-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RoleBadge } from "@/components/ui/role-badge";
import { getRoleSummary, isInternTrackedRole } from "@/lib/auth/roles";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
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
  const tracksOjtHours = isInternTrackedRole(role);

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
          requiredHours: Number(requiredHours) || initialRequiredHours || 486,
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
    <div className="space-y-0">
      {/* Identity Masthead */}
      <section className="space-y-5 pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                {savedSnapshot.fullName}
              </h2>
              <RoleBadge role={role} />
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {getRoleSummary(role)}
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 w-full shrink-0 sm:h-8 sm:w-auto"
          >
            <Link
              href={buildMemberProfileHref(userId, {
                from: "profile-settings",
              })}
            >
              Public profile
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center sm:gap-8">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
              Profile photo
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Square avatar shown on shifts, feed, and directory.
            </p>
          </div>
          <AvatarUploader
            userId={userId}
            name={fullName || initialFullName}
            initialAvatarUrl={avatarUrl}
          />
        </div>
      </section>

      {/* Editorial Hairline Profile Form */}
      <form onSubmit={handleSubmit} className="divide-y divide-border border-t border-border">
        {/* Section 1: Personal Identity */}
        <section className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
              Profile details
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Shown across timeline entries, team directory, and feed posts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <Label htmlFor="settings-headline">
                {tracksOjtHours ? "Role / Track" : "Title / Department"}
              </Label>
              <Input
                id="settings-headline"
                name="headline"
                type="text"
                maxLength={80}
                value={headline}
                placeholder={
                  tracksOjtHours
                    ? "e.g. Full-Stack Intern, IT Support"
                    : "e.g. Senior Engineer, IT Department Lead"
                }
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
                placeholder={
                  tracksOjtHours
                    ? "School, department, or what you're focusing on during OJT…"
                    : "Team, area of mentorship, or office hours…"
                }
                onChange={(e) => {
                  setBio(e.target.value);
                  setStatusMessage("");
                }}
                className="flex min-h-[72px] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 [field-sizing:content] sm:text-[13px]"
              />
            </div>
          </div>
        </section>

        {/* Section 2: OJT Schedule (Interns & Admin-Interns only) */}
        {tracksOjtHours ? (
          <section className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
            <div>
              <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
                OJT schedule
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Used to compute week numbers, pace estimates, and DTR totals.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            </div>
          </section>
        ) : null}

        {/* Section 3: School & Practicum Metadata (Interns & Admin-Interns only) */}
        {tracksOjtHours ? (
          <section className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8">
            <div>
              <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
                School &amp; practicum
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Printed in the header of your exported DTR reports.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PracticumFields
                schoolName={schoolName}
                programSection={programSection}
                studentId={studentId}
                adviserName={adviserName}
                embedded
                onChange={(field, value) => {
                  setStatusMessage("");
                  if (field === "schoolName") setSchoolName(value);
                  else if (field === "programSection") setProgramSection(value);
                  else if (field === "studentId") setStudentId(value);
                  else setAdviserName(value);
                }}
              />
            </div>
          </section>
        ) : null}

        {/* Save Action Bar */}
        <div className="flex flex-col-reverse gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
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

      <AccountSessionSection email={email} />
    </div>
  );
}
