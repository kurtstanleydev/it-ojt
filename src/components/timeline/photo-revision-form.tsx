"use client";

import { AlertCircle, Flag, Loader2 } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CharCounter } from "@/components/ui/char-counter";
import {
  REVISION_TARGETS,
  splitRejectionNoteSegments,
  toggleQuickRejectionReason,
} from "@/lib/photos/review-reasons";
import { cn } from "@/lib/utils";

const MAX_REVISION_NOTE_CHARS = 500;

interface PhotoRevisionFormProps {
  authorName: string;
  revisionNote: string;
  isSubmitting: boolean;
  errorMessage: string;
  onRevisionNoteChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function PhotoRevisionForm({
  authorName,
  revisionNote,
  isSubmitting,
  errorMessage,
  onRevisionNoteChange,
  onCancel,
  onSubmit,
}: PhotoRevisionFormProps) {
  const activeSegments = new Set(
    splitRejectionNoteSegments(revisionNote).map((seg) => seg.toLowerCase()),
  );
  const canSubmit = revisionNote.trim().length > 0 && !isSubmitting;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <p className="text-xs font-semibold text-foreground">
            Request revision from {authorName}
          </p>
        </div>
        <CharCounter current={revisionNote.length} max={MAX_REVISION_NOTE_CHARS} />
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Choose what needs to be revised
        </p>
        <div className="flex flex-wrap gap-1.5">
          {REVISION_TARGETS.map((reason) => {
            const active = activeSegments.has(reason.toLowerCase());
            return (
              <button
                key={reason}
                type="button"
                aria-pressed={active}
                disabled={isSubmitting}
                onClick={() =>
                  onRevisionNoteChange(
                    toggleQuickRejectionReason(revisionNote, reason).slice(
                      0,
                      MAX_REVISION_NOTE_CHARS,
                    ),
                  )
                }
                className={cn(
                  "inline-flex h-8 items-center rounded-full border px-2.5 text-xs font-medium transition-[transform,colors] duration-120 active:scale-[0.96] sm:h-7 sm:text-[11.5px]",
                  active
                    ? "border-amber-500/45 bg-amber-500/14 text-amber-800 dark:text-amber-200"
                    : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                {reason}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <textarea
          rows={2}
          maxLength={MAX_REVISION_NOTE_CHARS}
          disabled={isSubmitting}
          value={revisionNote}
          onChange={(e) => onRevisionNoteChange(e.target.value)}
          placeholder="Add specific details on what should be fixed..."
          aria-label="Revision details"
          className="flex min-h-[64px] w-full resize-none rounded-md border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-[border-color,background-color] duration-120 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-[13px]"
        />
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-0.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="destructive"
          disabled={!canSubmit}
        >
          {isSubmitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Send revision request
        </Button>
      </div>
    </form>
  );
}
