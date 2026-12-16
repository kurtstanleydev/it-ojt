"use client";

import { ArrowUpRight, MapPin, Paintbrush } from "lucide-react";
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
  onCustomizeOwnDesk?: () => void;
  onClose: () => void;
}

export function WorldMenuTeamTab({
  members,
  onlineUserIds,
  currentUserId,
  onWalkToDesk,
  onCustomizeOwnDesk,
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
    <div className="space-y-4">
      {/* Quiet Inline Summary Strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <strong className="font-semibold">{onlineCount}</strong> on island
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <strong className="font-semibold text-foreground">{onShiftCount}</strong> on shift
        </span>
        <span>
          <strong className="font-semibold text-foreground">{members.length}</strong> total
        </span>
      </div>

      {/* Spacious 2-Column Teammate Grid */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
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
              className="flex items-center justify-between gap-3 rounded-xl border border-border/85 bg-canvas px-3.5 py-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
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
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {member.fullName}
                    </p>
                    {isSelf ? (
                      <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-muted-foreground">
                        You
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10.5px] text-muted-foreground">
                    <span className="truncate">{statusText}</span>
                    <span className="shrink-0 tabular-nums">
                      {member.totalRenderedHours.toFixed(0)}/{member.requiredHours}h
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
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

              <div className="flex shrink-0 items-center gap-1.5">
                {isSelf && onCustomizeOwnDesk ? (
                  <button
                    type="button"
                    onClick={() => {
                      onCustomizeOwnDesk();
                      onClose();
                    }}
                    title="Customize your desk"
                    aria-label="Customize your desk"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/35 bg-primary/8 text-primary transition-colors active:scale-95 hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    onWalkToDesk(member.id);
                    onClose();
                  }}
                  title={`Walk to ${member.firstName}'s desk`}
                  aria-label={`Walk to ${member.firstName}'s desk`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors active:scale-95 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <Link
                  href={buildMemberProfileHref(member.id, { from: "world" })}
                  title={`View ${member.firstName}'s profile`}
                  aria-label={`View ${member.firstName}'s profile`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors active:scale-95 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
