"use client";

import { ArrowUpRight, Compass, Flag, MapPin, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { EXPEDITION_MILESTONES } from "@/lib/world/layout";
import type {
  WorldMemberSnapshot,
  WorldWorkspaceStats,
} from "@/lib/world/types";

const REVERSED_EXPEDITION_MILESTONES = [...EXPEDITION_MILESTONES].reverse();

interface WorldExpeditionPanelProps {
  members: readonly WorldMemberSnapshot[];
  stats: WorldWorkspaceStats;
  currentUserId: string;
  onFocusDesk: (memberId: string) => void;
  onClose: () => void;
}

export function WorldExpeditionPanel({
  members,
  stats,
  currentUserId,
  onFocusDesk,
  onClose,
}: WorldExpeditionPanelProps) {
  const teamPct =
    stats.totalRequiredHours > 0
      ? Math.min(100, (stats.totalTeamHours / stats.totalRequiredHours) * 100)
      : 0;
  const ranked = useMemo(
    () => [...members].sort((a, b) => b.percentComplete - a.percentComplete),
    [members],
  );
  const maxPercent = ranked[0]?.percentComplete ?? 0;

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
            <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">
              486-Hour Expedition Map
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expedition map"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          {/* Cohort Overview Bar */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-canvas px-3 py-2">
              <p className="font-mono text-[10px] uppercase text-muted-foreground">
                Team Hours
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-primary tabular-nums">
                {stats.totalTeamHours.toFixed(1)}h
              </p>
            </div>
            <div className="rounded-lg border border-border bg-canvas px-3 py-2">
              <p className="font-mono text-[10px] uppercase text-muted-foreground">
                Cohort Avg
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                {teamPct.toFixed(0)}%
              </p>
            </div>
            <div className="rounded-lg border border-border bg-canvas px-3 py-2">
              <p className="font-mono text-[10px] uppercase text-muted-foreground">
                Graduated
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-status-success tabular-nums">
                {stats.graduatedCount}/{members.length}
              </p>
            </div>
          </div>

          {/* Interactive Winding Route Track */}
          <div className="rounded-xl border border-border bg-canvas p-3.5">
            <div className="relative h-24 w-full">
              <svg
                viewBox="0 0 600 84"
                className="h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M 24 56 C 115 18, 195 74, 300 42 C 405 10, 485 68, 576 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeDasharray="6 5"
                  className="text-border"
                />
                {EXPEDITION_MILESTONES.map((ms) => {
                  const t = ms.percent / 100;
                  const cx = 24 + t * 552;
                  const cy = 56 - Math.sin(t * Math.PI * 1.5) * 18 - t * 24;
                  const reached = maxPercent >= ms.percent;
                  return (
                    <g key={ms.name}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={ms.percent === 100 ? 6 : 4.5}
                        className={
                          ms.percent === 100
                            ? "fill-amber-400"
                            : reached
                              ? "fill-primary"
                              : "fill-muted-foreground/40"
                        }
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Positioned Teammate Avatar Pins */}
              {ranked.map((member, idx) => {
                const leftPct = 4 + (member.percentComplete / 100) * 92;
                const topPx = 16 + (idx % 3) * 20;
                return (
                  <button
                    key={member.id}
                    type="button"
                    title={`${member.fullName} · ${member.totalRenderedHours.toFixed(1)}h (${member.percentComplete.toFixed(0)}%)`}
                    onClick={() => {
                      onFocusDesk(member.id);
                      onClose();
                    }}
                    style={{ left: `${leftPct}%`, top: `${topPx}px` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface transition-transform duration-120 hover:z-20 hover:scale-110"
                  >
                    <SettingsAvatar
                      name={member.fullName}
                      seed={member.id}
                      avatarUrl={member.avatarUrl}
                      size="xs"
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-border/70 pt-2.5 sm:grid-cols-7">
              {EXPEDITION_MILESTONES.map((ms) => (
                <div key={ms.name} className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold text-primary tabular-nums">
                    {ms.hours}h
                  </p>
                  <p className="truncate text-[10.5px] font-medium text-foreground">
                    {ms.name}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Ranked Intern Trail Roster */}
          <div className="divide-y divide-border rounded-xl border border-border bg-canvas">
            {ranked.map((member) => {
              const currentZone =
                REVERSED_EXPEDITION_MILESTONES.find((ms) => member.percentComplete >= ms.percent) ??
                EXPEDITION_MILESTONES[0]!;
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SettingsAvatar
                      name={member.fullName}
                      seed={member.id}
                      avatarUrl={member.avatarUrl}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">
                        {member.fullName}
                        {member.id === currentUserId ? " (You)" : ""}
                      </p>
                      <p className="flex items-center gap-1 truncate font-mono text-[10.5px] text-muted-foreground">
                        <Flag className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        {currentZone.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {member.totalRenderedHours.toFixed(1)}h
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onFocusDesk(member.id);
                        onClose();
                      }}
                      title="Walk to desk"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-subtle hover:text-foreground"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      href={buildMemberProfileHref(member.id, { from: "world" })}
                      title="View profile"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-subtle hover:text-foreground"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
