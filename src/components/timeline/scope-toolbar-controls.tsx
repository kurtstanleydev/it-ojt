"use client";

import {
  Folder,
  Search,
  SlidersHorizontal,
  User,
  Users,
  X,
} from "lucide-react";
import type { FormEvent, RefObject } from "react";
import {
  TimelineFilterPopover,
  TimelineSearchInput,
} from "@/components/timeline/timeline-filter-panel";
import type {
  TimelineScope,
  TimelineViewMode,
  WorkspaceMemberSummary,
} from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

const VIEW_MODES: readonly TimelineViewMode[] = ["month", "week", "folders"];

interface ScopeToolbarControlsProps {
  scope: TimelineScope;
  view: TimelineViewMode;
  isSearching: boolean;
  searchQuery: string;
  draftSearch: string;
  showMobileSearchRow: boolean;
  hasAnyFilterOptions: boolean;
  hasMemberFilter: boolean;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  tag: string | null;
  availableTags: string[];
  activeFilterCount: number;
  activeMemberName: string | null;
  filterOpen: boolean;
  desktopFilterRef: RefObject<HTMLDivElement | null>;
  desktopSearchRef: RefObject<HTMLInputElement | null>;
  mobileSearchRef: RefObject<HTMLInputElement | null>;
  onChangeScope: (scope: TimelineScope) => void;
  onChangeView: (view: TimelineViewMode) => void;
  onDraftSearchChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClearSearch: () => void;
  onToggleMobileSearch: () => void;
  onToggleFilter: () => void;
  onSelectMember: (memberId: string | null) => void;
  onSelectTag: (tag: string | null) => void;
  onClearAllFilters: () => void;
}

export function ScopeToolbarControls({
  scope,
  view,
  isSearching,
  searchQuery,
  draftSearch,
  showMobileSearchRow,
  hasAnyFilterOptions,
  hasMemberFilter,
  memberId,
  members,
  tag,
  availableTags,
  activeFilterCount,
  activeMemberName,
  filterOpen,
  desktopFilterRef,
  desktopSearchRef,
  mobileSearchRef,
  onChangeScope,
  onChangeView,
  onDraftSearchChange,
  onSearchSubmit,
  onClearSearch,
  onToggleMobileSearch,
  onToggleFilter,
  onSelectMember,
  onSelectTag,
  onClearAllFilters,
}: ScopeToolbarControlsProps) {
  return (
    <>
      <section
        aria-label="Timeline controls"
        data-tour="timeline-controls"
        className="space-y-2 border-y border-border py-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            {/* Mobile compact scope toggle */}
            <button
              type="button"
              onClick={() => onChangeScope(scope === "mine" ? "team" : "mine")}
              aria-label={`Scope: ${scope === "mine" ? "My Docs" : "All Team"}. Tap to switch.`}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium transition-colors duration-120 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden",
                scope === "team"
                  ? "border-primary/40 bg-accent-soft text-primary"
                  : "border-border bg-surface text-foreground",
              )}
            >
              {scope === "mine" ? (
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{scope === "mine" ? "Mine" : "Team"}</span>
            </button>

            {/* Desktop segmented scope switcher */}
            <div
              role="group"
              aria-label="Gallery scope"
              className="hidden h-8 items-center rounded-lg bg-subtle/80 p-0.5 sm:inline-flex"
            >
              <button
                type="button"
                aria-pressed={scope === "mine"}
                onClick={() => onChangeScope("mine")}
                className={cn(
                  "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  scope === "mine"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                My Docs
              </button>
              <button
                type="button"
                aria-pressed={scope === "team"}
                onClick={() => onChangeScope("team")}
                className={cn(
                  "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  scope === "team"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                All Team
              </button>
            </div>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border sm:inline-block"
            />

            {/* View mode tabs */}
            <div
              role="group"
              aria-label="Timeline view mode"
              className="inline-flex h-8 items-center gap-0.5 rounded-lg bg-subtle/60 p-0.5 sm:bg-transparent sm:p-0"
            >
              {VIEW_MODES.map((option) => {
                const active = !isSearching && view === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeView(option)}
                    className={cn(
                      "inline-flex h-full items-center gap-1 rounded-md px-2 text-[11.5px] font-medium capitalize transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:px-2.5 sm:text-xs",
                      active
                        ? "seg-active sm:bg-accent-soft sm:font-semibold sm:text-primary sm:shadow-none"
                        : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    {option === "folders" ? (
                      <Folder
                        className="hidden h-3 w-3 sm:inline-block"
                        aria-hidden="true"
                      />
                    ) : null}
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Search + Filter */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden w-52 sm:block md:w-60">
              <TimelineSearchInput
                inputRef={desktopSearchRef}
                value={draftSearch}
                committedQuery={searchQuery}
                showShortcutHint
                onChange={onDraftSearchChange}
                onSubmit={onSearchSubmit}
                onClear={onClearSearch}
              />
            </div>

            <button
              type="button"
              aria-expanded={showMobileSearchRow}
              aria-label="Toggle search"
              onClick={onToggleMobileSearch}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-120 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden",
                showMobileSearchRow
                  ? "border-primary/40 bg-accent-soft text-primary"
                  : "border-border bg-surface text-muted-foreground",
              )}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {hasAnyFilterOptions ? (
              <div ref={desktopFilterRef} className="relative shrink-0">
                <button
                  type="button"
                  aria-expanded={filterOpen}
                  aria-haspopup="dialog"
                  aria-label={
                    activeFilterCount > 0
                      ? `Filters (${activeFilterCount} active)`
                      : "Filter timeline"
                  }
                  onClick={onToggleFilter}
                  className={cn(
                    "relative inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors duration-120 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2.5",
                    activeFilterCount > 0 || filterOpen
                      ? "border-primary/40 bg-accent-soft text-primary"
                      : "border-border bg-surface text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <SlidersHorizontal
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Filter</span>
                  {activeFilterCount > 0 ? (
                    <span className="font-mono text-[10.5px] font-semibold tabular-nums">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                {filterOpen ? (
                  <div className="hidden md:block">
                    <TimelineFilterPopover
                      hasMemberFilter={hasMemberFilter}
                      memberId={memberId}
                      members={members}
                      tag={tag}
                      availableTags={availableTags}
                      activeFilterCount={activeFilterCount}
                      onSelectMember={onSelectMember}
                      onSelectTag={onSelectTag}
                      onClearAll={onClearAllFilters}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {showMobileSearchRow ? (
          <div className="sm:hidden">
            <TimelineSearchInput
              inputRef={mobileSearchRef}
              value={draftSearch}
              committedQuery={searchQuery}
              onChange={onDraftSearchChange}
              onSubmit={onSearchSubmit}
              onClear={onClearSearch}
            />
          </div>
        ) : null}
      </section>

      {activeMemberName || tag || isSearching ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {isSearching ? (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {activeMemberName ? (
            <button
              type="button"
              onClick={() => onSelectMember(null)}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{activeMemberName}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          {tag ? (
            <button
              type="button"
              onClick={() => onSelectTag(null)}
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary transition-opacity duration-120 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{tag}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
