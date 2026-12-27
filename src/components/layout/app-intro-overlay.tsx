"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  APP_INTRO_EXIT_MS,
  APP_INTRO_HOLD_MS,
  APP_INTRO_STORAGE_KEY,
  computeRemainingIntroMs,
  shouldBlockIntroKeyEvent,
  type AppIntroPhase,
} from "@/lib/ui/app-intro";

declare global {
  interface Window {
    __appIntroStartedAt?: number;
    __appIntroFailsafe?: number;
  }
}

const listeners = new Set<() => void>();

function subscribeIntroPhase(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyIntroPhase(): void {
  listeners.forEach((listener) => listener());
}

function readDomIntroPhase(): AppIntroPhase {
  if (typeof document === "undefined") {
    return "active";
  }
  const raw = document.documentElement.dataset.appIntro;
  if (raw === "exiting" || raw === "done") {
    return raw;
  }
  return "active";
}

function writeDomIntroPhase(next: AppIntroPhase): void {
  if (typeof document === "undefined") {
    return;
  }
  if (document.documentElement.dataset.appIntro === next) {
    return;
  }
  document.documentElement.dataset.appIntro = next;
  notifyIntroPhase();
}

function markIntroSeenInSession(): void {
  try {
    window.sessionStorage.setItem(APP_INTRO_STORAGE_KEY, "1");
  } catch {
    // Ignore restricted storage contexts (private browsing / sandboxed iframes).
  }
}

function clearBootstrapFailsafe(): void {
  if (typeof window !== "undefined" && window.__appIntroFailsafe) {
    window.clearTimeout(window.__appIntroFailsafe);
    window.__appIntroFailsafe = undefined;
  }
}

export function AppIntroOverlay() {
  const phase = useSyncExternalStore(
    subscribeIntroPhase,
    readDomIntroPhase,
    () => "active" as AppIntroPhase,
  );

  // Orchestrate the unskippable intro hold -> smooth dissolve -> unmount lifecycle
  useEffect(() => {
    const current = readDomIntroPhase();
    if (current === "done") {
      clearBootstrapFailsafe();
      return;
    }

    // Clear focus from any autofocused input behind the veil while active
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
    ) {
      document.activeElement.blur();
    }

    let exitTimer = 0;
    let doneTimer = 0;

    const finishIntro = () => {
      markIntroSeenInSession();
      clearBootstrapFailsafe();
      writeDomIntroPhase("done");
    };

    const startExit = () => {
      markIntroSeenInSession();
      writeDomIntroPhase("exiting");
      doneTimer = window.setTimeout(finishIntro, APP_INTRO_EXIT_MS);
    };

    if (current === "exiting") {
      doneTimer = window.setTimeout(finishIntro, APP_INTRO_EXIT_MS);
    } else {
      const remainingHoldMs = computeRemainingIntroMs({
        startedAtMs:
          typeof window.__appIntroStartedAt === "number"
            ? window.__appIntroStartedAt
            : null,
        nowMs: performance.now(),
        holdMs: APP_INTRO_HOLD_MS,
      });
      exitTimer = window.setTimeout(startExit, remainingHoldMs);
    }

    // Never re-lock the viewport on bfcache restore
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        finishIntro();
      }
    }

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Block keyboard navigation/dismissal while the unskippable intro is active
  useEffect(() => {
    if (phase !== "active") {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (shouldBlockIntroKeyEvent(event)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [phase]);

  if (phase === "done") {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={phase === "active"}
      aria-label="Opening IT OJT Documentation"
      data-app-intro-overlay="true"
      data-phase={phase}
      className="no-print app-intro-overlay fixed inset-0 z-[120] flex select-none touch-none items-center justify-center overflow-hidden bg-canvas text-foreground"
    >
      {/* Architectural Swiss optical calibration hairlines */}
      <div
        aria-hidden="true"
        className="app-intro-reticle pointer-events-none absolute inset-0"
      >
        <div className="app-intro-axis-h absolute inset-x-0 top-1/2 h-px -translate-y-1/2" />
        <div className="app-intro-axis-v absolute inset-y-0 left-1/2 w-px -translate-x-1/2" />
        <span className="absolute top-[max(1.25rem,env(safe-area-inset-top))] left-[max(1.25rem,env(safe-area-inset-left))] h-3 w-3 border-t border-l border-border/80" />
        <span className="absolute top-[max(1.25rem,env(safe-area-inset-top))] right-[max(1.25rem,env(safe-area-inset-right))] h-3 w-3 border-t border-r border-border/80" />
        <span className="absolute right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] h-3 w-3 border-r border-b border-border/80" />
        <span className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1.25rem,env(safe-area-inset-left))] h-3 w-3 border-b border-l border-border/80" />
      </div>

      {/* Centered optical emblem + typographic lockup */}
      <div className="app-intro-stage relative flex flex-col items-center px-6 text-center">
        <div className="relative flex h-[76px] w-[76px] items-center justify-center sm:h-[84px] sm:w-[84px]">
          <span
            aria-hidden="true"
            className="app-intro-frame pointer-events-none absolute -inset-2.5 rounded-[26px] border border-border/90"
          />
          <span
            aria-hidden="true"
            className="app-intro-pulse pointer-events-none absolute inset-0 rounded-[20px] border-[1.5px] border-primary/70"
          />
          <span className="app-intro-tile relative inline-flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-[18px] bg-[#1D4ED8] text-white shadow-[inset_0_1px_0_0_rgb(255_255_255/0.28),0_12px_28px_-10px_rgb(29_78_216/0.42)] sm:h-[74px] sm:w-[74px] sm:rounded-[20px] dark:bg-white dark:text-[#1D4ED8] dark:shadow-[inset_0_-1px_0_0_rgb(29_78_216/0.16),0_14px_32px_-10px_rgb(0_0_0/0.65)]">
            <span
              aria-hidden="true"
              className="app-intro-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-2/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent dark:via-[#1D4ED8]/18"
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
              focusable="false"
              className="relative z-10 h-[48px] w-[48px] sm:h-[52px] sm:w-[52px]"
            >
              <path
                className="app-intro-bracket-tl"
                fill="currentColor"
                d="M32 76A44 44 0 0 1 76 32H136A16 16 0 0 1 136 64H76A12 12 0 0 0 64 76V136A16 16 0 0 1 32 136Z"
              />
              <path
                className="app-intro-bracket-br"
                fill="currentColor"
                d="M224 180A44 44 0 0 1 180 224H120A16 16 0 0 1 120 192H180A12 12 0 0 0 192 180V120A16 16 0 0 1 224 120Z"
              />
              <circle
                className="app-intro-lens"
                cx="128"
                cy="128"
                r="28"
                fill="currentColor"
                style={{ transformOrigin: "128px 128px" }}
              />
            </svg>
          </span>
        </div>

        <div className="mt-6 flex flex-col items-center gap-1.5">
          <div className="overflow-hidden py-0.5">
            <p className="app-intro-title text-[24px] leading-none font-semibold tracking-[-0.015em] [word-spacing:0.1em] text-foreground sm:text-[28px]">
              IT OJT
            </p>
          </div>
          <div className="overflow-hidden py-0.5">
            <p className="app-intro-subtitle font-mono text-[10.5px] font-medium tracking-[0.22em] text-muted-foreground uppercase sm:text-[11px]">
              Documentation Workspace
            </p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="app-intro-track-shell mt-6 h-[2px] w-36 overflow-hidden rounded-full bg-border/80 sm:w-44"
        >
          <div className="app-intro-track-fill h-full w-full rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}
