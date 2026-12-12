"use client";

import { Search, X } from "lucide-react";
import type { FeedContributorSummary } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";

export type FeedFilterTab = "all" | "mine" | "only_me" | "admins" | "photos";

interface FeedFilterBarProps {
  tabs: ReadonlyArray<{ id: FeedFilterTab; label: string }>;
  activeFilter: FeedFilterTab;
  onSelectFilter: (tab: FeedFilterTab) => void;
  contributors: FeedContributorSummary[];
  selectedAuthorId: string | null;
  selectedAuthorName: string | null;
  onSelectAuthor: (authorId: string | null) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  mobileSearchOpen: boolean;
  onToggleMobileSearch: () => void;
  hasActiveFilter: boolean;
  onReset: () => void;
}

export function FeedFilterBar({
  tabs,
  activeFilter,
  onSelectFilter,
  contributors,
  selectedAuthorId,
  selectedAuthorName,
  onSelectAuthor,
  searchQuery,
  onSearchQueryChange,
  mobileSearchOpen,
  onToggleMobileSearch,
  hasActiveFilter,
  onReset,
}: FeedFilterBarProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="no-scrollbar -ml-4 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 pl-4 pr-1 sm:ml-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {tabs.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectFilter(tab.id)}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors duration-150 active:scale-[0.97] sm:h-7",
                  active
                    ? "bg-foreground text-background"
                    : "bg-subtle/70 text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}

          {contributors.length > 1 ? (
            <select
              aria-label="Filter by teammate"
              value={selectedAuthorId ?? ""}
              onChange={(e) => onSelectAuthor(e.target.value || null)}
              className="h-8 shrink-0 rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none sm:h-7 lg:hidden"
            >
              <option value="">All teammates</option>
              {contributors.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName} ({member.postCount})
                </option>
              ))}
            </select>
          ) : null}

          {selectedAuthorName ? (
            <button
              type="button"
              onClick={() => onSelectAuthor(null)}
              className="hidden h-7 shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary lg:inline-flex"
            >
              {selectedAuthorName}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={onReset}
              className="shrink-0 px-2 text-xs font-medium text-muted-foreground hover:text-foreground sm:ml-auto sm:px-0"
            >
              Reset
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onToggleMobileSearch}
          aria-label={mobileSearchOpen ? "Close search" : "Search feed"}
          aria-expanded={mobileSearchOpen}
          className={cn(
            "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 sm:hidden",
            mobileSearchOpen || searchQuery
              ? "border-foreground/20 bg-subtle text-foreground"
              : "border-border bg-surface text-muted-foreground",
          )}
        >
          {mobileSearchOpen ? (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileSearchOpen || searchQuery ? (
        <div className="relative sm:hidden">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus={mobileSearchOpen}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search posts & comments…"
            aria-label="Search feed posts"
            className="h-9 w-full rounded-full border border-border bg-surface pr-8 pl-8.5 text-base text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-foreground/25 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchQueryChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
