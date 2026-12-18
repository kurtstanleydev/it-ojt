"use client";

import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/ui/toast";
import type { AdminInviteCodeStatus } from "@/lib/workspace/invite-code-service";

function generateGuestCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(
    "",
  );
  return `WORLD-${chars}`;
}

interface GuestInviteCodeCardProps {
  workspaceName: string;
  initialStatus: AdminInviteCodeStatus;
}

export function GuestInviteCodeCard({
  workspaceName,
  initialStatus,
}: GuestInviteCodeCardProps) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminInviteCodeStatus>(initialStatus);
  const [revealed, setRevealed] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function handleCopy() {
    if (!status.activeCode) return;
    try {
      await navigator.clipboard.writeText(status.activeCode);
      setCopied(true);
      toast.success("Guest invite code copied", { id: "guest-invite-copy" });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Clipboard blocked.");
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newCode.trim();
    if (trimmed.length < 6) {
      toast.error("Guest invite code must be at least 6 characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/workspace/guest-invite-code", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newInviteCode: trimmed }),
      });
      const payload = (await res.json()) as {
        inviteStatus?: AdminInviteCodeStatus;
        error?: string;
      };
      if (!res.ok) {
        toast.error(payload.error ?? "Unable to save guest invite code.");
        return;
      }
      if (payload.inviteStatus) {
        setStatus(payload.inviteStatus);
      }
      setNewCode("");
      setIsEditorOpen(false);
      setRevealed(true);
      toast.success("Guest invite code updated.");
      router.refresh();
    } catch {
      toast.error("Network error while saving guest invite code.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable() {
    setClearing(true);
    try {
      const res = await fetch("/api/workspace/guest-invite-code", {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Unable to disable guest invite code.");
        return;
      }
      setStatus({
        hasCode: false,
        source: "none",
        maskedCode: null,
        activeCode: null,
        updatedAt: null,
        updatedByName: null,
      });
      setIsEditorOpen(false);
      toast.success("Guest invite code disabled.");
      router.refresh();
    } catch {
      toast.error("Network error while disabling guest invite code.");
    } finally {
      setClearing(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-primary" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Guest invite code (World only)
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              New accounts joining {workspaceName} with this code start with OJT
              World access only. You can edit their modules anytime above.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
            status.hasCode
              ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "bg-subtle text-muted-foreground"
          }`}
        >
          {status.hasCode ? "Active" : "Disabled"}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {status.hasCode ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2.5">
            <code className="font-mono text-xs font-medium tracking-wide text-foreground">
              {revealed && status.activeCode
                ? status.activeCode
                : (status.maskedCode ?? "••••••••")}
            </code>
            <div className="flex items-center gap-1.5">
              {status.activeCode ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7.5 px-2 text-xs"
                    onClick={() => setRevealed((v) => !v)}
                  >
                    {revealed ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7.5 gap-1 px-2.5 text-xs"
                    onClick={() => void handleCopy()}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-status-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7.5 px-2.5 text-xs"
                onClick={() => setIsEditorOpen((v) => !v)}
              >
                Rotate
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={clearing}
                className="h-7.5 px-2 text-xs text-destructive hover:text-destructive"
                onClick={() => void handleDisable()}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : !isEditorOpen ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8.5 text-xs"
            onClick={() => {
              setNewCode(generateGuestCode());
              setIsEditorOpen(true);
            }}
          >
            Enable guest invite code
          </Button>
        ) : null}

        {isEditorOpen ? (
          <form
            onSubmit={(e) => void handleSave(e)}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2">
              <Input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g., WORLD-8K4M2P"
                minLength={6}
                maxLength={64}
                className="h-9 font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1 text-xs"
                onClick={() => setNewCode(generateGuestCode())}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Generate
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="h-9 text-xs"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                Save code
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 text-xs"
                onClick={() => setIsEditorOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </section>
  );
}
