import { calculateRenderedHours } from "@/lib/time";
import type { ProfileRole } from "@/types/database.types";

export type WalkthroughStepId =
  | "welcome"
  | "shifts"
  | "photos"
  | "feed"
  | "reports";

export interface WalkthroughStepConfig {
  id: WalkthroughStepId;
  eyebrow: string;
  title: string;
  summary: string;
  cooldownMs: number;
  interactive: boolean;
}

export const MIN_ADVANCE_INTERVAL_MS = 450;
export const REVISIT_COOLDOWN_MS = 450;
export const INTERACT_SETTLE_MS = 380;

export function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function getWalkthroughSteps(
  role: ProfileRole,
): readonly WalkthroughStepConfig[] {
  const isAdmin = role === "admin";
  return [
    {
      id: "welcome",
      eyebrow: "Workspace Tour",
      title: "Your OJT workspace, streamlined",
      summary:
        "Log daily shifts, document your work with photos, share team moments, and export supervisor-ready reports.",
      cooldownMs: 1400,
      interactive: false,
    },
    {
      id: "shifts",
      eyebrow: "Timeline & Hours",
      title: "Log shifts and track hours live",
      summary:
        "Tap a shift preset or adjust break time below to see rendered hours and cumulative OJT progress calculate automatically.",
      cooldownMs: 1600,
      interactive: true,
    },
    {
      id: "photos",
      eyebrow: isAdmin ? "Approval Gate" : "Official Docs",
      title: isAdmin
        ? "Triage intern uploads in one tap"
        : "Upload, crop, tag, and resubmit",
      summary: isAdmin
        ? "Try approving or flagging the sample card below. Only approved photos appear in All Team, Reports, and Share Links."
        : "Try rotating or tagging the sample photo below. Uploads enter admin review and can be edited or replaced if revisions are requested.",
      cooldownMs: 1600,
      interactive: true,
    },
    {
      id: "feed",
      eyebrow: "Team Feed",
      title: "Share casual updates separately",
      summary:
        "Pick a custom team reaction or switch post privacy below. Team Feed stays completely separate from official DTR reports.",
      cooldownMs: 1600,
      interactive: true,
    },
    {
      id: "reports",
      eyebrow: "Reports & Sharing",
      title: "Export DTR sheets or share a live link",
      summary:
        "Preview each deliverable below. Generate printable PDFs, Excel-safe CSVs, photo ZIPs, or revocable supervisor links anytime.",
      cooldownMs: 1400,
      interactive: true,
    },
  ] as const;
}

export function getStepCooldownMs(
  step: WalkthroughStepConfig,
  visitedBefore: boolean,
): number {
  return visitedBefore ? REVISIT_COOLDOWN_MS : step.cooldownMs;
}

export function canAdvanceWalkthroughStep(params: {
  nowMs: number;
  unlockedAtMs: number;
  lastAdvanceAtMs: number;
}): boolean {
  const { nowMs, unlockedAtMs, lastAdvanceAtMs } = params;
  return (
    nowMs >= unlockedAtMs &&
    nowMs - lastAdvanceAtMs >= MIN_ADVANCE_INTERVAL_MS
  );
}

export function computeDemoShiftHours(
  timeIn: string,
  timeOut: string,
  breakMinutes: number,
): number {
  return calculateRenderedHours(timeIn, timeOut, breakMinutes);
}
