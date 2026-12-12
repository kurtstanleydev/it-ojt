"use client";

import { AlertCircle, Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { PresetTagsEditor } from "@/components/settings/preset-tags-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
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
    swatchClass: "bg-[#2563EB] dark:bg-[#3B82F6]",
  },
  {
    value: "slate",
    label: "Slate",
    swatchClass: "bg-[#18181B] dark:bg-[#F4F4F5]",
  },
  {
    value: "emerald",
    label: "Emerald",
    swatchClass: "bg-[#0F766E] dark:bg-[#10B981]",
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
  const [savedSnapshot, setSavedSnapshot] = useState(initialSettings);
  const [tagDraft, setTagDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    workspaceName.trim() !== savedSnapshot.workspace_name.trim() ||
    organizationName.trim() !== savedSnapshot.organization_name.trim() ||
    supervisorName.trim() !== savedSnapshot.supervisor_name.trim() ||
    defaultRequiredHours !== String(savedSnapshot.default_required_hours) ||
    defaultBreakMinutes !== String(savedSnapshot.default_break_minutes) ||
    accentPreset !== savedSnapshot.accent_preset ||
    presetTags.join("\u0000") !== savedSnapshot.preset_tags.join("\u0000");
  const isPreviewingAccent = accentPreset !== savedSnapshot.accent_preset;

  useEffect(() => {
    const accentHost = document.querySelector<HTMLElement>("[data-accent]");
    if (!accentHost) return;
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
    if (!cleaned) return;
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
        setDefaultRequiredHours(
          String(payload.settings.default_required_hours),
        );
        setDefaultBreakMinutes(String(payload.settings.default_break_minutes));
        setAccentPreset(payload.settings.accent_preset);
        savedAccentRef.current = payload.settings.accent_preset;
        setPresetTags(payload.settings.preset_tags);
        setSavedSnapshot(payload.settings);
      }

      setStatusMessage("Workspace settings saved");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving workspace settings.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Card 1: Workspace Identity */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Workspace identity
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Shown in navigation headers, printable DTR letterheads, and share
              pages.
            </p>
          </div>
          <span className="rounded-full bg-subtle px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {initialSettings.timezone}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <div className="min-w-0 space-y-1.5 sm:col-span-2">
            <Label htmlFor="ws-workspace-name">Workspace name</Label>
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

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="ws-org-name">Organization / School</Label>
            <Input
              id="ws-org-name"
              type="text"
              maxLength={120}
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="Host company or university"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="ws-supervisor-name">Supervisor name</Label>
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
      </section>

      {/* Card 2: OJT Defaults & Accent Color */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border/80 px-4 py-3.5 sm:px-5">
          <h2 className="text-sm font-semibold text-foreground">
            Defaults &amp; appearance
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Starting targets for new interns and the workspace accent color.
          </p>
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ws-default-hours">Default required hours</Label>
              <div className="relative">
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

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ws-default-break">Default break</Label>
              <div className="relative">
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
                  className="pr-11 font-mono tabular-nums"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
                >
                  min
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border/70 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Accent color
              </span>
              {isPreviewingAccent ? (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                  Live preview — save to apply for team
                </span>
              ) : null}
            </div>

            <div
              role="radiogroup"
              aria-label="Accent color"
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
                    className={cn(
                      "flex h-10 items-center justify-between gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-120 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary/50 bg-accent-soft text-foreground"
                        : "border-border bg-canvas text-muted-foreground hover:bg-subtle/60 hover:text-foreground",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-3 w-3 shrink-0 rounded-full border border-black/15 dark:border-white/20",
                          option.swatchClass,
                        )}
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
        </div>
      </section>

      {/* Card 3: Preset Task Tags + Save Bar */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="p-4 sm:p-5">
          <PresetTagsEditor
            presetTags={presetTags}
            tagDraft={tagDraft}
            onTagDraftChange={setTagDraft}
            onAddTag={handleAddTag}
            onRemoveTag={handleRemoveTag}
            onResetTags={handleResetTags}
            onTagKeyDown={handleTagKeyDown}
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
            {isDirty ? "Save workspace" : "Saved"}
          </Button>
        </div>
      </section>
    </form>
  );
}
