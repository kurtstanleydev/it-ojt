"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  hasSeenTutorialLocal,
  markTutorialSeenLocal,
  persistUserUiPreferences,
} from "@/lib/preferences/client";
import { OPEN_TUTORIAL_EVENT } from "@/lib/preferences/ui-preferences";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import type { ProfileRole } from "@/types/database.types";

const LazyWorkspaceWalkthroughDialog = dynamic(
  () =>
    import("@/components/walkthrough/workspace-walkthrough-dialog").then(
      (mod) => mod.WorkspaceWalkthroughDialog,
    ),
  { ssr: false },
);

interface WorkspaceWalkthroughHostProps {
  userId: string;
  workspaceName: string;
  fullName: string;
  avatarUrl?: string | null;
  role: ProfileRole;
  progress: OjtProgressSummary;
  tutorialCompletedAt: string | null;
}

export function WorkspaceWalkthroughHost({
  userId,
  workspaceName,
  fullName,
  avatarUrl,
  role,
  progress,
  tutorialCompletedAt,
}: WorkspaceWalkthroughHostProps) {
  const [open, setOpen] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const persistedRef = useRef(Boolean(tutorialCompletedAt));

  // Sync localStorage flag when the account already completed the tour on another device.
  useEffect(() => {
    if (tutorialCompletedAt) {
      persistedRef.current = true;
      markTutorialSeenLocal(userId);
    }
  }, [tutorialCompletedAt, userId]);

  // Auto-open once on first login for accounts without a completed walkthrough timestamp.
  useEffect(() => {
    if (tutorialCompletedAt || hasSeenTutorialLocal(userId)) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (document.querySelector("dialog[open]")) return;
      setHasLoaded(true);
      setOpen(true);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [tutorialCompletedAt, userId]);

  // Listen for manual replay trigger from Settings (mobile hub or desktop rail).
  useEffect(() => {
    function handleReplayRequest() {
      setHasLoaded(true);
      setOpen(true);
    }
    window.addEventListener(OPEN_TUTORIAL_EVENT, handleReplayRequest);
    return () =>
      window.removeEventListener(OPEN_TUTORIAL_EVENT, handleReplayRequest);
  }, []);

  const handleDismiss = useCallback(() => {
    setOpen(false);
    markTutorialSeenLocal(userId);
    if (!persistedRef.current) {
      persistedRef.current = true;
      persistUserUiPreferences({
        tutorialCompletedAt: new Date().toISOString(),
      });
    }
  }, [userId]);

  if (!hasLoaded) {
    return null;
  }

  return (
    <LazyWorkspaceWalkthroughDialog
      open={open}
      userId={userId}
      workspaceName={workspaceName}
      fullName={fullName}
      avatarUrl={avatarUrl}
      role={role}
      progress={progress}
      onDismiss={handleDismiss}
    />
  );
}
