"use client";

import { Check, Search, X } from "lucide-react";
import {
  useEffect,
  useRef,
  type FormEvent,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";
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

interface TimelineSearchInputProps {
  value: string;
  committedQuery: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  showShortcutHint?: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
}

export function TimelineSearchInput({
  value,
  committedQuery,
  inputRef,
  showShortcutHint = false,
  onChange,
  onSubmit,
  onClear,
}: TimelineSearchInputProps) {
  return (
    <form onSubmit={onSubmit} className="relative flex min-w-0 flex-1 items-center">
      <Search
        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={100}
        enterKeyHint="search"
        aria-label="Search logs and photos"
        placeholder="Search logs & photos…"
        className="h-9 w-full rounded-lg border border-border bg-field pr-14 pl-8 text-base text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:h-8 sm:text-xs [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <div className="absolute right-1.5 flex items-center gap-1">
          {value.trim() && value.trim() !== committedQuery ? (
            <button
              type="submit"
              className="inline-flex h-6 items-center rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-opacity duration-120 hover:opacity-90"
            >
              Go
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : showShortcutHint ? (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-2 hidden h-5 items-center rounded border border-border bg-subtle px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex"
        >
          /
        </kbd>
      ) : null}
    </form>
  );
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
      className="popover-enter absolute right-0 z-30 mt-1.5 w-64 origin-top-right rounded-xl border border-border bg-surface p-3 shadow-[var(--shadow-popover)]"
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
  const panelRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLButtonElement | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    startY: number;
    startTime: number;
    active: boolean;
    lastDy: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) return;
    const panel = panelRef.current;
    if (!panel || panel.scrollTop > 0) return;
    const touch = event.touches[0];
    if (!touch) return;
    dragRef.current = {
      startY: touch.clientY,
      startTime: Date.now(),
      active: false,
      lastDy: 0,
    };
  }

  function handleTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const panel = panelRef.current;
    if (!drag || !panel || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;

    const rawDy = touch.clientY - drag.startY;
    if (!drag.active) {
      if (rawDy < 8) return;
      if (panel.scrollTop > 0) {
        dragRef.current = null;
        return;
      }
      drag.active = true;
      panel.style.transition = "none";
      if (backdropRef.current) backdropRef.current.style.transition = "none";
    }

    const offset = rawDy < 0 ? rawDy * 0.22 : rawDy;
    drag.lastDy = offset;
    panel.style.transform = `translateY(${offset}px)`;
    if (backdropRef.current && offset >= 0) {
      const progress = Math.min(1, offset / Math.max(240, panel.offsetHeight));
      backdropRef.current.style.opacity = String(Math.max(0.15, 1 - progress * 0.85));
    }
  }

  function handleTouchEnd() {
    const drag = dragRef.current;
    dragRef.current = null;
    const panel = panelRef.current;
    if (!drag || !drag.active || !panel) return;

    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const velocity = drag.lastDy / elapsed;
    const shouldDismiss = drag.lastDy >= 92 || (drag.lastDy >= 36 && velocity > 0.35);

    if (shouldDismiss) {
      panel.style.transition = "transform 180ms var(--ease-drawer), opacity 160ms ease";
      panel.style.transform = "translateY(100%)";
      if (backdropRef.current) {
        backdropRef.current.style.transition = "opacity 160ms ease";
        backdropRef.current.style.opacity = "0";
      }
      dismissTimerRef.current = window.setTimeout(onClose, 165);
      return;
    }

    panel.style.transition = "transform 240ms var(--ease-drawer)";
    panel.style.transform = "translateY(0)";
    if (backdropRef.current) {
      backdropRef.current.style.transition = "opacity 200ms var(--ease-out)";
      backdropRef.current.style.opacity = "1";
    }
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        ref={backdropRef}
        type="button"
        aria-label="Close filters"
        onClick={onClose}
        className="mobile-sheet-backdrop fixed inset-0 bg-black/55 dark:bg-black/72"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Filter timeline"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="mobile-sheet-panel fixed inset-x-0 bottom-0 z-10 max-h-[82dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-surface px-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-popover)] dark:border-white/[0.1]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-foreground/20"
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
                className="inline-flex h-9 items-center rounded-md px-2.5 text-xs font-medium text-muted-foreground active:scale-[0.97] active:bg-subtle active:text-foreground"
              >
                Clear all
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground active:scale-95 active:bg-subtle active:text-foreground"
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
                className="select-field h-11 w-full rounded-lg border border-border px-3 text-base font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 dark:border-white/[0.1]"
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
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96]",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-canvas text-foreground active:bg-subtle dark:border-white/[0.1]",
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
