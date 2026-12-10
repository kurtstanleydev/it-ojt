"use client";

import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Loader2,
  ShieldOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShareLinkListItem } from "@/lib/share/share-service";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";

interface ShareLinkManagerProps {
  currentUserId: string;
  isAdmin: boolean;
  members: WorkspaceMemberSummary[];
  initialLinks: ShareLinkListItem[];
}

function getLinkStatus(link: ShareLinkListItem): {
  label: string;
  tone: "active" | "revoked" | "expired";
} {
  if (link.revoked_at) {
    return { label: "Revoked", tone: "revoked" };
  }
  if (link.expires_at && Date.parse(link.expires_at) <= Date.now()) {
    return { label: "Expired", tone: "expired" };
  }
  return { label: "Active", tone: "active" };
}

export function ShareLinkManager({
  currentUserId,
  isAdmin,
  members,
  initialLinks,
}: ShareLinkManagerProps) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [scopeType, setScopeType] = useState<"intern" | "team">("intern");
  const [targetUserId, setTargetUserId] = useState(currentUserId);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("30");

  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreating(true);
    setErrorMessage("");
    setCreatedUrl(null);

    try {
      const response = await fetch("/api/share-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim(),
          scopeType,
          targetUserId:
            scopeType === "intern"
              ? isAdmin
                ? targetUserId
                : currentUserId
              : null,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
          expiresInDays: expiresInDays ? Number(expiresInDays) : null,
        }),
      });

      const payload = (await response.json()) as {
        sharePath?: string;
        error?: string;
      };

      if (!response.ok || !payload.sharePath) {
        setErrorMessage(payload.error ?? "Unable to create share link.");
        setIsCreating(false);
        return;
      }

      const fullUrl = `${window.location.origin}${payload.sharePath}`;
      setCreatedUrl(fullUrl);
      setLabel("");
      setDateFrom("");
      setDateTo("");
      setIsCreating(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while creating share link.");
      setIsCreating(false);
    }
  }

  async function handleRevoke(linkId: string) {
    setRevokingId(linkId);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/share-links/${linkId}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to revoke share link.");
        setRevokingId(null);
        return;
      }

      setRevokingId(null);
      router.refresh();
    } catch {
      setErrorMessage("Network error while revoking share link.");
      setRevokingId(null);
    }
  }

  async function handleCopyCreatedUrl() {
    if (!createdUrl) {
      return;
    }
    await navigator.clipboard.writeText(createdUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  }

  return (
    <section className="space-y-5 rounded-lg border border-border bg-card p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Supervisor &amp; Adviser Share Links
        </h2>
        <p className="text-xs text-muted-foreground">
          Create read-only links for an intern or the whole team. Links can be
          revoked at any time.
        </p>
      </div>

      <form onSubmit={handleCreate} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="share-label" className="text-xs">
              Link label
            </Label>
            <Input
              id="share-label"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., OJT Adviser — Week 1 to 4"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="share-scope" className="text-xs">
              Scope
            </Label>
            <select
              id="share-scope"
              value={scopeType}
              onChange={(e) =>
                setScopeType(e.target.value === "team" ? "team" : "intern")
              }
              className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="intern">Individual intern</option>
              <option value="team">Whole team</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {scopeType === "intern" && isAdmin && members.length > 1 ? (
            <div className="space-y-1.5">
              <Label htmlFor="share-target" className="text-xs">
                Intern
              </Label>
              <select
                id="share-target"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="share-from" className="text-xs">
              From date (optional)
            </Label>
            <Input
              id="share-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="font-mono text-sm tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="share-to" className="text-xs">
              To date (optional)
            </Label>
            <Input
              id="share-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="font-mono text-sm tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="share-expiry" className="text-xs">
              Expires after
            </Label>
            <select
              id="share-expiry"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="">No expiration</option>
            </select>
          </div>
        </div>

        <div aria-live="polite">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}
        </div>

        <Button type="submit" disabled={isCreating}>
          {isCreating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Link2 className="h-4 w-4" aria-hidden="true" />
          )}
          Generate read-only share link
        </Button>
      </form>

      {createdUrl ? (
        <div className="space-y-2 rounded-lg border border-status-success/40 bg-status-success/10 p-4">
          <p className="text-xs font-semibold text-status-success">
            Copy this share link now — it is shown once for security.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              readOnly
              value={createdUrl}
              aria-label="Generated share link URL"
              className="font-mono text-xs"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopyCreatedUrl()}
              className="shrink-0"
            >
              {copiedUrl ? (
                <Check className="h-4 w-4 text-status-success" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copiedUrl ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-foreground">
          Existing Share Links ({initialLinks.length})
        </h3>

        {initialLinks.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No share links created yet.
          </p>
        ) : (
          <div className="space-y-2">
            {initialLinks.map((link) => {
              const status = getLinkStatus(link);
              return (
                <div
                  key={link.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {link.label}
                      </p>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${
                          status.tone === "active"
                            ? "border-status-success/30 bg-status-success/10 text-status-success"
                            : "border-border bg-secondary text-muted-foreground"
                        }`}
                      >
                        {status.label}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                      {link.scope_type === "team"
                        ? "All Team"
                        : link.target_user_name ?? "Intern"}
                      {link.date_from || link.date_to
                        ? ` · ${link.date_from ?? "Start"} to ${link.date_to ?? "Latest"}`
                        : " · All dates"}
                      {link.expires_at
                        ? ` · Expires ${link.expires_at.slice(0, 10)}`
                        : " · No expiry"}
                    </p>
                  </div>

                  {status.tone === "active" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={revokingId === link.id}
                      onClick={() => void handleRevoke(link.id)}
                      className="min-h-11 shrink-0 text-destructive hover:text-destructive"
                    >
                      {revokingId === link.id ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <ShieldOff className="h-4 w-4" aria-hidden="true" />
                      )}
                      Revoke
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
