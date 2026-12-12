"use client";

import { ChevronRight, Search, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface TeamDirectoryCardProps {
  members: WorkspaceMemberSummary[];
  currentUserId: string;
}

export function TeamDirectoryCard({
  members,
  currentUserId,
}: TeamDirectoryCardProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const cleaned = query.trim().toLowerCase();
    if (!cleaned) return members;
    return members.filter(
      (member) =>
        member.full_name.toLowerCase().includes(cleaned) ||
        (member.headline ?? "").toLowerCase().includes(cleaned) ||
        member.role.toLowerCase().includes(cleaned),
    );
  }, [members, query]);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Team directory
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Tap any teammate to view their OJT progress, approved docs, and feed
            posts.
          </p>
        </div>
        <span className="self-start rounded-full bg-subtle px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums sm:self-auto">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>

      {members.length > 5 ? (
        <div className="border-b border-border/70 px-4 py-2.5 sm:px-5">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search teammates"
              placeholder="Search teammates by name or role…"
              className="h-8 w-full rounded-lg border border-border bg-field pr-8 pl-8 text-base text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-xs [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
          No teammates match &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {filtered.map((member) => {
            const isSelf = member.id === currentUserId;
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
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium capitalize",
                            member.role === "admin"
                              ? "bg-accent-soft text-primary"
                              : "bg-subtle text-muted-foreground",
                          )}
                        >
                          {member.role === "admin" ? (
                            <ShieldCheck
                              className="h-2.5 w-2.5"
                              aria-hidden="true"
                            />
                          ) : null}
                          {member.role}
                        </span>
                        {isSelf ? (
                          <span className="text-[11px] text-muted-foreground">
                            You
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {member.headline?.trim()
                          ? member.headline
                          : `${member.required_hours}h OJT target`}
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
  );
}
