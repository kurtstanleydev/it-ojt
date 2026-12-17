"use client";

import { ArrowUpRight, Globe2, X } from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import {
  formatPresenceStatusLabel,
  type WorkspacePresencePeer,
} from "@/lib/presence/workspace-presence";
import { cn } from "@/lib/utils";

interface PresencePopoverContentProps {
  peers: WorkspacePresencePeer[];
  worldPeers: WorkspacePresencePeer[];
  isWorldActive: boolean;
  onClose: () => void;
  compact?: boolean;
}

export function PresencePopoverContent({
  peers,
  worldPeers,
  isWorldActive,
  onClose,
  compact = false,
}: PresencePopoverContentProps) {
  const worldCount = worldPeers.length;

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-full",
              peers.length > 0 ? "bg-emerald-500" : "bg-muted-foreground/45",
            )}
          />
          <h2 className="text-xs font-semibold tracking-[-0.01em] text-foreground">
            Online now
          </h2>
          <span className="rounded-full bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground tabular-nums">
            {peers.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close online teammates"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Primary OJT World CTA */}
      {!isWorldActive ? (
        <div className="border-b border-border/70 p-3">
          <Link
            href="/world"
            onClick={onClose}
            className={cn(
              "flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-120 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              worldCount > 0
                ? "border-emerald-500/30 bg-emerald-500/[0.08] text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-emerald-500/[0.13]"
                : "border-border bg-subtle/50 text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  worldCount > 0
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-surface text-muted-foreground ring-1 ring-inset ring-border",
                )}
              >
                <Globe2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold leading-tight text-foreground">
                  {worldCount > 0
                    ? `Join ${worldCount} ${worldCount === 1 ? "teammate" : "teammates"} in World`
                    : "Open OJT World"}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {worldCount > 0
                    ? worldPeers
                        .slice(0, 3)
                        .map((p) => p.firstName)
                        .join(", ") +
                      (worldCount > 3 ? ` +${worldCount - 3}` : "")
                    : "Hang out live on the island"}
                </p>
              </div>
            </div>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        </div>
      ) : null}

      {/* Online Teammates List */}
      <div
        className={cn(
          "overflow-y-auto overscroll-contain",
          compact ? "max-h-[300px]" : "max-h-[min(52dvh,380px)]",
        )}
      >
        {peers.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs font-medium text-foreground">
              No other teammates online
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              You’ll see teammates here when they open the workspace or World.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {peers.map((peer) => {
              const inWorld = peer.area === "world";
              const statusLabel = formatPresenceStatusLabel(peer);
              return (
                <li
                  key={peer.userId}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                >
                  <Link
                    href={`/profile/${peer.userId}`}
                    onClick={onClose}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-0.5 transition-colors active:bg-subtle/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60"
                  >
                    <SettingsAvatar
                      name={peer.fullName}
                      seed={peer.userId}
                      avatarUrl={peer.avatarUrl}
                      size="sm"
                      online
                      onlineRingClassName="ring-surface"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium leading-tight text-foreground">
                        {peer.fullName}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 truncate text-[11px] leading-tight",
                          inWorld
                            ? "font-medium text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {statusLabel}
                      </p>
                    </div>
                  </Link>

                  {inWorld && !isWorldActive ? (
                    <Link
                      href="/world"
                      onClick={onClose}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-semibold text-emerald-700 transition-colors active:bg-emerald-500/20 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <Globe2 className="h-3 w-3" aria-hidden="true" />
                      Join
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
