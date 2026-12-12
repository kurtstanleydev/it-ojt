"use client";

import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Share2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatExactManilaTime } from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminInviteCodeStatus } from "@/lib/workspace/invite-code-service";
import { cn } from "@/lib/utils";

function generateReadableInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(
    "",
  );
  return `OJT-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

interface InviteCodeManagerProps {
  workspaceName: string;
  initialStatus: AdminInviteCodeStatus;
}

export function InviteCodeManager({
  workspaceName,
  initialStatus,
}: InviteCodeManagerProps) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminInviteCodeStatus>(initialStatus);
  const [revealed, setRevealed] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(!initialStatus.hasCode);
  const [newInviteCode, setNewInviteCode] = useState("");
  const [copiedMode, setCopiedMode] = useState<"code" | "invite" | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  function scheduleCopyReset(mode: "code" | "invite") {
    setCopiedMode(mode);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedMode(null);
      copyTimerRef.current = null;
    }, 2000);
  }

  async function handleCopyActiveCode() {
    if (!status.activeCode) return;
    setErrorMessage("");
    try {
      await navigator.clipboard.writeText(status.activeCode);
      scheduleCopyReset("code");
    } catch {
      setErrorMessage("Clipboard access blocked. Tap Show to copy manually.");
    }
  }

  async function handleCopyInviteMessage() {
    if (!status.activeCode) return;
    setErrorMessage("");
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const signupUrl = origin ? `${origin}/signup` : "/signup";
    const message = `Join ${workspaceName}:\n1. Create an account at ${signupUrl}\n2. Enter invite code: ${status.activeCode}`;
    try {
      await navigator.clipboard.writeText(message);
      scheduleCopyReset("invite");
    } catch {
      setErrorMessage("Clipboard access blocked. Tap Show to copy manually.");
    }
  }

  function handleGenerate() {
    setNewInviteCode(generateReadableInviteCode());
    setStatusMessage("");
    setErrorMessage("");
  }

  function handleOpenEditor() {
    setIsEditorOpen(true);
    setStatusMessage("");
    setErrorMessage("");
  }

  function handleCancelEditor() {
    setIsEditorOpen(false);
    setNewInviteCode("");
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newInviteCode.trim();
    if (!trimmed) {
      setErrorMessage("Enter or generate an invite code.");
      return;
    }

    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/workspace/invite-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newInviteCode: trimmed }),
      });

      const payload = (await response.json()) as {
        error?: string;
        inviteStatus?: AdminInviteCodeStatus;
      };

      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save invite code.");
        setIsSaving(false);
        return;
      }

      const wasMissing = !status.hasCode;
      if (payload.inviteStatus) {
        setStatus(payload.inviteStatus);
      }
      setNewInviteCode("");
      setIsEditorOpen(false);
      setRevealed(true);
      setStatusMessage(
        wasMissing
          ? "Invite code created and active."
          : "New invite code saved. Existing teammates stay signed in.",
      );
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving invite code.");
      setIsSaving(false);
    }
  }

  const updatedLabel = status.updatedAt
    ? formatExactManilaTime(status.updatedAt)
    : null;

  const sourceLabel =
    status.source === "bootstrap"
      ? "Initial setup code"
      : status.source === "legacy_hidden"
        ? "Saved before code view was enabled"
        : "Current active code";

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* Header + Clear Status Pill */}
      <div className="flex items-start justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted-foreground"
          >
            <KeyRound className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">
              Team invite code
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              New interns enter this code right after signing up.
            </p>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
            status.hasCode
              ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
              : "bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              status.hasCode
                ? "bg-emerald-600 dark:bg-emerald-400"
                : "bg-amber-600 dark:bg-amber-400",
            )}
          />
          {status.hasCode ? "Active" : "Not set"}
        </span>
      </div>

      {/* Zone 1: Current Active Code / Legacy / Not Configured */}
      <div className="space-y-3 p-4 sm:p-5">
        {!status.hasCode ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              No invite code is configured yet. New teammates cannot complete
              onboarding until you create one below.
            </p>
          </div>
        ) : status.activeCode ? (
          <div className="space-y-3 rounded-xl border border-border bg-subtle/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              <span className="font-medium text-foreground/85">
                {sourceLabel}
              </span>
              {updatedLabel ? (
                <span className="tabular-nums">
                  Updated {updatedLabel}
                  {status.updatedByName ? ` · ${status.updatedByName}` : ""}
                </span>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2.5">
              <code
                className={cn(
                  "min-w-0 truncate font-mono text-sm font-semibold tracking-wider text-foreground",
                  revealed && "select-all",
                )}
              >
                {revealed
                  ? status.activeCode
                  : (status.maskedCode ?? "••••••••••••")}
              </code>
              <button
                type="button"
                onClick={() => setRevealed((prev) => !prev)}
                aria-label={revealed ? "Hide invite code" : "Show invite code"}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
              >
                {revealed ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Hide
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Show
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyActiveCode()}
                className="h-9 justify-center sm:h-8"
              >
                {copiedMode === "code" ? (
                  <Check
                    className="h-3.5 w-3.5 text-status-success"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedMode === "code" ? "Copied" : "Copy code"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyInviteMessage()}
                className="h-9 justify-center sm:h-8"
              >
                {copiedMode === "invite" ? (
                  <Check
                    className="h-3.5 w-3.5 text-status-success"
                    aria-hidden="true"
                  />
                ) : (
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedMode === "invite" ? "Copied" : "Copy invite"}
              </Button>
            </div>

            {status.source === "bootstrap" ? (
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                Using the workspace&apos;s initial setup code. Share it as-is or
                replace it with your own code below.
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-border bg-subtle/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
              <span className="font-medium text-foreground/85">
                Current active code
              </span>
              {updatedLabel ? <span>Updated {updatedLabel}</span> : null}
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2.5">
              <code className="font-mono text-sm font-semibold tracking-wider text-muted-foreground">
                {status.maskedCode ?? "••••••••••••"}
              </code>
              <span className="rounded bg-subtle px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                Hidden
              </span>
            </div>
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              An invite code is active for signups, but cannot be viewed because
              it was saved one-way before code viewing was added. Replace it
              below to view and copy it anytime.
            </p>
          </div>
        )}

        {statusMessage && !isEditorOpen ? (
          <p
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-status-success"
          >
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {statusMessage}
          </p>
        ) : null}

        {errorMessage && !isEditorOpen ? (
          <p
            role="alert"
            className="inline-flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {errorMessage}
          </p>
        ) : null}
      </div>

      {/* Zone 2: Collapsed Change Trigger OR Inline Set/Replace Form */}
      {status.hasCode && !isEditorOpen ? (
        <div className="flex flex-col gap-2.5 border-t border-border bg-subtle/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-[11.5px] text-muted-foreground">
            Replacing the code invalidates old invites; current members stay
            signed in.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenEditor}
            className="h-9 w-full shrink-0 sm:h-8 sm:w-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {status.source === "legacy_hidden"
              ? "Set viewable code"
              : "Change code"}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 border-t border-border bg-subtle/20 p-4 sm:p-5"
        >
          <div className="space-y-1.5">
            <Label htmlFor="new-invite-code">
              {status.hasCode
                ? "New invite code"
                : "Create team invite code"}
            </Label>
            <div className="flex gap-2">
              <Input
                id="new-invite-code"
                type="text"
                autoComplete="off"
                spellCheck={false}
                minLength={6}
                maxLength={128}
                value={newInviteCode}
                onChange={(e) => setNewInviteCode(e.target.value)}
                placeholder="OJT-XXXX-XXXX"
                className="font-mono text-base sm:text-[13px]"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleGenerate}
                className="h-10 shrink-0 px-3 sm:h-9"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Generate
              </Button>
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              {status.hasCode
                ? "At least 6 characters. The old code stops working for new signups immediately."
                : "At least 6 characters. Tap Generate for a ready-to-share code."}
            </p>
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="inline-flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {status.hasCode ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={handleCancelEditor}
                className="h-9 sm:h-8"
              >
                Cancel
              </Button>
            ) : null}
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || newInviteCode.trim().length < 6}
              className="h-9 sm:h-8"
            >
              {isSaving ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {status.hasCode ? "Save new code" : "Create invite code"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
