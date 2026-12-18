"use client";

import { useMemo, useState } from "react";
import { TeamMemberRow } from "@/components/settings/team-member-row";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface TeamMembersManagerProps {
  members: WorkspaceMemberSummary[];
  currentUserId: string;
}

type RoleFilter = "all" | ProfileRole;

export function TeamMembersManager({
  members,
  currentUserId,
}: TeamMembersManagerProps) {
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const visibleMembers = useMemo(
    () => members.filter((member) => !removedIds.includes(member.id)),
    [members, removedIds],
  );

  const counts = useMemo(() => {
    let admin = 0;
    let mentor = 0;
    let member = 0;
    for (const m of visibleMembers) {
      if (m.role === "admin") admin += 1;
      else if (m.role === "mentor") mentor += 1;
      else member += 1;
    }
    return { admin, mentor, member };
  }, [visibleMembers]);

  const filteredMembers = useMemo(
    () =>
      roleFilter === "all"
        ? visibleMembers
        : visibleMembers.filter((m) => m.role === roleFilter),
    [visibleMembers, roleFilter],
  );

  const filterOptions: ReadonlyArray<{
    id: RoleFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: visibleMembers.length },
    { id: "member", label: "Interns", count: counts.member },
    { id: "mentor", label: "Mentors", count: counts.mentor },
    { id: "admin", label: "Admins", count: counts.admin },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Roles &amp; access
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {counts.member} {counts.member === 1 ? "intern" : "interns"} ·{" "}
            {counts.mentor} {counts.mentor === 1 ? "mentor" : "mentors"} ·{" "}
            {counts.admin} {counts.admin === 1 ? "admin" : "admins"}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter members by role"
          className="inline-flex flex-wrap items-center gap-1"
        >
          {filterOptions.map((opt) => {
            const active = roleFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRoleFilter(opt.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-subtle text-foreground"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <span>{opt.label}</span>
                <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredMembers.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
          No {roleFilter === "member" ? "interns" : `${roleFilter}s`} assigned
          yet. Expand any teammate under All to update their role.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {filteredMembers.map((member) => (
            <TeamMemberRow
              key={`${member.id}:${member.role}:${(member.enabled_modules ?? []).join(",")}:${member.ojt_start_date ?? ""}:${member.required_hours}`}
              member={member}
              isCurrentUser={member.id === currentUserId}
              isLastAdmin={member.role === "admin" && counts.admin <= 1}
              onRemoved={(id) => setRemovedIds((prev) => [...prev, id])}
            />
          ))}
        </div>
      )}
    </section>
  );
}
