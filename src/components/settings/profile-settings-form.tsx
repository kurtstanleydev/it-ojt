"use client";

import { AlertCircle, Check, KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileRole } from "@/types/database.types";

interface ProfileSettingsFormProps {
  userId: string;
  role: ProfileRole;
  initialFullName: string;
  initialOjtStartDate: string | null;
  initialRequiredHours: number;
  avatarUrl?: string | null;
  email: string;
}

export function ProfileSettingsForm({
  userId,
  role,
  initialFullName,
  initialOjtStartDate,
  initialRequiredHours,
  avatarUrl,
  email,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [ojtStartDate, setOjtStartDate] = useState(initialOjtStartDate ?? "");
  const [requiredHours, setRequiredHours] = useState(
    String(initialRequiredHours),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    fullName: initialFullName,
    ojtStartDate: initialOjtStartDate ?? "",
    requiredHours: String(initialRequiredHours),
  }));
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    fullName.trim() !== savedSnapshot.fullName.trim() ||
    ojtStartDate !== savedSnapshot.ojtStartDate ||
    requiredHours !== savedSnapshot.requiredHours;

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
      {/* Identity Overview Card */}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <SettingsAvatar
            name={fullName || initialFullName}
            seed={userId}
            avatarUrl={avatarUrl}
            size="lg"
          />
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
        </div>

        <div className="flex shrink-0 items-center gap-4 border-t border-border/70 pt-3 font-mono text-xs tabular-nums sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-[10.5px] font-sans text-muted-foreground">
              Target
            </p>
            <p className="font-semibold text-foreground">
              {savedSnapshot.requiredHours}h
            </p>
          </div>
          <div className="h-6 w-px bg-border" aria-hidden="true" />
          <div>
            <p className="text-[10.5px] font-sans text-muted-foreground">
              Start date
            </p>
            <p className="font-semibold text-foreground">
              {savedSnapshot.ojtStartDate || "Not set"}
            </p>
          </div>
        </div>
      </section>

      {/* Profile Form Card */}
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="border-b border-border/80 px-4 py-3.5 sm:px-5">
          <h3 className="text-sm font-semibold text-foreground">
            Personal &amp; OJT details
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Displayed on daily logs, DTR printouts, and your OJT week counter.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <div className="min-w-0 space-y-1.5 sm:col-span-2">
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
