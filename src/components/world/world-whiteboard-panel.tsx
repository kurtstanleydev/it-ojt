"use client";

import {
  BookOpen,
  Check,
  ClipboardList,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { formatDayHeading } from "@/lib/timeline/grouping";
import type {
  WorldMemberSnapshot,
  WorldWeeklyReflectionDraft,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldWhiteboardPanelProps {
  members: readonly WorldMemberSnapshot[];
  currentUserId: string;
  todayManila: string;
  reflection: WorldWeeklyReflectionDraft;
  onReflectionSaved: (next: WorldWeeklyReflectionDraft) => void;
  onWalkToDesk: (memberId: string) => void;
  onClose: () => void;
}

export function WorldWhiteboardPanel({
  members,
  currentUserId,
  todayManila,
  reflection,
  onReflectionSaved,
  onWalkToDesk,
  onClose,
}: WorldWhiteboardPanelProps) {
  const [tab, setTab] = useState<"standup" | "reflection">("standup");
  const [keyLearnings, setKeyLearnings] = useState(reflection.keyLearnings);
  const [challenges, setChallenges] = useState(reflection.challenges);
  const [nextSteps, setNextSteps] = useState(reflection.nextSteps);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sortedStandup = [...members].sort((a, b) => {
    const score = (m: WorldMemberSnapshot) =>
      (m.todaySummary ? 4 : 0) +
      (m.shiftStatus === "clocked_in" ? 2 : m.shiftStatus === "completed" ? 1 : 0);
    return score(b) - score(a) || a.fullName.localeCompare(b.fullName);
  });

  async function handleSaveReflection(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/weekly-reflections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isoWeekStart: reflection.isoWeekStart,
          keyLearnings: keyLearnings.trim(),
          challenges: challenges.trim(),
          nextSteps: nextSteps.trim(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMsg(data?.error ?? "Unable to save weekly reflection.");
        return;
      }
      onReflectionSaved({
        ...reflection,
        keyLearnings: keyLearnings.trim(),
        challenges: challenges.trim(),
        nextSteps: nextSteps.trim(),
      });
      setSavedOk(true);
    } catch {
      setErrorMsg("Network error — unable to save reflection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div role="tablist" className="flex items-center gap-1">
            {(
              [
                { id: "standup", label: "Daily Standup", icon: ClipboardList },
                { id: "reflection", label: "Weekly Reflection", icon: BookOpen },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-mono text-[11px] font-medium transition-colors",
                  tab === id
                    ? "bg-subtle font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close whiteboard"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          {tab === "standup" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground">
                <span>{formatDayHeading(todayManila)}</span>
                <span className="tabular-nums">
                  {members.filter((m) => m.todaySummary.length > 0).length}/{members.length} logged
                </span>
              </div>

              {sortedStandup.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-border bg-canvas p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <SettingsAvatar
                        name={m.fullName}
                        seed={m.id}
                        avatarUrl={m.avatarUrl}
                        size="xs"
                      />
                      <span className="truncate text-xs font-semibold text-foreground">
                        {m.fullName}
                        {m.id === currentUserId ? " (You)" : ""}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums",
                          m.shiftStatus === "clocked_in"
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : m.shiftStatus === "completed"
                              ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                              : "bg-subtle text-muted-foreground",
                        )}
                      >
                        {m.shiftStatus === "clocked_in"
                          ? `In ${m.todayTimeIn?.slice(0, 5) ?? ""}`
                          : m.shiftStatus === "completed"
                            ? `${m.todayRenderedHours.toFixed(1)}h`
                            : "Offline"}
                      </span>
                    </div>
                    <button
                      type="button"
                      title="Walk to desk"
                      onClick={() => {
                        onWalkToDesk(m.id);
                        onClose();
                      }}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-subtle hover:text-foreground"
                    >
                      <MapPin className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {m.todaySummary || "No daily log entry yet."}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={(e) => void handleSaveReflection(e)} className="space-y-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>
                  Week: {reflection.isoWeekStart} → {reflection.isoWeekEnd}
                </span>
                {savedOk ? (
                  <span className="inline-flex items-center gap-1 text-status-success">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Saved
                  </span>
                ) : null}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="world-refl-learn"
                  className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Key Learnings
                </label>
                <textarea
                  id="world-refl-learn"
                  rows={3}
                  maxLength={3000}
                  value={keyLearnings}
                  onChange={(e) => setKeyLearnings(e.target.value)}
                  className="w-full resize-none rounded-md border border-input bg-field px-2.5 py-2 text-xs text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="world-refl-chal"
                  className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Challenges
                </label>
                <textarea
                  id="world-refl-chal"
                  rows={2}
                  maxLength={2000}
                  value={challenges}
                  onChange={(e) => setChallenges(e.target.value)}
                  className="w-full resize-none rounded-md border border-input bg-field px-2.5 py-2 text-xs text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="world-refl-next"
                  className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Next Steps
                </label>
                <textarea
                  id="world-refl-next"
                  rows={2}
                  maxLength={2000}
                  value={nextSteps}
                  onChange={(e) => setNextSteps(e.target.value)}
                  className="w-full resize-none rounded-md border border-input bg-field px-2.5 py-2 text-xs text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
              </div>

              {errorMsg ? <p className="text-xs text-destructive">{errorMsg}</p> : null}

              <Button type="submit" size="sm" disabled={saving} className="h-9 w-full">
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Save Weekly Reflection
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
