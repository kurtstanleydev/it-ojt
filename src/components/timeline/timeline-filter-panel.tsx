"use client";

import { Check, X } from "lucide-react";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface TimelineFilterControlsProps {
  hasMemberFilter: boolean;
  memberId: string | null;
  members: WorkspaceMemberSummary[];
  tag: string | null;
  availableTags: string[];
  activeFilterCount: number;
  onSelectMember: (memberId: string | null) => void;
  onSelectTag: (tag: string | null) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function TimelineFilterPopover({
  hasMemberFilter,
  memberId,
  members,
  tag,
  availableTags,
  activeFilterCount,
  onSelectMember,
  onSelectTag,
  onClearAll,
}: Omit<TimelineFilterControlsProps, "onClose">) {
  return (
    <div
      role="dialog"
      aria-label="Filter timeline"
      className="absolute right-0 z-30 mt-1.5 w-64 rounded-lg border border-border bg-surface p-3 shadow-[var(--shadow-popover)]"
    >
      <div className="space-y-3">
        {hasMemberFilter ? (
          <div className="space-y-1.5">
            <label
              htmlFor="timeline-member-filter-desktop"
              className="block text-[11px] font-medium text-muted-foreground"
            >
              Teammate
            </label>
            <select
              id="timeline-member-filter-desktop"
              aria-label="Filter by teammate"
              value={memberId ?? ""}
              onChange={(e) => onSelectMember(e.target.value || null)}
              className="select-field h-9 w-full rounded-md border border-border px-2.5 text-xs font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15"
            >
              <option value="">All teammates ({members.length})</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {availableTags.length > 0 || tag ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-muted-foreground">
                Task tag
              </span>
              {tag ? (
                <button
                  type="button"
                  onClick={() => onSelectTag(null)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <div className="max-h-48 space-y-0.5 overflow-y-auto">
              {availableTags.map((item) => {
                const selected = item === tag;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onSelectTag(selected ? null : item)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors duration-120",
                      selected
                        ? "bg-subtle font-medium text-foreground"
                        : "text-muted-foreground hover:bg-subtle/70 hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{item}</span>
                    {selected ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {activeFilterCount > 0 ? (
          <div className="border-t border-border pt-2">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full rounded-md py-1 text-center text-xs font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground"
            >
              Clear all filters
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function TimelineFilterSheet({
  hasMemberFilter,
  memberId,
  members,
  tag,
  availableTags,
  activeFilterCount,
  onSelectMember,
  onSelectTag,
  onClearAll,
  onClose,
}: TimelineFilterControlsProps) {
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        type="button"
        aria-label="Close filters"
        onClick={onClose}
        className="mobile-sheet-backdrop fixed inset-0 bg-zinc-950/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filter timeline"
        className="mobile-sheet-panel fixed inset-x-0 bottom-0 z-10 max-h-[82dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-surface px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-popover)]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-border"
        />

        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
            Filter timeline
          </h2>
          <div className="flex items-center gap-1">
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex h-9 items-center rounded-md px-2.5 text-xs font-medium text-muted-foreground active:bg-subtle active:text-foreground"
              >
                Clear all
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground active:bg-subtle active:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-5 border-t border-border pt-4">
          {hasMemberFilter ? (
            <div className="space-y-2">
              <label
                htmlFor="timeline-member-filter-mobile"
                className="block text-xs font-medium text-muted-foreground"
              >
                Teammate
              </label>
              <select
                id="timeline-member-filter-mobile"
                aria-label="Filter by teammate"
                value={memberId ?? ""}
                onChange={(e) => onSelectMember(e.target.value || null)}
                className="select-field h-11 w-full rounded-md border border-border px-3 text-base font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15"
              >
                <option value="">All teammates ({members.length})</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {availableTags.length > 0 || tag ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Task tag
                </span>
                {tag ? (
                  <button
                    type="button"
                    onClick={() => onSelectTag(null)}
                    className="text-xs font-medium text-primary active:opacity-75"
                  >
                    Clear tag
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((item) => {
                  const selected = item === tag;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectTag(selected ? null : item)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors duration-120 active:opacity-80",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-canvas text-foreground active:bg-subtle",
                      )}
                    >
                      <span>{item}</span>
                      {selected ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
