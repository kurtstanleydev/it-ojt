"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  AccentPreset,
  PublicWorkspaceSettings,
} from "@/lib/workspace/settings";

interface WorkspaceCustomizationFormProps {
  initialSettings: PublicWorkspaceSettings;
}

interface AccentOption {
  value: AccentPreset;
  label: string;
  swatchClass: string;
}

const ACCENT_OPTIONS: readonly AccentOption[] = [
  {
    value: "cobalt",
    label: "Cobalt",
    swatchClass: "bg-[#1D4ED8] dark:bg-[#3B82F6]",
  },
  {
    value: "slate",
    label: "Slate",
    swatchClass: "bg-[#18181B] dark:bg-[#E4E4E7]",
  },
  {
    value: "emerald",
    label: "Emerald",
    swatchClass: "bg-[#047857] dark:bg-[#10B981]",
  },
  {
    value: "amber",
    label: "Amber",
    swatchClass: "bg-[#B45309] dark:bg-[#F59E0B]",
  },
  {
    value: "violet",
    label: "Violet",
    swatchClass: "bg-[#6D28D9] dark:bg-[#8B5CF6]",
  },
];

const FALLBACK_DEFAULT_TAGS = [
  "Development",
  "Testing",
  "Documentation",
  "Meeting",
  "Support",
];

export function WorkspaceCustomizationForm({
  initialSettings,
}: WorkspaceCustomizationFormProps) {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState(
    initialSettings.workspace_name,
  );
  const [organizationName, setOrganizationName] = useState(
    initialSettings.organization_name,
  );
  const [supervisorName, setSupervisorName] = useState(
    initialSettings.supervisor_name,
  );
  const [defaultRequiredHours, setDefaultRequiredHours] = useState(
    String(initialSettings.default_required_hours),
  );
  const [defaultBreakMinutes, setDefaultBreakMinutes] = useState(
    String(initialSettings.default_break_minutes),
  );
  const [accentPreset, setAccentPreset] = useState<AccentPreset>(
    initialSettings.accent_preset,
  );
  const savedAccentRef = useRef<AccentPreset>(initialSettings.accent_preset);
  const [presetTags, setPresetTags] = useState<string[]>(
    initialSettings.preset_tags,
  );
  const [tagDraft, setTagDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const accentHost = document.querySelector<HTMLElement>("[data-accent]");
    if (!accentHost) {
      return;
    }
    accentHost.setAttribute("data-accent", accentPreset);
  }, [accentPreset]);

  useEffect(() => {
    return () => {
      const accentHost = document.querySelector<HTMLElement>("[data-accent]");
      if (accentHost) {
        accentHost.setAttribute("data-accent", savedAccentRef.current);
      }
    };
  }, []);

  function handleAddTag() {
    const cleaned = tagDraft.trim();
    if (!cleaned) {
      return;
    }
    if (cleaned.length > 32) {
      setErrorMessage("Each tag must be 32 characters or fewer.");
      return;
    }
    if (presetTags.length >= 20) {
      setErrorMessage("Up to 20 preset tags are supported.");
      return;
    }
    const exists = presetTags.some(
      (existing) => existing.toLowerCase() === cleaned.toLowerCase(),
    );
    if (exists) {
      setTagDraft("");
      return;
    }
    setPresetTags((prev) => [...prev, cleaned]);
    setTagDraft("");
    setErrorMessage("");
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddTag();
    }
  }

  function handleRemoveTag(targetTag: string) {
    setPresetTags((prev) => prev.filter((tag) => tag !== targetTag));
  }

  function handleResetTags() {
    setPresetTags([...FALLBACK_DEFAULT_TAGS]);
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/workspace/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceName: workspaceName.trim(),
          organizationName: organizationName.trim(),
          supervisorName: supervisorName.trim(),
          defaultRequiredHours: Number(defaultRequiredHours),
          defaultBreakMinutes: Number(defaultBreakMinutes),
          accentPreset,
          presetTags,
        }),
      });

      const payload = (await response.json()) as {
        settings?: PublicWorkspaceSettings;
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save workspace settings.");
        setIsSaving(false);
        return;
      }

      if (payload.settings) {
        setWorkspaceName(payload.settings.workspace_name);
        setOrganizationName(payload.settings.organization_name);
        setSupervisorName(payload.settings.supervisor_name);
        setDefaultRequiredHours(String(payload.settings.default_required_hours));
        setDefaultBreakMinutes(String(payload.settings.default_break_minutes));
        setAccentPreset(payload.settings.accent_preset);
        savedAccentRef.current = payload.settings.accent_preset;
        setPresetTags(payload.settings.preset_tags);
      }

      setStatusMessage("Workspace settings saved.");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving workspace settings.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card space-y-6 p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Workspace Customization
          </h2>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {initialSettings.timezone}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label
            htmlFor="ws-workspace-name"
            className="text-xs text-muted-foreground"
          >
            Workspace name
          </Label>
          <Input
            id="ws-workspace-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="ws-org-name"
            className="text-xs text-muted-foreground"
          >
            Organization / School
          </Label>
          <Input
            id="ws-org-name"
            type="text"
            maxLength={120}
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Host company or university"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="ws-supervisor-name"
            className="text-xs text-muted-foreground"
          >
            Supervisor name
          </Label>
          <Input
            id="ws-supervisor-name"
            type="text"
            maxLength={100}
            value={supervisorName}
            onChange={(e) => setSupervisorName(e.target.value)}
            placeholder="OJT supervisor"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="ws-default-hours"
            className="text-xs text-muted-foreground"
          >
            Default required hours
          </Label>
          <Input
            id="ws-default-hours"
            type="number"
            inputMode="decimal"
            min={1}
            max={5000}
            step={0.5}
            required
            value={defaultRequiredHours}
            onChange={(e) => setDefaultRequiredHours(e.target.value)}
            className="font-mono text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="ws-default-break"
            className="text-xs text-muted-foreground"
          >
            Default break minutes
          </Label>
          <Input
            id="ws-default-break"
            type="number"
            inputMode="numeric"
            min={0}
            max={480}
            step={5}
            required
            value={defaultBreakMinutes}
            onChange={(e) => setDefaultBreakMinutes(e.target.value)}
            className="font-mono text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-muted-foreground">
          Accent theme
        </span>
        <div
          role="radiogroup"
          aria-label="Accent theme"
          className="grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {ACCENT_OPTIONS.map((option) => {
            const isSelected = accentPreset === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setAccentPreset(option.value)}
                className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 active:scale-[0.97] ${
                  isSelected
                    ? "border-primary bg-accent-soft text-foreground"
                    : "border-border bg-canvas text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border border-black/10 dark:border-white/15 ${option.swatchClass}`}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </span>
                {isSelected ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="ws-add-tag"
            className="text-xs font-medium text-muted-foreground"
          >
            Preset task tags ({presetTags.length}/20)
          </Label>
          <button
            type="button"
            onClick={handleResetTags}
            className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.97]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Defaults
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presetTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Remove ${tag}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-background hover:text-foreground active:scale-[0.95]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex gap-2">
          <Input
            id="ws-add-tag"
            type="text"
            maxLength={32}
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={handleTagKeyDown}
            placeholder="Add preset tag"
            disabled={presetTags.length >= 20}
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleAddTag}
            disabled={!tagDraft.trim() || presetTags.length >= 20}
            className="min-h-11 shrink-0 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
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
            <span className="inline-flex items-center gap-1.5 text-status-success">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={isSaving}
          className="min-h-11 active:scale-[0.98]"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Save workspace
        </Button>
      </div>
    </form>
  );
}
