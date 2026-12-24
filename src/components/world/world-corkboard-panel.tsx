"use client";

import { ArrowUpRight, Loader2, Pin, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { WorldTownPulseTab } from "@/components/world/world-town-pulse-tab";
import type { NpcLiveSnapshot } from "@/lib/world/npc/town-npcs";
import type {
  ResolvedSkyPhase,
  WorldCorkboardPost,
  WorldPolaroidItem,
} from "@/lib/world/types";

interface WorldCorkboardPanelProps {
  polaroids: readonly WorldPolaroidItem[];
  posts: readonly WorldCorkboardPost[];
  currentUserId: string;
  currentUserFirstName: string;
  viewerCanSeeFeed?: boolean;
  skyPhase?: ResolvedSkyPhase;
  liveNpcs?: readonly NpcLiveSnapshot[];
  sendWorldEvent?: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent?: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onWalkToPoint?: (wx: number, wy: number) => void;
  onPostCreated: (post: WorldCorkboardPost) => void;
  onPostDeleted: (id: string) => void;
  onClose: () => void;
}

const POST_TONES = [
  "border-amber-300/60 bg-amber-100/75 text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/45 dark:text-amber-100",
  "border-sky-300/60 bg-sky-100/75 text-sky-950 dark:border-sky-500/35 dark:bg-sky-950/45 dark:text-sky-100",
  "border-emerald-300/60 bg-emerald-100/75 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-950/45 dark:text-emerald-100",
  "border-rose-300/60 bg-rose-100/75 text-rose-950 dark:border-rose-500/35 dark:bg-rose-950/45 dark:text-rose-100",
] as const;

export function WorldCorkboardPanel({
  polaroids,
  posts,
  currentUserId,
  currentUserFirstName,
  viewerCanSeeFeed = true,
  skyPhase = "day",
  liveNpcs = [],
  sendWorldEvent,
  subscribeWorldEvent,
  onWalkToPoint,
  onPostCreated,
  onPostDeleted,
  onClose,
}: WorldCorkboardPanelProps) {
  const [activeTab, setActiveTab] = useState<"feed" | "pulse">("pulse");
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: cleaned, visibility: "team", media: [] }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMsg(data?.error ?? "Unable to post to Team Feed.");
        return;
      }
      const data = (await res.json()) as {
        post?: { id: string; body: string; posted_at?: string };
      };
      if (data.post?.id) {
        onPostCreated({
          id: data.post.id,
          authorId: currentUserId,
          authorName: currentUserFirstName,
          body: cleaned,
          postedAt: data.post.posted_at ?? new Date().toISOString(),
        });
        setDraft("");
      }
    } catch {
      setErrorMsg("Network error — unable to post update.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/feed/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onPostDeleted(id);
      } else {
        setErrorMsg("Unable to remove that update.");
      }
    } catch {
      setErrorMsg("Network error — unable to delete update.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Pin className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">
              Community Board
            </h2>
            <div className="ml-1 inline-flex rounded-md border border-border bg-canvas p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setActiveTab("pulse")}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  activeTab === "pulse"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Town Pulse
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("feed")}
                className={`rounded px-2 py-0.5 font-medium transition-colors ${
                  activeTab === "feed"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Team Feed
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {viewerCanSeeFeed ? (
              <Link
                href="/feed"
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                Open Feed
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close corkboard"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-4">
          {activeTab === "pulse" && sendWorldEvent && subscribeWorldEvent && onWalkToPoint ? (
            <WorldTownPulseTab
              skyPhase={skyPhase}
              currentUserFirstName={currentUserFirstName}
              liveNpcs={liveNpcs}
              sendWorldEvent={sendWorldEvent}
              subscribeWorldEvent={subscribeWorldEvent}
              onWalkToPoint={onWalkToPoint}
              onClose={onClose}
            />
          ) : (
          <>
          {viewerCanSeeFeed ? (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-2 rounded-xl border border-border bg-canvas p-3"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Post a quick update to Team Feed…"
                  className="h-9 min-w-0 flex-1 rounded-md border border-input bg-field px-3 text-xs text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!draft.trim() || submitting}
                  className="h-9 shrink-0"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Post
                </Button>
              </div>
              {errorMsg ? <p className="text-[11px] text-destructive">{errorMsg}</p> : null}
            </form>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-subtle/35 px-3.5 py-4 text-center text-xs text-muted-foreground">
              Team Corkboard updates are visible to members with Feed access.
            </p>
          )}

          {posts.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {posts.map((post, idx) => (
                <div
                  key={post.id}
                  className={`flex flex-col justify-between gap-2 rounded-lg border p-3 ${POST_TONES[idx % POST_TONES.length]}`}
                >
                  <p className="line-clamp-4 text-xs leading-relaxed font-medium break-words">
                    {post.body}
                  </p>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] opacity-80">
                    <span>— {post.authorName}</span>
                    {post.authorId === currentUserId ? (
                      <button
                        type="button"
                        disabled={deletingId === post.id}
                        onClick={() => void handleDelete(post.id)}
                        aria-label="Delete update"
                        className="rounded p-0.5 hover:bg-black/10 disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
              No team updates yet — share one above.
            </p>
          )}

          {polaroids.length > 0 ? (
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Latest Feed Snapshots
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {polaroids.map((item) => (
                  <Link
                    key={item.id}
                    href="/feed"
                    className="group overflow-hidden rounded-lg border border-border bg-canvas p-1.5 transition-colors hover:border-primary/45"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-md bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbUrl}
                        alt={item.caption || `Feed photo by ${item.authorName}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="mt-1.5 truncate text-[11px] font-medium text-foreground">
                      {item.authorName}
                    </p>
                    {item.caption ? (
                      <p className="truncate text-[10px] text-muted-foreground">
                        {item.caption}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
          </>
          )}
        </div>
      </div>
    </div>
  );
}
