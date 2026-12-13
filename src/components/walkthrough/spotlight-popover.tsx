"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import type { CSSProperties, RefObject } from "react";
import type {
  ComputedPopoverPosition,
  SpotlightStepConfig,
} from "@/lib/walkthrough/tour-steps";
import { cn } from "@/lib/utils";

interface SpotlightPopoverProps {
  popoverRef: RefObject<HTMLDivElement | null>;
  step: SpotlightStepConfig;
  stepIndex: number;
  totalSteps: number;
  position: ComputedPopoverPosition;
  maxWidth: number;
  isLocating: boolean;
  isUnlocked: boolean;
  cooldownMs: number;
  lockKey: string;
  nextLabel: string;
  isLastStep: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}

function getArrowStyle(position: ComputedPopoverPosition): {
  className: string;
  style: CSSProperties;
} | null {
  if (position.placement === "center") return null;

  const common =
    "pointer-events-none absolute h-2.5 w-2.5 rotate-45 bg-surface border-border dark:border-white/[0.12]";

  switch (position.placement) {
    case "bottom":
      return {
        className: cn(common, "-top-[6px] border-t border-l"),
        style: { left: `${position.arrowOffset - 5}px` },
      };
    case "top":
      return {
        className: cn(common, "-bottom-[6px] border-r border-b"),
        style: { left: `${position.arrowOffset - 5}px` },
      };
    case "right":
      return {
        className: cn(common, "-left-[6px] border-b border-l"),
        style: { top: `${position.arrowOffset - 5}px` },
      };
    case "left":
      return {
        className: cn(common, "-right-[6px] border-t border-r"),
        style: { top: `${position.arrowOffset - 5}px` },
      };
  }
}

export function SpotlightPopover({
  popoverRef,
  step,
  stepIndex,
  totalSteps,
  position,
  maxWidth,
  isLocating,
  isUnlocked,
  cooldownMs,
  lockKey,
  nextLabel,
  isLastStep,
  onBack,
  onNext,
  onSkip,
}: SpotlightPopoverProps) {
  const arrow = getArrowStyle(position);
  const canClickNext = !isLocating && isUnlocked;

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-tour-title"
      aria-describedby="workspace-tour-desc"
      className="tour-popover-card pointer-events-auto fixed top-0 left-0 z-[72] rounded-2xl border border-border bg-surface text-foreground shadow-[0_22px_52px_-12px_rgb(0_0_0/0.42)] dark:border-white/[0.12]"
      style={{
        transform: `translate3d(${Math.round(position.left)}px, ${Math.round(position.top)}px, 0)`,
        width: `${maxWidth}px`,
      }}
    >
      {arrow ? (
        <span
          aria-hidden="true"
          className={arrow.className}
          style={arrow.style}
        />
      ) : null}

      <div className="relative space-y-3 p-4">
        {/* Header: Module Pill + Step Counter + Always-Available Skip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-5 items-center rounded-md bg-accent-soft px-2 text-[11px] font-semibold tracking-[0.01em] text-primary">
              {step.moduleLabel}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {stepIndex + 1} / {totalSteps}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Skip
          </button>
        </div>

        {/* Step Copy */}
        <div className="space-y-1">
          <h2
            id="workspace-tour-title"
            className="text-[15px] font-semibold leading-snug tracking-[-0.02em] text-foreground"
          >
            {step.title}
          </h2>
          <p
            id="workspace-tour-desc"
            className="text-[13px] leading-relaxed text-muted-foreground"
          >
            {isLocating ? `Opening ${step.moduleLabel}…` : step.description}
          </p>
        </div>

        {/* Compact Progress Indicator */}
        <div
          aria-hidden="true"
          className="flex items-center gap-1 pt-0.5"
        >
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <span
              key={idx}
              className={cn(
                "h-1 rounded-full transition-[width,background-color] duration-200",
                idx === stepIndex
                  ? "w-5 bg-primary"
                  : idx < stepIndex
                    ? "w-2 bg-primary/45"
                    : "w-2 bg-border",
              )}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div>
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-colors duration-120 hover:bg-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>
            ) : null}
          </div>

          <button
            type="button"
            disabled={!canClickNext}
            onClick={onNext}
            className={cn(
              "relative inline-flex h-9 items-center justify-center gap-1.5 overflow-hidden rounded-lg px-3.5 text-xs font-semibold text-primary-foreground transition-[opacity,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:h-8",
              canClickNext
                ? "bg-primary active:scale-[0.98]"
                : "cursor-not-allowed bg-primary/45",
            )}
          >
            {!isLocating && !isUnlocked ? (
              <span
                key={lockKey}
                aria-hidden="true"
                className="tour-lock-fill pointer-events-none absolute inset-0 bg-primary"
                style={
                  {
                    "--tour-lock-ms": `${cooldownMs}ms`,
                  } as CSSProperties
                }
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {isLocating ? (
                <>
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Loading…</span>
                </>
              ) : (
                <>
                  <span>{nextLabel}</span>
                  {isLastStep ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </>
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
