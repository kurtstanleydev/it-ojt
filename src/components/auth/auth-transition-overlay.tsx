"use client";

import { Check } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandIcon } from "@/components/layout/brand-mark";
import {
  abortAuthTransition,
  getActiveAuthTransition,
  hasArrivedAtAuthDestination,
  subscribeAuthTransition,
  type AuthTransitionState,
} from "@/lib/auth/auth-transition";
import { cn } from "@/lib/utils";

type OverlayPhase = "idle" | "active" | "settled" | "exiting";

const MIN_VISIBLE_MS = 280;
const SETTLED_HOLD_MS = 160;
const EXIT_DURATION_MS = 300;
const FAILSAFE_TIMEOUT_MS = 7000;

export function AuthTransitionOverlay() {
  const pathname = usePathname();
  const [transition, setTransition] = useState<AuthTransitionState | null>(() =>
    getActiveAuthTransition(),
  );
  const [phase, setPhase] = useState<OverlayPhase>("idle");

  // Subscribe to transition triggers from any login, signup, OAuth, or sign-out call site
  useEffect(() => {
    const unsubscribe = subscribeAuthTransition((next) => {
      if (next) {
        setTransition(next);
        setPhase("active");
      } else {
        setPhase("idle");
        setTransition(null);
      }
    });

    // Clear overlay cleanly if user hits browser Back from external OAuth (bfcache restore)
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        abortAuthTransition();
      }
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      unsubscribe();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Failsafe guard so no network stall can ever trap the viewport
  useEffect(() => {
    if (!transition || phase === "idle") return;

    const failsafeId = window.setTimeout(() => {
      abortAuthTransition();
    }, FAILSAFE_TIMEOUT_MS);

    return () => window.clearTimeout(failsafeId);
  }, [transition, phase]);

  // Complete transition smoothly as soon as destination route mounts and paints
  useEffect(() => {
    if (!transition || phase !== "active") return;

    const arrived = hasArrivedAtAuthDestination({
      currentPathname: pathname,
      originPathname: transition.originPathname,
      targetPath: transition.targetPath,
      mode: transition.mode,
    });

    if (!arrived) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const elapsed = Date.now() - transition.startedAtMs;
    const remainingMinMs = prefersReducedMotion
      ? 0
      : Math.max(0, MIN_VISIBLE_MS - elapsed);

    let cancelled = false;
    let rafA = 0;
    let rafB = 0;
    let settleTimer = 0;
    let exitTimer = 0;
    let doneTimer = 0;

    settleTimer = window.setTimeout(() => {
      if (cancelled) return;
      rafA = window.requestAnimationFrame(() => {
        rafB = window.requestAnimationFrame(() => {
          if (cancelled) return;
          if (prefersReducedMotion) {
            abortAuthTransition();
            return;
          }

          setPhase("settled");
          exitTimer = window.setTimeout(() => {
            if (cancelled) return;
            setPhase("exiting");
            doneTimer = window.setTimeout(() => {
              if (!cancelled) {
                abortAuthTransition();
              }
            }, EXIT_DURATION_MS);
          }, SETTLED_HOLD_MS);
        });
      });
    }, remainingMinMs);

    return () => {
      cancelled = true;
      window.clearTimeout(settleTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.cancelAnimationFrame(rafA);
      window.cancelAnimationFrame(rafB);
    };
  }, [pathname, transition, phase]);

  if (!transition || phase === "idle") {
    return null;
  }

  const isSettledOrExiting = phase === "settled" || phase === "exiting";
  const isExiting = phase === "exiting";
  const statusText = isSettledOrExiting
    ? transition.mode === "signin"
      ? "Welcome back"
      : "Signed out"
    : transition.label;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!isSettledOrExiting}
      data-auth-transition="active"
      className={cn(
        "no-print auth-veil fixed inset-0 z-[90] flex flex-col items-center justify-center bg-canvas/94 backdrop-blur-md",
        isExiting &&
          (transition.mode === "signin"
            ? "auth-veil-exit-in"
            : "auth-veil-exit-out"),
      )}
    >
      <div
        className={cn(
          "auth-veil-card flex flex-col items-center gap-4 px-6 text-center",
          isExiting && "opacity-0 transition-opacity duration-200",
        )}
      >
        <div className="relative flex h-12 w-12 items-center justify-center">
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 rounded-2xl border transition-all duration-300 ease-[var(--ease-out)]",
              isSettledOrExiting
                ? "scale-105 border-primary/40 bg-primary/10"
                : "scale-100 border-border bg-surface shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25)] dark:border-white/[0.1]",
            )}
          />
          {isSettledOrExiting && transition.mode === "signin" ? (
            <Check
              className="relative z-10 h-5 w-5 text-primary transition-transform duration-200 ease-[var(--ease-out)]"
              strokeWidth={2.4}
              aria-hidden="true"
            />
          ) : (
            <BrandIcon className="relative z-10 h-7 w-7 rounded-[7px]" />
          )}
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <p className="text-[13.5px] font-medium tracking-[-0.015em] text-foreground">
            {statusText}
          </p>

          <div
            aria-hidden="true"
            className="h-[2px] w-24 overflow-hidden rounded-full bg-border/80"
          >
            {isSettledOrExiting ? (
              <div className="h-full w-full bg-primary transition-opacity duration-150" />
            ) : (
              <div className="auth-veil-bar h-full w-1/2 rounded-full bg-primary" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
