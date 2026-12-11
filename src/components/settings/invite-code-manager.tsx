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
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function generateReadableInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join(
    "",
  );
  return `OJT-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function InviteCodeManager() {
  const router = useRouter();
  const [newInviteCode, setNewInviteCode] = useState("");
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  function handleGenerate() {
    setNewInviteCode(generateReadableInviteCode());
    setCopied(false);
    setStatusMessage("");
    setErrorMessage("");
  }

  async function handleCopy() {
    if (!newInviteCode.trim()) {
      return;
    }
    try {
      await navigator.clipboard.writeText(newInviteCode.trim());
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setErrorMessage("Clipboard access blocked. Copy the code from the field.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newInviteCode.trim();
    if (!trimmed) {
      setErrorMessage("Enter or generate a new invite code.");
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

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to rotate invite code.");
        setIsSaving(false);
        return;
      }

      setStatusMessage("Invite code rotated. Existing members stay signed in.");
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while rotating invite code.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card space-y-4 p-4 sm:p-6"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Team Invite Code
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Stored hashed in the database. Rotating replaces it for new signups;
          existing teammates stay signed in.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="new-invite-code"
          className="text-xs text-muted-foreground"
        >
          New invite code
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 gap-2">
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
              size="icon"
              onClick={handleGenerate}
              aria-label="Generate random invite code"
              title="Generate random invite code"
              className="h-11 w-11 shrink-0 sm:h-10 sm:w-10"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </Button>
            {newInviteCode.trim() ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => void handleCopy()}
                aria-label="Copy invite code"
                title="Copy invite code"
                className="h-11 w-11 shrink-0 sm:h-10 sm:w-10"
              >
                {copied ? (
                  <Check
                    className="h-4 w-4 text-status-success"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            ) : null}
          </div>

          <Button
            type="submit"
            variant={newInviteCode.trim() ? "default" : "outline"}
            disabled={isSaving || !newInviteCode.trim()}
            className="h-11 shrink-0 sm:h-10"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            )}
            Rotate code
          </Button>
        </div>
      </div>

      {errorMessage || statusMessage ? (
        <div aria-live="polite" className="text-xs">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-status-success">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {statusMessage}
            </span>
          )}
        </div>
      ) : null}
    </form>
  );
}
