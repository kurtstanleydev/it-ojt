"use client";

import { AlertCircle, BookOpen, Check, ChevronDown, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CharCounter } from "@/components/ui/char-counter";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/ui/toast";
import { cn } from "@/lib/utils";

interface WeeklyReflectionEditorProps {
  isoWeekStart: string;
  weekLabel: string;
  initialKeyLearnings: string;
  initialChallenges: string;
  initialNextSteps: string;
  embedded?: boolean;
  onSavedChange?: (hasContent: boolean) => void;
}

export function WeeklyReflectionEditor({
  isoWeekStart,
  weekLabel,
  initialKeyLearnings,
  initialChallenges,
  initialNextSteps,
  embedded = false,
  onSavedChange,
}: WeeklyReflectionEditorProps) {
  const router = useRouter();
  const hasInitial = Boolean(
    initialKeyLearnings.trim() ||
      initialChallenges.trim() ||
      initialNextSteps.trim(),
  );
  const [open, setOpen] = useState(hasInitial || embedded);
  const [keyLearnings, setKeyLearnings] = useState(initialKeyLearnings);
  const [challenges, setChallenges] = useState(initialChallenges);
  const [nextSteps, setNextSteps] = useState(initialNextSteps);
  const [saved, setSaved] = useState({
    keyLearnings: initialKeyLearnings,
    challenges: initialChallenges,
    nextSteps: initialNextSteps,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    keyLearnings.trim() !== saved.keyLearnings.trim() ||
    challenges.trim() !== saved.challenges.trim() ||
    nextSteps.trim() !== saved.nextSteps.trim();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const nextPayload = {
        keyLearnings: keyLearnings.trim(),
        challenges: challenges.trim(),
        nextSteps: nextSteps.trim(),
      };
      const res = await fetch("/api/weekly-reflections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isoWeekStart,
          ...nextPayload,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(payload.error ?? "Unable to save weekly reflection.");
        setIsSaving(false);
        return;
      }
      setSaved(nextPayload);
      onSavedChange?.(
        Boolean(
          nextPayload.keyLearnings ||
            nextPayload.challenges ||
            nextPayload.nextSteps,
        ),
      );
      setStatusMessage("Saved to printable report");
      toast.success("Weekly reflection saved", { id: "weekly-reflection" });
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving reflection.");
      setIsSaving(false);
    }
  }

  const formContent = (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "space-y-4",
        !embedded && "border-t border-border/80 p-4 sm:p-5",
      )}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="reflection-learnings">
            Key learnings &amp; accomplishments
          </Label>
          <CharCounter current={keyLearnings.length} max={3000} />
        </div>
        <textarea
          id="reflection-learnings"
          rows={4}
          maxLength={3000}
          value={keyLearnings}
          onChange={(e) => {
            setKeyLearnings(e.target.value);
            setStatusMessage("");
          }}
          placeholder="Skills gained, systems built, or major tasks completed this week…"
          className="flex min-h-[88px] w-full resize-y rounded-lg border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-[13px]"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="reflection-challenges">Challenges encountered</Label>
          <CharCounter current={challenges.length} max={2000} />
        </div>
        <textarea
          id="reflection-challenges"
          rows={3}
          maxLength={2000}
          value={challenges}
          onChange={(e) => {
            setChallenges(e.target.value);
            setStatusMessage("");
          }}
          placeholder="Blockers and how you resolved them…"
          className="flex min-h-[72px] w-full resize-y rounded-lg border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-[13px]"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="reflection-next">Plan for next week</Label>
          <CharCounter current={nextSteps.length} max={2000} />
        </div>
        <textarea
          id="reflection-next"
          rows={3}
          maxLength={2000}
          value={nextSteps}
          onChange={(e) => {
            setNextSteps(e.target.value);
            setStatusMessage("");
          }}
          placeholder="Upcoming deliverables or goals…"
          className="flex min-h-[72px] w-full resize-y rounded-lg border border-input bg-field px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:text-[13px]"
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <div aria-live="polite" className="min-h-5 text-xs">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              {errorMessage}
            </span>
          ) : statusMessage ? (
            <span className="inline-flex items-center gap-1 font-medium text-status-success">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {statusMessage}
            </span>
          ) : (
            <span className="text-muted-foreground">
              Appears in Section 2 of the printed PDF.
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          variant={isDirty ? "default" : "outline"}
          disabled={isSaving || !isDirty}
          className="h-9 w-full shrink-0 sm:h-8 sm:w-auto"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {isDirty ? "Save reflection" : "Saved"}
        </Button>
      </div>
    </form>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <section className="no-print overflow-hidden rounded-xl border border-border bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-subtle/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen
            className="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="truncate text-sm font-semibold text-foreground">
            Weekly Reflection
          </span>
          <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
            {weekLabel}
          </span>
          {hasInitial ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-primary">
              Included in PDF
            </span>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? formContent : null}
    </section>
  );
}
