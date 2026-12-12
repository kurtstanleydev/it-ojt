"use client";

import { AlertCircle, Check, Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProfileSettingsFormProps {
  initialFullName: string;
  initialOjtStartDate: string | null;
  initialRequiredHours: number;
  email: string;
}

export function ProfileSettingsForm({
  initialFullName,
  initialOjtStartDate,
  initialRequiredHours,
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
      setStatusMessage("Saved");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving profile.");
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Profile</h2>
          {email ? (
            <p className="truncate font-mono text-xs text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

          <div className="space-y-1.5">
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

          <div className="space-y-1.5">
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

        <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div aria-live="polite" className="min-h-5 text-xs">
            {errorMessage ? (
              <span
                role="alert"
                className="inline-flex items-center gap-1.5 text-destructive"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {errorMessage}
              </span>
            ) : statusMessage ? (
              <span className="inline-flex items-center gap-1 font-medium text-status-success">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {statusMessage}
              </span>
            ) : null}
          </div>

          <Button
            type="submit"
            size="sm"
            variant={isDirty ? "default" : "outline"}
            disabled={isSaving || !isDirty}
            className="h-10 w-full sm:h-7.5 sm:w-auto"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            {isDirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-3 border-t border-border pt-6 md:hidden">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-foreground">Session</p>
          {email ? (
            <p className="break-all font-mono text-xs text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleSignOut()}
          disabled={isSigningOut}
          className="w-full text-destructive hover:text-destructive"
        >
          {isSigningOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Sign out
        </Button>
      </div>
    </div>
  );
}
