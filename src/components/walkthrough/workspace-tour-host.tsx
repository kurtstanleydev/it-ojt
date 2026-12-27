"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  hasSeenTutorialLocal,
  markTutorialSeenLocal,
  persistUserUiPreferences,
} from "@/lib/preferences/client";
import { OPEN_TUTORIAL_EVENT } from "@/lib/preferences/constants";
import type { ProfileRole } from "@/types/database.types";

const LazyWorkspaceSpotlightTour = dynamic(
  () =>
    import("@/components/walkthrough/workspace-spotlight-tour").then(
      (mod) => mod.WorkspaceSpotlightTour,
    ),
  { ssr: false },
);

interface WorkspaceTourHostProps {
  userId: string;
  role: ProfileRole;
  tutorialCompletedAt: string | null;
  enabled?: boolean;
}

export function WorkspaceTourHost({
  userId,
  role,
  tutorialCompletedAt,
  enabled = true,
}: WorkspaceTourHostProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [completed, setCompleted] = useState(Boolean(tutorialCompletedAt));

  // Auto-open once for brand-new accounts after initial render settles
  useEffect(() => {
    if (!enabled || completed || tutorialCompletedAt || hasSeenTutorialLocal(userId)) {
      return;
    }

    let timerId = 0;

    const tryAutoOpen = () => {
      const introState = document.documentElement.dataset.appIntro;
      if (
        introState === "active" ||
        introState === "exiting" ||
        document.querySelector('[data-auth-transition="active"]')
      ) {
        timerId = window.setTimeout(tryAutoOpen, 250);
        return;
      }
      if (document.querySelector("dialog[open]")) {
        return;
      }
      setIsOpen(true);
    };

    timerId = window.setTimeout(tryAutoOpen, 550);

    return () => window.clearTimeout(timerId);
  }, [enabled, userId, tutorialCompletedAt, completed]);

  // Listen for manual replay trigger from Settings
  useEffect(() => {
    if (!enabled) return;
    function handleOpenTutorial() {
      setIsOpen(true);
      router.push("/");
    }

    window.addEventListener(OPEN_TUTORIAL_EVENT, handleOpenTutorial);
    return () =>
      window.removeEventListener(OPEN_TUTORIAL_EVENT, handleOpenTutorial);
  }, [enabled, router]);

  const persistCompletion = useCallback(() => {
    const nowIso = new Date().toISOString();
    markTutorialSeenLocal(userId, nowIso);
    if (!completed && !tutorialCompletedAt) {
      setCompleted(true);
      persistUserUiPreferences({ tutorialCompletedAt: nowIso });
    }
  }, [userId, completed, tutorialCompletedAt]);

  const handleComplete = useCallback(() => {
    persistCompletion();
    setIsOpen(false);
    router.push("/");
  }, [persistCompletion, router]);

  const handleSkip = useCallback(() => {
    persistCompletion();
    setIsOpen(false);
  }, [persistCompletion]);

  if (!isOpen) {
    return null;
  }

  return (
    <LazyWorkspaceSpotlightTour
      role={role}
      onComplete={handleComplete}
      onSkip={handleSkip}
    />
  );
}
