"use client";

import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import type { WorldMemberSnapshot } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldMenuTeamTabProps {
  members: readonly WorldMemberSnapshot[];
  onlineUserIds: readonly string[];
  currentUserId: string;
  onWalkToDesk: (memberId: string) => void;
  onClose: () => void;
}

export function WorldMenuTeamTab({
  members,
  onlineUserIds,
  currentUserId,
  onWalkToDesk,
  onClose,
}: WorldMenuTeamTabProps) {
  const onlineSet = new Set(onlineUserIds);

  const sortedMembers = [...members].sort((a, b) => {
    const aScore =
      (onlineSet.has(a.id) ? 4 : 0) +
      (a.shiftStatus === "clocked_in" ? 2 : a.shiftStatus === "completed" ? 1 : 0);
    const bScore =
      (onlineSet.has(b.id) ? 4 : 0) +
      (b.shiftStatus === "clocked_in" ? 2 : b.shiftStatus === "completed" ? 1 : 0);
    if (aScore !== bScore) return bScore - aScore;
    return a.fullName.localeCompare(b.fullName);
  });

  const onlineCount = sortedMembers.filter((m) => onlineSet.has(m.id)).length;
  const onShiftCount = sortedMembers.filter(
    (m) => m.shiftStatus === "clocked_in",
  ).length;

  return (
    <div className="space-y-3">
      {/* Compact Cohort Presence Bar */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-2">
          <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
            Online
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {onlineCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-2">
          <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
            On Shift
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
            {onShiftCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2.5 py-2">
          <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
            Team
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
            {members.length}
          </p>
        </div>
      </div>

      {/* Teammate Roster Cards */}
      <div className="space-y-1.5">
        {sortedMembers.map((member) => {
          const isOnline = onlineSet.has(member.id);
          const isInShift = member.shiftStatus === "clocked_in";
          const isDone = member.shiftStatus === "completed";
          const pct = Math.min(100, Math.max(0, member.percentComplete));
          const isSelf = member.id === currentUserId;

          const statusText = isOnline
            ? isInShift
              ? "On Island · Shift"
              : "On Island"
            : isInShift
              ? "On Shift"
              : isDone
                ? `Done · ${member.todayRenderedHours.toFixed(1)}h`
                : "Offline";

          return (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2.5 rounded-lg border border-border/80 bg-canvas px-2.5 py-2"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <div className="relative shrink-0">
                  <SettingsAvatar
                    name={member.fullName}
                    seed={member.id}
                    avatarUrl={member.avatarUrl}
                    size="sm"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-canvas",
                      isOnline
                        ? "bg-emerald-500"
                        : isInShift
                          ? "bg-sky-500"
                          : "bg-muted-foreground/35",
                    )}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-medium text-foreground">
                      {member.firstName}
                    </p>
                    {isSelf ? (
                      <span className="shrink-0 rounded bg-subtle px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-muted-foreground">
                        You
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
                    <span className="truncate">{statusText}</span>
                    <span className="shrink-0 tabular-nums">
                      {member.totalRenderedHours.toFixed(0)}/{member.requiredHours}h
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="mt-1 h-1 w-full overflow-hidden rounded-full bg-subtle"
                  >
                    <div
                      className={cn(
                        "h-full origin-left rounded-full transition-transform duration-300",
                        pct >= 100 ? "bg-status-success" : "bg-primary",
                      )}
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onWalkToDesk(member.id);
                    onClose();
                  }}
                  title={`Walk to ${member.firstName}'s desk`}
                  aria-label={`Walk to ${member.firstName}'s desk`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <Link
                  href={buildMemberProfileHref(member.id, { from: "world" })}
                  title={`View ${member.firstName}'s profile`}
                  aria-label={`View ${member.firstName}'s profile`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
