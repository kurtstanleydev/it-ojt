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
  rectsNearlyEqual,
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
  const [lockState, setLockState] = useState(() => ({
    unlocked: false,
    cooldownMs: steps[0]?.cooldownMs ?? 1500,
    token: 0,
  }));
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

  // Measure popover height once per step change so viewport clamping stays exact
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

  // Single route-sync source + background prefetch of the next module route
  useEffect(() => {
    if (pathname !== currentStep.route) {
      router.push(currentStep.route);
    }
  }, [pathname, currentStep.route, router]);

  useEffect(() => {
    if (nextStep && nextStep.route !== currentStep.route) {
      router.prefetch(nextStep.route);
    }
  }, [nextStep, currentStep.route, router]);

  // Locate target element on current route, track layout cheaply, and run anti-spam lock
  useEffect(() => {
    if (pathname !== currentStep.route) return;

    let cancelled = false;
    let lockedEl: HTMLElement | null = null;
    let lastWidth = window.innerWidth;
    let measureRafId: number | null = null;
    let mutateRafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let unlockTimerId: number | null = null;
    let fallbackTimerId: number | null = null;
    let settleTimerId: number | null = null;

    const commitRect = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const next: SpotlightRect = {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      };
      setTargetRect((prev) => (rectsNearlyEqual(prev, next) ? prev : next));
    };

    const startCooldown = () => {
      const cooldown = getEffectiveStepCooldownMs(
        currentStep,
        visitedStepIdsRef.current,
      );
      visitedStepIdsRef.current.add(currentStep.id);
      unlockedAtRef.current = Date.now() + cooldown;
      setIsLocating(false);
      setLockState((prev) => ({
        unlocked: false,
        cooldownMs: cooldown,
        token: prev.token + 1,
      }));

      unlockTimerId = window.setTimeout(() => {
        if (!cancelled) {
          setLockState((prev) =>
            prev.unlocked ? prev : { ...prev, unlocked: true },
          );
        }
      }, cooldown);
    };

    const syncRect = (checkResponsiveSwap: boolean) => {
      if (cancelled) return;
      const nextViewport = getViewportBounds();
      const viewportChanged = nextViewport.width !== lastWidth;
      lastWidth = nextViewport.width;
      setViewport((prev) =>
        prev.width === nextViewport.width && prev.height === nextViewport.height
          ? prev
          : nextViewport,
      );

      if (
        !lockedEl ||
        !lockedEl.isConnected ||
        checkResponsiveSwap ||
        viewportChanged
      ) {
        const match = findVisibleTourTarget(currentStep.targetId);
        if (!match) {
          lockedEl = null;
          return;
        }
        if (match !== lockedEl) {
          resizeObserver?.disconnect();
          lockedEl = match;
          if (typeof ResizeObserver !== "undefined") {
            resizeObserver = new ResizeObserver(() => scheduleMeasure(false));
            resizeObserver.observe(match);
          }
        }
      }

      if (lockedEl) {
        commitRect(lockedEl);
      }
    };

    let pendingResponsiveSwap = false;
    const scheduleMeasure = (checkResponsiveSwap: boolean) => {
      if (checkResponsiveSwap) pendingResponsiveSwap = true;
      if (cancelled || measureRafId !== null) return;
      measureRafId = window.requestAnimationFrame(() => {
        const swap = pendingResponsiveSwap;
        pendingResponsiveSwap = false;
        measureRafId = null;
        syncRect(swap);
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
      lastWidth = nextViewport.width;
      setViewport(nextViewport);
      const safeInsets = getSafeViewportInsets(nextViewport);
      const r = found.getBoundingClientRect();
      const rect: SpotlightRect = {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      };

      if (!isRectInSafeViewport(rect, nextViewport, safeInsets)) {
        scrollTargetIntoSafeView(found);
        settleTimerId = window.setTimeout(() => {
          if (!cancelled) scheduleMeasure(false);
        }, 280);
      }

      setTargetRect((prev) => (rectsNearlyEqual(prev, rect) ? prev : rect));

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => scheduleMeasure(false));
        resizeObserver.observe(found);
      }

      startCooldown();
    };

    const initialRafId = window.requestAnimationFrame(() => {
      tryLockTarget();
      if (!lockedEl && !cancelled) {
        mutationObserver = new MutationObserver(() => {
          if (cancelled || lockedEl || mutateRafId !== null) return;
          mutateRafId = window.requestAnimationFrame(() => {
            mutateRafId = null;
            tryLockTarget();
          });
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

    const onScroll = () => scheduleMeasure(false);
    const onResize = () => scheduleMeasure(true);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(initialRafId);
      if (measureRafId !== null) window.cancelAnimationFrame(measureRafId);
      if (mutateRafId !== null) window.cancelAnimationFrame(mutateRafId);
      if (unlockTimerId !== null) window.clearTimeout(unlockTimerId);
      if (fallbackTimerId !== null) window.clearTimeout(fallbackTimerId);
      if (settleTimerId !== null) window.clearTimeout(settleTimerId);
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [pathname, currentStep]);

  const navigateToStepIndex = useCallback(
    (nextIndex: number) => {
      const targetStep = steps[nextIndex];
      if (!targetStep) return;

      unlockedAtRef.current = Number.POSITIVE_INFINITY;
      setLockState((prev) => (prev.unlocked ? { ...prev, unlocked: false } : prev));
      setIsLocating(true);
      if (targetStep.route !== pathname) {
        setTargetRect(null);
      }
      setStepIndex(nextIndex);
    },
    [steps, pathname],
  );

  const handleNext = useCallback(() => {
    const nowMs = Date.now();
    if (
      isLocating ||
      !lockState.unlocked ||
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
  }, [
    isLocating,
    lockState.unlocked,
    isLastStep,
    onComplete,
    navigateToStepIndex,
    stepIndex,
  ]);

  const handleBack = useCallback(() => {
    if (stepIndex <= 0) return;
    navigateToStepIndex(stepIndex - 1);
  }, [stepIndex, navigateToStepIndex]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkip();
      } else if (event.key === "ArrowLeft" && !event.repeat) {
        event.preventDefault();
        handleBack();
      } else if (event.key === "ArrowRight" && !event.repeat) {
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
    <div className="no-print fixed inset-0 z-[70]" data-tour-overlay="active">
      {/* Dimmed backdrop with smoothly morphing rounded cutout */}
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
                x={0}
                y={0}
                width={cutoutRect.width}
                height={cutoutRect.height}
                rx={currentStep.radius}
                ry={currentStep.radius}
                style={{
                  transform: `translate3d(${cutoutRect.left}px, ${cutoutRect.top}px, 0)`,
                }}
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

      {/* GPU-composited pulsing ring & safe click-to-advance shield over real control */}
      {cutoutRect ? (
        <button
          type="button"
          onClick={handleNext}
          aria-label={
            lockState.unlocked
              ? `${currentStep.title} — click to continue`
              : `${currentStep.title} highlighted`
          }
          className="tour-ring-frame pointer-events-auto fixed top-0 left-0 z-[71] bg-transparent focus-visible:outline-none"
          style={{
            transform: `translate3d(${cutoutRect.left}px, ${cutoutRect.top}px, 0)`,
            width: `${cutoutRect.width}px`,
            height: `${cutoutRect.height}px`,
            borderRadius: `${currentStep.radius}px`,
            cursor: !isLocating && lockState.unlocked ? "pointer" : "default",
          }}
        />
      ) : null}

      <SpotlightPopover
        popoverRef={popoverRef}
        step={currentStep}
        stepIndex={stepIndex}
        totalSteps={steps.length}
        position={popoverPosition}
        maxWidth={maxWidth}
        isLocating={isLocating}
        isUnlocked={lockState.unlocked}
        cooldownMs={lockState.cooldownMs}
        lockKey={`${currentStep.id}-${lockState.token}`}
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
