"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface InviteCodeManagerProps {
  initialWorkspaceName: string;
}

function generateReadableInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `OJT-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function InviteCodeManager({
  initialWorkspaceName,
}: InviteCodeManagerProps) {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState(initialWorkspaceName);
  const [newInviteCode, setNewInviteCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  function handleGenerate() {
    setNewInviteCode(generateReadableInviteCode());
    setCopied(false);
  }

  async function handleCopy() {
    if (!newInviteCode.trim()) {
      return;
    }
    await navigator.clipboard.writeText(newInviteCode.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/workspace/invite-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceName: workspaceName.trim() || undefined,
          newInviteCode: newInviteCode.trim() || undefined,
        }),
      });

      const payload = (await response.json()) as {
        inviteCodeRotated?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to update workspace settings.");
        setIsSaving(false);
        return;
      }

      setStatusMessage(
        payload.inviteCodeRotated
          ? "Workspace updated and team invite code rotated. Existing teammates stay signed in."
          : "Workspace settings saved.",
      );
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating workspace settings.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Workspace &amp; Team Invite Code (Admin)
          </h2>
          <p className="text-xs text-muted-foreground">
            Rotate the invite code whenever needed. Teammates who already joined
            remain unaffected.
          </p>
        </div>
        <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
          Admin
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="workspace-name" className="text-xs">
            Workspace name
          </Label>
          <Input
            id="workspace-name"
            type="text"
            minLength={2}
            maxLength={80}
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="new-invite-code" className="text-xs">
            New invite code (leave blank to keep current)
          </Label>
          <div className="flex gap-2">
            <Input
              id="new-invite-code"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={newInviteCode}
              onChange={(e) => setNewInviteCode(e.target.value)}
              placeholder="OJT-XXXX-XXXX"
              className="font-mono text-sm"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleGenerate}
              aria-label="Generate random invite code"
              title="Generate random invite code"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </Button>
            {newInviteCode ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => void handleCopy()}
                aria-label="Copy new invite code"
                title="Copy new invite code"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-status-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            ) : null}
          </div>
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
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          )}
          Save workspace settings
        </Button>
      </div>
    </form>
  );
}
