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
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatExactManilaTime } from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmAction } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";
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
    }, 1800);
  }

  async function handleCopyActiveCode() {
    if (!status.activeCode) return;
    setErrorMessage("");
    try {
      await navigator.clipboard.writeText(status.activeCode);
      scheduleCopyReset("code");
      toast.success("Invite code copied", { id: "invite-copy" });
    } catch {
      setErrorMessage("Clipboard blocked.");
    }
  }

  async function handleCopyInviteMessage() {
    if (!status.activeCode) return;
    setErrorMessage("");
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const signupUrl = origin ? `${origin}/signup` : "/signup";
    const message = `Join ${workspaceName}\n${signupUrl}\nInvite code: ${status.activeCode}`;
    try {
      await navigator.clipboard.writeText(message);
      scheduleCopyReset("invite");
      toast.success("Invite message copied", { id: "invite-copy" });
    } catch {
      setErrorMessage("Clipboard blocked.");
    }
  }

  function handleGenerate() {
    setNewInviteCode(generateReadableInviteCode());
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
    if (trimmed.length < 6) {
      setErrorMessage("Use at least 6 characters.");
      return;
    }

    if (status.hasCode) {
      const confirmed = await confirmAction({
        title: "Replace active invite code?",
        description:
          "The current invite code will stop working immediately for new signups.",
        confirmLabel: "Replace code",
      });
      if (!confirmed) return;
    }

    setIsSaving(true);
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

      if (payload.inviteStatus) {
        setStatus(payload.inviteStatus);
      }
      setNewInviteCode("");
      setIsEditorOpen(false);
      setRevealed(true);
      setIsSaving(false);
      toast.success("Invite code updated", { id: "invite-save" });
      router.refresh();
    } catch {
      setErrorMessage("Network error.");
      setIsSaving(false);
    }
  }

  const updatedLabel = status.updatedAt
    ? formatExactManilaTime(status.updatedAt)
    : null;

  const statusPillLabel = !status.hasCode
    ? "Not set"
    : status.source === "bootstrap"
      ? "Active · Default"
      : "Active";

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <KeyRound
            className="h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <h2 className="truncate text-sm font-semibold text-foreground">
            Invite code
          </h2>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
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
            {statusPillLabel}
          </span>
        </div>

        {status.hasCode ? (
          isEditorOpen ? (
            <button
              type="button"
              onClick={handleCancelEditor}
              aria-label="Cancel"
              title="Cancel"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsEditorOpen(true);
                setErrorMessage("");
              }}
              className="inline-flex h-7 shrink-0 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
            >
              {status.activeCode ? "Change" : "Replace"}
            </button>
          )
        ) : null}
      </div>

      <div className="space-y-2 px-4 pb-4 sm:px-5 sm:pb-5">
        {status.hasCode && !isEditorOpen ? (
          status.activeCode ? (
            <>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-subtle/40 py-1.5 pr-1.5 pl-3">
                <code
                  className={cn(
                    "min-w-0 flex-1 truncate font-mono text-[13px] font-medium tracking-wider text-foreground",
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
                  title={revealed ? "Hide code" : "Show code"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
                >
                  {revealed ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyActiveCode()}
                  aria-label="Copy invite code"
                  title="Copy code"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
                >
                  {copiedMode === "code" ? (
                    <Check
                      className="h-4 w-4 text-status-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyInviteMessage()}
                  aria-label="Copy signup link and invite code"
                  title="Copy invite link & code"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground [touch-action:manipulation]"
                >
                  {copiedMode === "invite" ? (
                    <Check
                      className="h-4 w-4 text-status-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {updatedLabel ? (
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  Updated {updatedLabel}
                  {status.updatedByName ? ` · ${status.updatedByName}` : ""}
                </p>
              ) : null}
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-subtle/40 px-3 py-2">
              <code className="font-mono text-[13px] tracking-wider text-muted-foreground">
                {status.maskedCode ?? "••••••••••••"}
              </code>
              <span className="text-[11px] font-medium text-muted-foreground">
                Hidden
              </span>
            </div>
          )
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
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
              aria-label="Invite code"
              className="h-10 font-mono text-base sm:h-9 sm:text-[13px]"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleGenerate}
              aria-label="Generate random code"
              title="Generate random code"
              className="h-10 w-10 shrink-0 sm:h-9 sm:w-9"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || newInviteCode.trim().length < 6}
              className="h-10 shrink-0 px-3.5 sm:h-9"
            >
              {isSaving ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {status.hasCode ? "Save" : "Create"}
            </Button>
          </form>
        )}

        {errorMessage ? (
          <p
            role="alert"
            className="inline-flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {errorMessage}
          </p>
        ) : null}
      </div>
    </section>
  );
}
