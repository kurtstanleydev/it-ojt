"use client";

import {
  CheckCheck,
  CheckSquare,
  Columns2,
  LayoutGrid,
  Loader2,
  Rows3,
  X,
} from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import type { ReviewStatusTab } from "@/lib/photos/review-service";
import { cn } from "@/lib/utils";

export type ReviewViewMode = "studio" | "grid";

export interface ReviewAuthorOption {
  id: string;
  name: string;
  avatarUrl: string | null;
  count: number;
}

interface ReviewToolbarProps {
  activeTab: ReviewStatusTab;
  counts: { all: number; pending: number; rejected: number; approved: number };
  totalTabItems: number;
  visibleCount: number;
  authorOptions: ReviewAuthorOption[];
  activeAuthorId: string;
  viewMode: ReviewViewMode;
  selectionMode: boolean;
  selectedCount: number;
  isApprovingAll: boolean;
  isBusyGlobal: boolean;
  onSelectAuthor: (authorId: string) => void;
  onViewModeChange: (mode: ReviewViewMode) => void;
  onToggleSelectionMode: () => void;
  onSelectAllVisible: () => void;
  onApproveAllPending: () => void;
}

const TABS: ReadonlyArray<{ id: ReviewStatusTab; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "rejected", label: "Rejected" },
  { id: "approved", label: "Approved" },
  { id: "all", label: "All" },
];

export function ReviewToolbar({
  activeTab,
  counts,
  totalTabItems,
  visibleCount,
  authorOptions,
  activeAuthorId,
  viewMode,
  selectionMode,
  selectedCount,
  isApprovingAll,
  isBusyGlobal,
  onSelectAuthor,
  onViewModeChange,
  onToggleSelectionMode,
  onSelectAllVisible,
  onApproveAllPending,
}: ReviewToolbarProps) {
  const allVisibleSelected =
    visibleCount > 0 && selectedCount >= visibleCount;
  const hasActions = visibleCount > 0;

  return (
    <div className="space-y-3">
      {/* Editorial Masthead */}
      <header
        className={cn(
          "flex-wrap items-center justify-between gap-2.5 sm:flex sm:gap-3",
          hasActions ? "flex" : "hidden",
        )}
      >
        <h1 className="hidden text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:block">
          Review Queue
        </h1>

        {hasActions ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-2">
            {/* View Mode Toggle: Studio|Grid on desktop, Queue|Grid on mobile */}
            <div
              role="group"
              aria-label="Queue layout"
              className="inline-flex h-9 items-center rounded-lg border border-border bg-subtle/60 p-0.5 sm:h-8"
            >
              <button
                type="button"
                aria-pressed={viewMode === "studio"}
                onClick={() => onViewModeChange("studio")}
                className={cn(
                  "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  viewMode === "studio"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <Columns2
                  className="hidden h-3.5 w-3.5 lg:block"
                  aria-hidden="true"
                />
                <Rows3
                  className="h-3.5 w-3.5 lg:hidden"
                  aria-hidden="true"
                />
                <span className="hidden lg:inline">Studio</span>
                <span className="lg:hidden">Queue</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => onViewModeChange("grid")}
                className={cn(
                  "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-[color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  viewMode === "grid"
                    ? "seg-active"
                    : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {selectionMode ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onSelectAllVisible}
                    className="h-9 sm:h-8"
                  >
                    {allVisibleSelected
                      ? "Clear all"
                      : `Select all (${visibleCount})`}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onToggleSelectionMode}
                    className="h-9 sm:h-8"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Done
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onToggleSelectionMode}
                  className="h-9 sm:h-8"
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Select</span>
                </Button>
              )}

              {activeTab === "pending" && !selectionMode ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={isApprovingAll || isBusyGlobal}
                  onClick={onApproveAllPending}
                  className="h-9 sm:h-8"
                >
                  {isApprovingAll ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    Approve all
                    <span className="ml-1 font-mono text-[11px] tabular-nums opacity-85">
                      ({visibleCount})
                    </span>
                  </span>
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {/* Hairline Status Tabs + Intern Filter Pills */}
      <section
        aria-label="Review queue filters"
        data-tour="review-queue"
        className="space-y-2.5 border-b border-border pb-3"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Review status"
            className="flex w-full items-center rounded-lg bg-subtle/75 p-0.5 sm:inline-flex sm:w-auto"
          >
            {TABS.map(({ id, label }) => {
              const active = activeTab === id;
              const count = counts[id];
              return (
                <Link
                  key={id}
                  href={id === "pending" ? "/review" : `/review?status=${id}`}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex h-8 flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[11.5px] font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial sm:gap-1.5 sm:px-3 sm:text-xs",
                    active
                      ? "seg-active"
                      : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums sm:text-[10.5px]",
                      active && id === "pending" && count > 0
                        ? "bg-accent-soft text-primary"
                        : "bg-subtle text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Scrollable Intern Filter Pills */}
          {authorOptions.length > 1 ? (
            <div
              role="group"
              aria-label="Filter submissions by intern"
              className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:justify-end"
            >
              <button
                type="button"
                aria-pressed={activeAuthorId === ""}
                onClick={() => onSelectAuthor("")}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-[color,background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  activeAuthorId === ""
                    ? "border-primary/40 bg-accent-soft text-primary"
                    : "border-border bg-surface text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                )}
              >
                <span>All interns</span>
                <span className="font-mono text-[10.5px] tabular-nums opacity-80">
                  {totalTabItems}
                </span>
              </button>

              {authorOptions.map((author) => {
                const isSelected = activeAuthorId === author.id;
                const firstName = author.name.split(/\s+/)[0] || author.name;
                return (
                  <button
                    key={author.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={author.name}
                    onClick={() =>
                      onSelectAuthor(isSelected ? "" : author.id)
                    }
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-1 text-xs font-medium transition-[color,background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary/40 bg-accent-soft text-primary"
                        : "border-border bg-surface text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    <SettingsAvatar
                      name={author.name}
                      seed={author.id}
                      avatarUrl={author.avatarUrl}
                      size="xs"
                    />
                    <span className="max-w-[7.5rem] truncate">{firstName}</span>
                    <span className="font-mono text-[10.5px] tabular-nums opacity-80">
                      {author.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
