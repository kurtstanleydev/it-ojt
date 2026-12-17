"use client";

import { Globe2 } from "lucide-react";
import Link from "next/link";
import { useWorkspacePresenceSnapshot } from "@/components/presence/use-workspace-presence";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";

export function FeedOnlineStrip() {
  const { peers, worldPeers } = useWorkspacePresenceSnapshot();

  if (peers.length === 0) return null;

  return (
    <section
      aria-label="Online teammates"
      className="flex items-center gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
    >
      {worldPeers.length > 0 ? (
        <Link
          href="/world"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-700 transition-colors active:scale-[0.97] dark:text-emerald-300"
        >
          <Globe2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Join World ({worldPeers.length})</span>
        </Link>
      ) : null}

      {peers.map((peer) => {
        const inWorld = peer.area === "world";
        const href = inWorld
          ? "/world"
          : buildMemberProfileHref(peer.userId, { from: "feed" });
        return (
          <Link
            key={peer.userId}
            href={href}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border bg-surface pr-3 pl-1.5 text-xs transition-colors active:scale-[0.97]",
              inWorld ? "border-emerald-500/30" : "border-border",
            )}
          >
            <SettingsAvatar
              name={peer.fullName}
              seed={peer.userId}
              avatarUrl={peer.avatarUrl}
              size="xs"
              online
              onlineRingClassName="ring-surface"
            />
            <span className="max-w-[96px] truncate font-medium text-foreground">
              {peer.firstName}
            </span>
            {inWorld ? (
              <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[9.5px] font-semibold leading-none text-emerald-700 dark:text-emerald-300">
                World
              </span>
            ) : null}
          </Link>
        );
      })}
    </section>
  );
}
