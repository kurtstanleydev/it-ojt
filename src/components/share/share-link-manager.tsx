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
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShareLinkListItem } from "@/lib/share/share-service";
import { toManilaDateParts } from "@/lib/time";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";

interface ShareLinkManagerProps {
  currentUserId: string;
  isAdmin: boolean;
  members: WorkspaceMemberSummary[];
  initialLinks: ShareLinkListItem[];
  serverNowMs: number;
}

function getLinkStatus(
  link: ShareLinkListItem,
  nowMs: number,
): {
  label: string;
  tone: "active" | "revoked" | "expired";
} {
  if (link.revoked_at) {
    return { label: "Revoked", tone: "revoked" };
  }
  if (link.expires_at && Date.parse(link.expires_at) <= nowMs) {
    return { label: "Expired", tone: "expired" };
  }
  return { label: "Active", tone: "active" };
}

export function ShareLinkManager({
  currentUserId,
  isAdmin,
  members,
  initialLinks,
  serverNowMs,
}: ShareLinkManagerProps) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [scopeType, setScopeType] = useState<"intern" | "team">("intern");
  const [targetUserId, setTargetUserId] = useState(currentUserId);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("30");

  const [optimisticRevokedIds, setOptimisticRevokedIds] = useState<string[]>(
    [],
  );
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const links = initialLinks.map((item) =>
    optimisticRevokedIds.includes(item.id) && !item.revoked_at
      ? { ...item, revoked_at: "optimistic" }
      : item,
  );

  const activeCount = links.filter(
    (link) => getLinkStatus(link, serverNowMs).tone === "active",
  ).length;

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
    setConfirmRevokeId(null);
    setRevokingId(linkId);
    setErrorMessage("");
    setOptimisticRevokedIds((prev) =>
      prev.includes(linkId) ? prev : [...prev, linkId],
    );

    try {
      const response = await fetch(`/api/share-links/${linkId}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setOptimisticRevokedIds((prev) => prev.filter((id) => id !== linkId));
        setErrorMessage(payload.error ?? "Unable to revoke share link.");
        setRevokingId(null);
        return;
      }

      setRevokingId(null);
      router.refresh();
    } catch {
      setOptimisticRevokedIds((prev) => prev.filter((id) => id !== linkId));
      setErrorMessage("Network error while revoking share link.");
      setRevokingId(null);
    }
  }

  async function handleCopyCreatedUrl() {
    if (!createdUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(createdUrl);
      setCopiedUrl(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedUrl(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setErrorMessage("Clipboard access blocked. Copy the link directly from the field.");
    }
  }

  return (
    <section className="surface-card space-y-5 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Share Links
          </h2>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {activeCount} active
        </span>
      </div>

      <form onSubmit={handleCreate} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label
              htmlFor="share-label"
              className="text-xs text-muted-foreground"
            >
              Label
            </Label>
            <Input
              id="share-label"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., OJT Adviser — Month 1"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="share-scope"
              className="text-xs text-muted-foreground"
            >
              Scope
            </Label>
            <select
              id="share-scope"
              value={scopeType}
              onChange={(e) =>
                setScopeType(e.target.value === "team" ? "team" : "intern")
              }
              className="select-field block h-11 w-full rounded-xl border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:h-10 sm:text-sm"
            >
              <option value="intern">Individual intern</option>
              <option value="team">Whole team</option>
            </select>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-3.5 ${
            scopeType === "intern" && isAdmin && members.length > 1
              ? "sm:grid-cols-2 lg:grid-cols-4"
              : "sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {scopeType === "intern" && isAdmin && members.length > 1 ? (
            <div className="min-w-0 space-y-1.5">
              <Label
                htmlFor="share-target"
                className="text-xs text-muted-foreground"
              >
                Intern
              </Label>
              <select
                id="share-target"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="select-field block h-11 w-full rounded-xl border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:h-10 sm:text-sm"
              >
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="share-from"
              className="text-xs text-muted-foreground"
            >
              From
            </Label>
            <Input
              id="share-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="share-to" className="text-xs text-muted-foreground">
              To
            </Label>
            <Input
              id="share-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="share-expiry"
              className="text-xs text-muted-foreground"
            >
              Expires
            </Label>
            <select
              id="share-expiry"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="select-field block h-11 w-full rounded-xl border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 sm:h-10 sm:text-sm"
            >
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="">Never</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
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
            ) : null}
          </div>

          <Button type="submit" disabled={isCreating}>
            {isCreating ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4" aria-hidden="true" />
            )}
            Create share link
          </Button>
        </div>
      </form>

      {createdUrl ? (
        <div className="space-y-2 rounded-xl border border-status-success/40 bg-status-success/10 p-3.5">
          <p className="text-xs font-medium text-status-success">
            Shown once — copy before leaving.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              readOnly
              value={createdUrl}
              aria-label="Generated share link URL"
              className="font-mono text-base sm:text-xs"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopyCreatedUrl()}
              className="shrink-0"
            >
              {copiedUrl ? (
                <Check
                  className="h-4 w-4 text-status-success"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copiedUrl ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      ) : null}

      {links.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-4">
          {links.map((link) => {
            const status = getLinkStatus(link, serverNowMs);
            const expiryDateManila = link.expires_at
              ? toManilaDateParts(link.expires_at).logDate
              : null;
            return (
              <div
                key={link.id}
                className="flex flex-col gap-3 rounded-xl border border-border/80 bg-canvas p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {link.label}
                    </p>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                        status.tone === "active"
                          ? "border-status-success/30 bg-status-success/10 text-status-success"
                          : "border-border bg-secondary text-muted-foreground"
                      }`}
                    >
                      {status.label}
                    </span>
                  </div>
                  <p className="[overflow-wrap:anywhere] font-mono text-xs text-muted-foreground tabular-nums">
                    {link.scope_type === "team"
                      ? "All Team"
                      : link.target_user_name ?? "Intern"}
                    {link.date_from || link.date_to
                      ? ` · ${link.date_from ?? "Start"} to ${link.date_to ?? "Latest"}`
                      : " · All dates"}
                    {expiryDateManila
                      ? ` · Exp ${expiryDateManila}`
                      : " · No expiry"}
                    {isAdmin && link.created_by_name
                      ? ` · by ${link.created_by_name}`
                      : ""}
                  </p>
                </div>

                {status.tone === "active" ? (
                  confirmRevokeId === link.id ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmRevokeId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={revokingId === link.id}
                        onClick={() => void handleRevoke(link.id)}
                      >
                        {revokingId === link.id ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Confirm
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={revokingId === link.id}
                      onClick={() => setConfirmRevokeId(link.id)}
                      className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Revoke
                    </Button>
                  )
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          No read-only share links yet. Create one above to share a time-limited
          view with your supervisor or adviser.
        </p>
      )}
    </section>
  );
}
