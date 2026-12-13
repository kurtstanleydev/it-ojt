"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { SpotlightPopover } from "@/components/walkthrough/spotlight-popover";
import {
  findVisibleTourTarget,
  getSafeViewportInsets,
  getViewportBounds,
  isRectInSafeViewport,
  measureElementRect,
  scrollTargetIntoSafeView,
} from "@/components/walkthrough/tour-dom-utils";
import {
  canAdvanceTourStep,
  computePopoverPosition,
  expandSpotlightRect,
  getEffectiveStepCooldownMs,
  getNextStepButtonLabel,
  getSpotlightSteps,
  type SpotlightRect,
  type ViewportBounds,
} from "@/lib/walkthrough/tour-steps";
import type { ProfileRole } from "@/types/database.types";

interface WorkspaceSpotlightTourProps {
  role: ProfileRole;
  onComplete: () => void;
  onSkip: () => void;
}

const DEFAULT_POPOVER_HEIGHT = 204;
const TARGET_FALLBACK_TIMEOUT_MS = 3800;

export function WorkspaceSpotlightTour({
  role,
  onComplete,
  onSkip,
}: WorkspaceSpotlightTourProps) {
  const router = useRouter();
  const pathname = usePathname();
  const maskId = useId();

  const steps = useMemo(() => getSpotlightSteps(role), [role]);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [isLocating, setIsLocating] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeCooldownMs, setActiveCooldownMs] = useState(
    steps[0]?.cooldownMs ?? 1500,
  );
  const [lockToken, setLockToken] = useState(0);
  const [viewport, setViewport] = useState<ViewportBounds>(() =>
    typeof window !== "undefined"
      ? getViewportBounds()
      : { width: 1280, height: 800 },
  );
  const [popoverHeight, setPopoverHeight] = useState(DEFAULT_POPOVER_HEIGHT);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const visitedStepIdsRef = useRef<Set<string>>(new Set());
  const unlockedAtRef = useRef<number>(Number.POSITIVE_INFINITY);
  const lastAdvanceAtRef = useRef<number>(0);

  const currentStep = steps[stepIndex] ?? steps[0]!;
  const nextStep = steps[stepIndex + 1] ?? null;
  const isLastStep = stepIndex >= steps.length - 1;

  // Measure popover height dynamically so clamping never clips or overlaps
  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const updateHeight = () => {
      const nextHeight = Math.ceil(el.getBoundingClientRect().height);
      if (nextHeight > 0) {
        setPopoverHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      }
    };

    const rafId = window.requestAnimationFrame(updateHeight);
    if (typeof ResizeObserver === "undefined") {
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [stepIndex, isLocating]);

  // Ensure the browser route matches the active tour step
  useEffect(() => {
    if (pathname !== currentStep.route) {
      router.push(currentStep.route);
    }
  }, [pathname, currentStep.route, router]);

  // Locate target element on the current route, track geometry, and run anti-spam lock
  useEffect(() => {
    if (pathname !== currentStep.route) {
      return;
    }

    let cancelled = false;
    let lockedEl: HTMLElement | null = null;
    let hasScrolledForStep = false;
    let measureRafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let unlockTimerId: number | null = null;
    let fallbackTimerId: number | null = null;
    let settleTimerId: number | null = null;

    const startCooldown = () => {
      const cooldown = getEffectiveStepCooldownMs(
        currentStep,
        visitedStepIdsRef.current,
      );
      visitedStepIdsRef.current.add(currentStep.id);
      unlockedAtRef.current = Date.now() + cooldown;
      setActiveCooldownMs(cooldown);
      setLockToken((prev) => prev + 1);
      setIsUnlocked(false);
      setIsLocating(false);

      unlockTimerId = window.setTimeout(() => {
        if (!cancelled) {
          setIsUnlocked(true);
        }
      }, cooldown);
    };

    const syncRect = () => {
      if (cancelled) return;
      const nextViewport = getViewportBounds();
      setViewport((prev) =>
        prev.width === nextViewport.width && prev.height === nextViewport.height
          ? prev
          : nextViewport,
      );

      const candidate =
        lockedEl && lockedEl.isConnected
          ? lockedEl
          : findVisibleTourTarget(currentStep.targetId);

      if (!candidate) {
        lockedEl = null;
        return;
      }

      // Handle responsive breakpoint switches (mobile <-> desktop dual target)
      const visibleMatch = findVisibleTourTarget(currentStep.targetId);
      const activeEl = visibleMatch ?? candidate;
      if (activeEl !== lockedEl) {
        resizeObserver?.disconnect();
        lockedEl = activeEl;
        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(scheduleMeasure);
          resizeObserver.observe(activeEl);
        }
      }

      const rect = measureElementRect(activeEl);
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      setTargetRect(rect);
    };

    const scheduleMeasure = () => {
      if (cancelled || measureRafId !== null) return;
      measureRafId = window.requestAnimationFrame(() => {
        measureRafId = null;
        syncRect();
      });
    };

    const tryLockTarget = () => {
      if (cancelled || lockedEl) return;
      const found = findVisibleTourTarget(currentStep.targetId);
      if (!found) return;

      lockedEl = found;
      mutationObserver?.disconnect();
      mutationObserver = null;
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
        fallbackTimerId = null;
      }

      const nextViewport = getViewportBounds();
      setViewport(nextViewport);
      const safeInsets = getSafeViewportInsets(nextViewport);
      const rect = measureElementRect(found);

      if (!hasScrolledForStep && !isRectInSafeViewport(rect, nextViewport, safeInsets)) {
        hasScrolledForStep = true;
        scrollTargetIntoSafeView(found);
      }

      setTargetRect(rect);

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(scheduleMeasure);
        resizeObserver.observe(found);
      }

      // Re-measure once smooth scroll settles
      settleTimerId = window.setTimeout(() => {
        if (!cancelled) scheduleMeasure();
      }, 280);

      startCooldown();
    };

    const initialRafId = window.requestAnimationFrame(() => {
      tryLockTarget();
      if (!lockedEl && !cancelled) {
        mutationObserver = new MutationObserver(() => {
          tryLockTarget();
        });
        mutationObserver.observe(document.body, {
          childList: true,
          subtree: true,
        });

        fallbackTimerId = window.setTimeout(() => {
          if (!cancelled && !lockedEl) {
            mutationObserver?.disconnect();
            mutationObserver = null;
            setTargetRect(null);
            startCooldown();
          }
        }, TARGET_FALLBACK_TIMEOUT_MS);
      }
    });

    window.addEventListener("scroll", scheduleMeasure, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(initialRafId);
      if (measureRafId !== null) {
        window.cancelAnimationFrame(measureRafId);
      }
      if (unlockTimerId !== null) {
        window.clearTimeout(unlockTimerId);
      }
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
      }
      if (settleTimerId !== null) {
        window.clearTimeout(settleTimerId);
      }
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", scheduleMeasure, true);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [pathname, currentStep]);

  const navigateToStepIndex = useCallback(
    (nextIndex: number) => {
      const targetStep = steps[nextIndex];
      if (!targetStep) return;

      unlockedAtRef.current = Number.POSITIVE_INFINITY;
      setIsUnlocked(false);
      setIsLocating(true);
      setStepIndex(nextIndex);

      if (targetStep.route !== pathname) {
        setTargetRect(null);
        router.push(targetStep.route);
      }
    },
    [steps, pathname, router],
  );

  const handleNext = useCallback(() => {
    const nowMs = Date.now();
    if (
      isLocating ||
      !isUnlocked ||
      !canAdvanceTourStep({
        nowMs,
        unlockedAtMs: unlockedAtRef.current,
        lastAdvanceAtMs: lastAdvanceAtRef.current,
      })
    ) {
      return;
    }

    lastAdvanceAtRef.current = nowMs;

    if (isLastStep) {
      onComplete();
      return;
    }

    navigateToStepIndex(stepIndex + 1);
  }, [isLocating, isUnlocked, isLastStep, onComplete, navigateToStepIndex, stepIndex]);

  const handleBack = useCallback(() => {
    if (stepIndex <= 0) return;
    navigateToStepIndex(stepIndex - 1);
  }, [stepIndex, navigateToStepIndex]);

  // Keyboard navigation with repeat-key anti-spam protection
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkip();
        return;
      }
      if (event.key === "ArrowLeft") {
        if (event.repeat) return;
        event.preventDefault();
        handleBack();
        return;
      }
      if (event.key === "ArrowRight") {
        if (event.repeat) return;
        event.preventDefault();
        handleNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBack, handleNext, onSkip]);

  if (typeof document === "undefined") {
    return null;
  }

  const safeInsets = getSafeViewportInsets(viewport);
  const cutoutRect = targetRect
    ? expandSpotlightRect(targetRect, currentStep.padding, viewport)
    : null;
  const maxWidth = Math.min(344, Math.max(264, viewport.width - 24));
  const popoverPosition = computePopoverPosition(
    cutoutRect,
    { width: maxWidth, height: popoverHeight },
    viewport,
    safeInsets,
    currentStep.preferredPlacement,
  );
  const nextLabel = getNextStepButtonLabel(currentStep, nextStep);

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[70]"
      data-tour-overlay="active"
    >
      {/* Full-screen dimmed backdrop with smoothly morphing rounded spotlight cutout */}
      <svg
        aria-hidden="true"
        className="pointer-events-auto fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
      >
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            {cutoutRect ? (
              <rect
                className="tour-spotlight-rect"
                x={cutoutRect.left}
                y={cutoutRect.top}
                width={cutoutRect.width}
                height={cutoutRect.height}
                rx={currentStep.radius}
                ry={currentStep.radius}
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(5, 5, 8, 0.66)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Pulsing spotlight ring & safe click-to-advance shield over real UI target */}
      {cutoutRect ? (
        <button
          type="button"
          onClick={handleNext}
          aria-label={
            isUnlocked
              ? `${currentStep.title} — click to continue`
              : `${currentStep.title} highlighted`
          }
          className="tour-ring-frame pointer-events-auto fixed z-[71] bg-transparent focus-visible:outline-none"
          style={{
            top: 0,
            left: 0,
            transform: `translate3d(${cutoutRect.left}px, ${cutoutRect.top}px, 0)`,
            width: `${cutoutRect.width}px`,
            height: `${cutoutRect.height}px`,
            borderRadius: `${currentStep.radius}px`,
            cursor: !isLocating && isUnlocked ? "pointer" : "default",
          }}
        />
      ) : null}

      {/* Auto-positioned directional coachmark card */}
      <SpotlightPopover
        popoverRef={popoverRef}
        step={currentStep}
        stepIndex={stepIndex}
        totalSteps={steps.length}
        position={popoverPosition}
        maxWidth={maxWidth}
        isLocating={isLocating}
        isUnlocked={isUnlocked}
        cooldownMs={activeCooldownMs}
        lockKey={`${currentStep.id}-${lockToken}`}
        nextLabel={nextLabel}
        isLastStep={isLastStep}
        onBack={handleBack}
        onNext={handleNext}
        onSkip={onSkip}
      />
    </div>,
    document.body,
  );
}
