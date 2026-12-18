"use client";

import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { RoleBadge } from "@/components/ui/role-badge";
import { isOjtTrackedUser } from "@/lib/auth/modules";
import {
  getRoleDefaultHeadline,
  getRoleLabel,
} from "@/lib/auth/roles";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface TeamDirectoryCardProps {
  members: WorkspaceMemberSummary[];
  currentUserId: string;
}

type DirectoryFilter = "all" | ProfileRole;

export function TeamDirectoryCard({
  members,
  currentUserId,
}: TeamDirectoryCardProps) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<DirectoryFilter>("all");

  const counts = useMemo(() => {
    let admin = 0;
    let mentor = 0;
    let member = 0;
    for (const m of members) {
      if (m.role === "admin") admin += 1;
      else if (m.role === "mentor") mentor += 1;
      else member += 1;
    }
    return { admin, mentor, member };
  }, [members]);

  const filtered = useMemo(() => {
    const cleaned = query.trim().toLowerCase();
    return members.filter((member) => {
      if (roleFilter !== "all" && member.role !== roleFilter) return false;
      if (!cleaned) return true;
      const roleLabel = getRoleLabel(member.role).toLowerCase();
      return (
        member.full_name.toLowerCase().includes(cleaned) ||
        (member.headline ?? "").toLowerCase().includes(cleaned) ||
        member.role.toLowerCase().includes(cleaned) ||
        roleLabel.includes(cleaned)
      );
    });
  }, [members, query, roleFilter]);

  const roleTabs: ReadonlyArray<{
    id: DirectoryFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: members.length },
    { id: "member", label: "Interns", count: counts.member },
    { id: "mentor", label: "Mentors", count: counts.mentor },
    { id: "admin", label: "Admins", count: counts.admin },
  ];

  const showRolePills = counts.mentor > 0 || members.length > 3;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">
            Team directory
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {members.length} {members.length === 1 ? "person" : "people"} in
            this workspace
          </p>
        </div>

        {showRolePills ? (
          <div
            role="group"
            aria-label="Filter directory by role"
            className="inline-flex flex-wrap items-center gap-1"
          >
            {roleTabs.map((tab) => {
              const active = roleFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoleFilter(tab.id)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-md px-2.5 text-[11.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:px-2",
                    active
                      ? "bg-subtle text-foreground"
                      : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {members.length > 4 ? (
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search teammates"
            placeholder="Search by name, track, or role…"
            className="h-9 w-full rounded-lg border border-border bg-field pr-8 pl-9 text-base text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-xs [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1 inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground sm:right-2 sm:h-6 sm:w-6"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-muted-foreground">
            {query.trim()
              ? `No teammates match "${query.trim()}".`
              : "No teammates in this role yet."}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((member) => {
              const isSelf = member.id === currentUserId;
              const subline = member.headline?.trim()
                ? member.headline
                : isOjtTrackedUser(member.role, member.enabled_modules)
                  ? `${member.required_hours}h OJT target`
                  : member.enabled_modules
                    ? "Guest · OJT World"
                    : getRoleDefaultHeadline(member.role);

              return (
                <li key={member.id}>
                  <Link
                    href={buildMemberProfileHref(member.id, {
                      from: "directory",
                    })}
                    className="group flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors duration-120 active:bg-subtle/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/45 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <SettingsAvatar
                        name={member.full_name}
                        seed={member.id}
                        avatarUrl={member.avatar_url}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-[13.5px] font-medium text-foreground">
                            {member.full_name}
                          </p>
                          <RoleBadge role={member.role} size="xs" />
                          {isSelf ? (
                            <span className="text-[11px] text-muted-foreground">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {subline}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
