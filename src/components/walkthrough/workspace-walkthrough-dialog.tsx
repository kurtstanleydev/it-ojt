"use client";

import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from "react";
import {
  PhotosStage,
  ShiftsStage,
  WelcomeStage,
} from "@/components/walkthrough/walkthrough-stages-core";
import {
  FeedStage,
  ReportsStage,
} from "@/components/walkthrough/walkthrough-stages-social";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import {
  canAdvanceWalkthroughStep,
  getStepCooldownMs,
  getWalkthroughSteps,
  INTERACT_SETTLE_MS,
  type WalkthroughStepId,
} from "@/lib/walkthrough/walkthrough-steps";
import type { ProfileRole } from "@/types/database.types";

export interface WorkspaceWalkthroughProps {
  open: boolean;
  userId: string;
  workspaceName: string;
  fullName: string;
  avatarUrl?: string | null;
  role: ProfileRole;
  progress: OjtProgressSummary;
  onDismiss: (reason: "completed" | "skipped") => void;
}

export function WorkspaceWalkthroughDialog({
  open,
  userId,
  workspaceName,
  fullName,
  avatarUrl,
  role,
  progress,
  onDismiss,
}: WorkspaceWalkthroughProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const steps = useMemo(() => getWalkthroughSteps(role), [role]);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [visitedIds, setVisitedIds] = useState<Set<WalkthroughStepId>>(
    () => new Set(),
  );
  const [interactedIds, setInteractedIds] = useState<Set<WalkthroughStepId>>(
    () => new Set(),
  );
  const [lockState, setLockState] = useState<{
    locked: boolean;
    durationMs: number;
    nonce: number;
  }>({ locked: true, durationMs: steps[0]?.cooldownMs ?? 1400, nonce: 0 });

  const lockTimerRef = useRef<number | null>(null);
  const unlockedAtRef = useRef<number>(Number.POSITIVE_INFINITY);
  const lastAdvanceAtRef = useRef<number>(0);
  const dismissReasonRef = useRef<"completed" | "skipped" | null>(null);

  const activeStep = steps[stepIndex] ?? steps[0]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const hasInteractedCurrent = interactedIds.has(activeStep.id);

  const startStepLock = useCallback((durationMs: number) => {
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    const now = Date.now();
    unlockedAtRef.current = now + durationMs;
    setLockState((prev) => ({
      locked: true,
      durationMs,
      nonce: prev.nonce + 1,
    }));
    lockTimerRef.current = window.setTimeout(() => {
      lockTimerRef.current = null;
      setLockState((prev) => ({ ...prev, locked: false }));
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  // Open/close native top-layer <dialog> and reset walkthrough session cleanly.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dismissReasonRef.current = null;
      unlockedAtRef.current = Number.POSITIVE_INFINITY;
      if (!dialog.open) dialog.showModal();
      const initialCooldown = steps[0]?.cooldownMs ?? 1400;
      const frame = window.requestAnimationFrame(() => {
        setStepIndex(0);
        setDirection(1);
        setVisitedIds(new Set());
        setInteractedIds(new Set());
        lastAdvanceAtRef.current = 0;
        startStepLock(initialCooldown);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (dialog.open) dialog.close();
  }, [open, steps, startStepLock]);

  const finishWithReason = useCallback(
    (reason: "completed" | "skipped") => {
      if (dismissReasonRef.current !== null) return;
      dismissReasonRef.current = reason;
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
      if (dialogRef.current?.open) {
        dialogRef.current.close();
      }
      onDismiss(reason);
    },
    [onDismiss],
  );

  const handleNext = useCallback(() => {
    const now = Date.now();
    if (
      !canAdvanceWalkthroughStep({
        nowMs: now,
        unlockedAtMs: unlockedAtRef.current,
        lastAdvanceAtMs: lastAdvanceAtRef.current,
      })
    ) {
      return;
    }
    lastAdvanceAtRef.current = now;

    if (isLast) {
      finishWithReason("completed");
      return;
    }

    const nextIdx = Math.min(steps.length - 1, stepIndex + 1);
    const nextStep = steps[nextIdx]!;
    const visitedNext = visitedIds.has(nextStep.id);

    setVisitedIds((prev) => {
      const next = new Set(prev);
      next.add(activeStep.id);
      return next;
    });
    setDirection(1);
    setStepIndex(nextIdx);
    startStepLock(getStepCooldownMs(nextStep, visitedNext));
  }, [
    isLast,
    finishWithReason,
    steps,
    stepIndex,
    visitedIds,
    activeStep.id,
    startStepLock,
  ]);

  const handleBack = useCallback(() => {
    if (isFirst) return;
    const prevIdx = Math.max(0, stepIndex - 1);
    const prevStep = steps[prevIdx]!;
    setVisitedIds((prev) => {
      const next = new Set(prev);
      next.add(activeStep.id);
      return next;
    });
    setDirection(-1);
    setStepIndex(prevIdx);
    startStepLock(getStepCooldownMs(prevStep, true));
  }, [isFirst, stepIndex, steps, activeStep.id, startStepLock]);

  const handleStepInteract = useCallback(() => {
    setInteractedIds((prev) => {
      if (prev.has(activeStep.id)) return prev;
      const next = new Set(prev);
      next.add(activeStep.id);
      return next;
    });

    // Reward genuine interaction by smoothly accelerating any remaining lock
    // down to a short settle debounce (still preventing accidental double-taps).
    const now = Date.now();
    const remaining = unlockedAtRef.current - now;
    if (remaining > INTERACT_SETTLE_MS) {
      unlockedAtRef.current = now + INTERACT_SETTLE_MS;
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        lockTimerRef.current = null;
        setLockState((prev) => ({ ...prev, locked: false }));
      }, INTERACT_SETTLE_MS);
    }
  }, [activeStep.id]);

  // Keyboard shortcuts (ArrowRight respects anti-spam lock; Escape handled natively).
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleBack();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleNext, handleBack]);

  function handleDialogClose(event: SyntheticEvent<HTMLDialogElement>) {
    event.stopPropagation();
    if (!open) return;
    if (dismissReasonRef.current === null) {
      finishWithReason("skipped");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleDialogClose}
      aria-labelledby="walkthrough-step-title"
      className="sheet-dialog no-print fixed inset-x-0 bottom-0 top-auto z-50 m-0 hidden max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[26px] border-t border-border bg-surface p-0 text-foreground shadow-[var(--shadow-popover)] open:flex dark:border-white/[0.1] sm:inset-auto sm:m-auto sm:max-h-[88dvh] sm:w-[min(94vw,520px)] sm:rounded-2xl sm:border"
    >
      {/* Progress Rail & Always-Available Skip */}
      <header className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3.5 pb-2 sm:px-5 sm:pt-4">
        <div className="flex min-w-0 flex-1 items-center gap-1.5" aria-hidden="true">
          {steps.map((step, idx) => (
            <span
              key={step.id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-subtle"
            >
              <span
                className={cn(
                  "block h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-[var(--ease-out)]",
                  idx <= stepIndex ? "scale-x-100" : "scale-x-0",
                )}
              />
            </span>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
            {stepIndex + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={() => finishWithReason("skipped")}
            className="inline-flex h-8 items-center rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Skip
          </button>
        </div>
      </header>

      {/* Animated Step Body & Interactive Sandbox */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 sm:px-5 sm:py-3">
        <div
          key={`${activeStep.id}-${direction}`}
          className={cn(
            "space-y-4",
            direction === 1 ? "tour-stage-next" : "tour-stage-prev",
          )}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em] text-primary">
                {activeStep.eyebrow}
              </span>
              {activeStep.interactive && hasInteractedCurrent ? (
                <span className="tour-pop inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-status-success">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Tried it
                </span>
              ) : null}
            </div>

            <h2
              id="walkthrough-step-title"
              className="text-[19px] font-semibold leading-snug tracking-[-0.02em] text-foreground"
            >
              {activeStep.title}
            </h2>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {activeStep.summary}
            </p>
          </div>

          {activeStep.id === "welcome" ? (
            <WelcomeStage
              fullName={fullName}
              workspaceName={workspaceName}
              role={role}
              requiredHours={progress.requiredHours}
            />
          ) : activeStep.id === "shifts" ? (
            <ShiftsStage
              progress={progress}
              onInteract={handleStepInteract}
            />
          ) : activeStep.id === "photos" ? (
            <PhotosStage role={role} onInteract={handleStepInteract} />
          ) : activeStep.id === "feed" ? (
            <FeedStage
              userId={userId}
              fullName={fullName}
              avatarUrl={avatarUrl}
              onInteract={handleStepInteract}
            />
          ) : (
            <ReportsStage onInteract={handleStepInteract} />
          )}
        </div>
      </div>

      {/* Tactile Footer with Anti-Spam Paced Next CTA */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border/80 bg-surface px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5">
        {!isFirst ? (
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-canvas px-3.5 text-xs font-medium text-foreground transition-colors duration-120 hover:bg-subtle active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:rounded-lg"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            Replay anytime in Settings
          </span>
        )}

        <button
          type="button"
          disabled={lockState.locked}
          aria-disabled={lockState.locked}
          onClick={handleNext}
          className={cn(
            "relative inline-flex h-10 min-w-[126px] items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[transform,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:h-9 sm:rounded-lg",
            lockState.locked
              ? "cursor-wait opacity-75"
              : "active:scale-[0.97] hover:opacity-92",
          )}
        >
          {lockState.locked ? (
            <span
              key={lockState.nonce}
              aria-hidden="true"
              style={
                {
                  "--tour-lock-ms": `${lockState.durationMs}ms`,
                } as CSSProperties
              }
              className="tour-lock-fill pointer-events-none absolute inset-0 bg-white/22"
            />
          ) : null}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <span>{isLast ? "Get started" : "Next"}</span>
            {isLast ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>
        </button>
      </footer>
    </dialog>
  );
}
