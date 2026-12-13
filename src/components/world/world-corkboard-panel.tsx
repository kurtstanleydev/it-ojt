"use client";

import { ArrowUpRight, Pin, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type {
  WorldPolaroidItem,
  WorldStickyNote,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldCorkboardPanelProps {
  polaroids: readonly WorldPolaroidItem[];
  notes: readonly WorldStickyNote[];
  currentUserId: string;
  onAddNote: (body: string, color: WorldStickyNote["color"]) => void;
  onDeleteNote: (id: string) => void;
  onClose: () => void;
}

const NOTE_STYLES: Record<WorldStickyNote["color"], string> = {
  amber: "border-amber-300/60 bg-amber-100/80 text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/50 dark:text-amber-100",
  sky: "border-sky-300/60 bg-sky-100/80 text-sky-950 dark:border-sky-500/35 dark:bg-sky-950/50 dark:text-sky-100",
  emerald: "border-emerald-300/60 bg-emerald-100/80 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-950/50 dark:text-emerald-100",
  rose: "border-rose-300/60 bg-rose-100/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-950/50 dark:text-rose-100",
};

const SWATCH_STYLES: Record<WorldStickyNote["color"], string> = {
  amber: "bg-amber-400",
  sky: "bg-sky-400",
  emerald: "bg-emerald-400",
  rose: "bg-rose-400",
};

export function WorldCorkboardPanel({
  polaroids,
  notes,
  currentUserId,
  onAddNote,
  onDeleteNote,
  onClose,
}: WorldCorkboardPanelProps) {
  const [draft, setDraft] = useState("");
  const [color, setColor] = useState<WorldStickyNote["color"]>("amber");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onAddNote(cleaned.slice(0, 140), color);
    setDraft("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Pin className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">
              Team Corkboard
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/feed"
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              Open Feed
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close corkboard"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto p-4">
          {/* Sticky Note Composer */}
          <form onSubmit={handleSubmit} className="space-y-2.5 rounded-xl border border-border bg-canvas p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pin a live room note
              </span>
              <div className="flex items-center gap-1.5">
                {(["amber", "sky", "emerald", "rose"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Use ${c} sticky note`}
                    onClick={() => setColor(c)}
                    className={cn(
                      "h-4 w-4 rounded-full transition-transform",
                      SWATCH_STYLES[c],
                      color === c
                        ? "scale-110 ring-2 ring-foreground ring-offset-1 ring-offset-canvas"
                        : "opacity-65 hover:opacity-100",
                    )}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={140}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="e.g. Free donuts sa pantry, or don't touch switch #4…"
                className="h-9 min-w-0 flex-1 rounded-md border border-input bg-field px-3 text-xs text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!draft.trim()}
                className="h-9 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Pin
              </Button>
            </div>
          </form>

          {/* Pinned Sticky Notes Grid */}
          {notes.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className={cn(
                    "flex flex-col justify-between gap-2 rounded-lg border p-3",
                    NOTE_STYLES[note.color],
                  )}
                >
                  <p className="text-xs leading-relaxed font-medium break-words">
                    {note.body}
                  </p>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] opacity-75">
                    <span>— {note.authorName}</span>
                    {note.authorId === currentUserId ? (
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label="Remove note"
                        className="rounded p-0.5 hover:bg-black/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
              No sticky notes pinned yet — drop one above.
            </p>
          )}

          {/* Recent Team Feed Polaroids (480px thumbnails only) */}
          {polaroids.length > 0 ? (
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Latest Feed Snapshots
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {polaroids.map((item) => (
                  <Link
                    key={item.id}
                    href="/feed"
                    className="group overflow-hidden rounded-lg border border-border bg-canvas p-1.5 transition-colors hover:border-primary/45"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-md bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbUrl}
                        alt={item.caption || `Feed photo by ${item.authorName}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="mt-1.5 truncate text-[11px] font-medium text-foreground">
                      {item.authorName}
                    </p>
                    {item.caption ? (
                      <p className="truncate text-[10px] text-muted-foreground">
                        {item.caption}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
