"use client";

import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ShareLinkRow } from "@/components/share/share-link-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isOjtTrackedUser } from "@/lib/auth/modules";
import { isInternTrackedRole } from "@/lib/auth/roles";
import { toast } from "@/lib/ui/toast";
import type { ShareLinkListItem } from "@/lib/share/share-service";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";

interface ShareLinkManagerProps {
  currentUserId: string;
  isAdmin: boolean;
  canCreateForInterns?: boolean;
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
  if (link.revoked_at) return { label: "Revoked", tone: "revoked" };
  if (link.expires_at && Date.parse(link.expires_at) <= nowMs) {
    return { label: "Expired", tone: "expired" };
  }
  return { label: "Active", tone: "active" };
}

export function ShareLinkManager({
  currentUserId,
  isAdmin,
  canCreateForInterns = isAdmin,
  members,
  initialLinks,
  serverNowMs,
}: ShareLinkManagerProps) {
  const router = useRouter();
  const selectableInterns = members.filter((m) =>
    isOjtTrackedUser(m.role, m.enabled_modules),
  );
  const internOptions = selectableInterns.length > 0 ? selectableInterns : members;
  const defaultTargetId =
    internOptions.find((m) => m.id === currentUserId)?.id ??
    internOptions[0]?.id ??
    currentUserId;
  const [label, setLabel] = useState("");
  const currentMember = members.find((m) => m.id === currentUserId);
  const [scopeType, setScopeType] = useState<"intern" | "team">(
    !canCreateForInterns ||
      isInternTrackedRole(currentMember?.role ?? "member")
      ? "intern"
      : "team",
  );
  const [targetUserId, setTargetUserId] = useState(defaultTargetId);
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
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(initialLinks.length === 0);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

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
              ? canCreateForInterns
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
      setIsFormOpen(false);
      setIsCreating(false);
      toast.success("Share link created", { id: "share-link-create" });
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
        const errText = payload.error ?? "Unable to revoke share link.";
        setErrorMessage(errText);
        toast.error(errText, { id: "share-link-revoke" });
        setRevokingId(null);
        return;
      }

      setRevokingId(null);
      toast.info("Share link revoked", { id: "share-link-revoke" });
      router.refresh();
    } catch {
      setOptimisticRevokedIds((prev) => prev.filter((id) => id !== linkId));
      const errText = "Network error while revoking share link.";
      setErrorMessage(errText);
      toast.error(errText, { id: "share-link-revoke" });
      setRevokingId(null);
    }
  }

  async function handleCopyCreatedUrl() {
    if (!createdUrl) return;
    try {
      await navigator.clipboard.writeText(createdUrl);
      setCopiedUrl(true);
      toast.success("Share link copied", { id: "share-link-copy" });
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedUrl(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setErrorMessage(
        "Clipboard access blocked. Copy the link directly from the field.",
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + Create Form Card */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Share links
            </h2>
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
              {activeCount} active
            </span>
            <span className="rounded-full bg-subtle/70 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
              Read-only · Approved docs
            </span>
          </div>

          {links.length > 0 ? (
            <Button
              type="button"
              variant={isFormOpen ? "ghost" : "default"}
              size="sm"
              onClick={() => setIsFormOpen((prev) => !prev)}
              aria-expanded={isFormOpen}
              className="h-8 shrink-0"
            >
              {isFormOpen ? (
                <>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Close
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New link
                </>
              )}
            </Button>
          ) : null}
        </div>

        {isFormOpen || links.length === 0 ? (
          <form onSubmit={handleCreate} className="border-t border-border/80">
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="min-w-0 space-y-1.5 sm:col-span-2">
                  <Label htmlFor="share-label">Label</Label>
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

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="share-scope">Scope</Label>
                  <select
                    id="share-scope"
                    value={scopeType}
                    onChange={(e) =>
                      setScopeType(e.target.value === "team" ? "team" : "intern")
                    }
                    className="select-field block h-10 w-full rounded-md border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-9 sm:text-[13px]"
                  >
                    <option value="intern">Individual intern</option>
                    <option value="team">Whole team</option>
                  </select>
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${
                  scopeType === "intern" &&
                  canCreateForInterns &&
                  internOptions.length > 0
                    ? "xl:grid-cols-4"
                    : ""
                }`}
              >
                {scopeType === "intern" &&
                canCreateForInterns &&
                internOptions.length > 0 ? (
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="share-target">Intern</Label>
                    <select
                      id="share-target"
                      value={targetUserId}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      className="select-field block h-10 w-full rounded-md border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-9 sm:text-[13px]"
                    >
                      {internOptions.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="share-from">From (optional)</Label>
                  <Input
                    id="share-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="px-2.5 font-mono tabular-nums"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="share-to">To (optional)</Label>
                  <Input
                    id="share-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="px-2.5 font-mono tabular-nums"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="share-expiry">Expires</Label>
                  <select
                    id="share-expiry"
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(e.target.value)}
                    className="select-field block h-10 w-full rounded-md border border-input px-3 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-9 sm:text-[13px]"
                  >
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                    <option value="">Never</option>
                  </select>
                </div>
              </div>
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
                ) : null}
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={isCreating}
                className="h-9 w-full sm:h-8 sm:w-auto"
              >
                {isCreating ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                Create share link
              </Button>
            </div>
          </form>
        ) : null}
      </section>

      {/* One-time generated URL callout */}
      {createdUrl ? (
        <div className="space-y-2.5 rounded-xl border border-status-success/35 bg-status-success/8 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-status-success">
              Link ready — shown once, copy before leaving.
            </p>
            <button
              type="button"
              onClick={() => setCreatedUrl(null)}
              aria-label="Dismiss link"
              className="text-status-success/80 hover:text-status-success"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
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
              size="sm"
              onClick={() => void handleCopyCreatedUrl()}
              className="h-10 shrink-0 sm:h-9"
            >
              {copiedUrl ? (
                <Check
                  className="h-3.5 w-3.5 text-status-success"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedUrl ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Links List Card */}
      {links.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="divide-y divide-border px-4 sm:px-5">
            {links.map((link) => (
              <ShareLinkRow
                key={link.id}
                link={link}
                status={getLinkStatus(link, serverNowMs)}
                isAdmin={isAdmin}
                canRevoke={isAdmin || link.created_by === currentUserId}
                showCreator={canCreateForInterns}
                isConfirmingRevoke={confirmRevokeId === link.id}
                isRevoking={revokingId === link.id}
                onRequestRevoke={() => setConfirmRevokeId(link.id)}
                onCancelRevoke={() => setConfirmRevokeId(null)}
                onConfirmRevoke={() => void handleRevoke(link.id)}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-muted-foreground"
          >
            <Link2 className="h-4 w-4" />
          </span>
          <p className="mt-2.5 text-sm font-medium text-foreground">
            No share links yet
          </p>
        </div>
      )}
    </div>
  );
}
