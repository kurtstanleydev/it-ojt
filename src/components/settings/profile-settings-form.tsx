"use client";

import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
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
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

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
        setErrorMessage(payload.error ?? "Unable to save profile settings.");
        setIsSaving(false);
        return;
      }

      setStatusMessage("Profile settings saved.");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving profile.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-border bg-card p-5 sm:p-6"
    >
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Intern Profile &amp; OJT Target
        </h2>
        <p className="text-xs text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{email}</span>.
          Your start date drives OJT Week badges across the timeline and reports.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="settings-name" className="text-xs">
            Full name
          </Label>
          <Input
            id="settings-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-start-date" className="text-xs">
            OJT start date
          </Label>
          <Input
            id="settings-start-date"
            name="ojtStartDate"
            type="date"
            value={ojtStartDate}
            onChange={(e) => setOjtStartDate(e.target.value)}
            className="font-mono text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-required-hours" className="text-xs">
            Required hours
          </Label>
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
            onChange={(e) => setRequiredHours(e.target.value)}
            className="font-mono text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite" className="min-h-5 text-sm">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : statusMessage ? (
            <span className="inline-flex items-center gap-1.5 text-status-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : null}
        </div>

        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Save profile
        </Button>
      </div>
    </form>
  );
}
