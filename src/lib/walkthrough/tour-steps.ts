import { canReviewSubmissions } from "@/lib/auth/roles";
import type { ProfileRole } from "@/types/database.types";

export type TourStepId =
  | "log-today"
  | "timeline-controls"
  | "progress-bell"
  | "upload-dropzone"
  | "feed-composer"
  | "review-queue"
  | "reports-export"
  | "settings-walkthrough";

export type TourRoute =
  | "/"
  | "/upload"
  | "/feed"
  | "/review"
  | "/reports"
  | "/settings";

export type TourPlacement = "top" | "bottom" | "left" | "right" | "center";
export type PreferredTourPlacement = Exclude<TourPlacement, "center">;

export interface SpotlightStepConfig {
  id: TourStepId;
  route: TourRoute;
  targetId: TourStepId;
  moduleLabel: string;
  title: string;
  description: string;
  preferredPlacement: PreferredTourPlacement;
  padding: number;
  radius: number;
  cooldownMs: number;
}

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface ViewportBounds {
  width: number;
  height: number;
}

export interface SafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ComputedPopoverPosition {
  top: number;
  left: number;
  placement: TourPlacement;
  arrowOffset: number;
}

export const FIRST_VISIT_COOLDOWN_MS = 1500;
export const REVISIT_COOLDOWN_MS = 450;
export const MIN_ADVANCE_INTERVAL_MS = 450;

const POPOVER_GAP_PX = 14;
const ARROW_EDGE_MARGIN_PX = 22;

export function getSpotlightSteps(
  role: ProfileRole,
): readonly SpotlightStepConfig[] {
  const canReview = canReviewSubmissions(role);
  const steps: SpotlightStepConfig[] = [
    {
      id: "log-today",
      route: "/",
      targetId: "log-today",
      moduleLabel: "Timeline",
      title: "Log today's shift",
      description:
        "Record your time in, time out, break, and daily summary in seconds from right here.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 10,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
    {
      id: "timeline-controls",
      route: "/",
      targetId: "timeline-controls",
      moduleLabel: "Timeline",
      title: "Filter & switch views",
      description:
        "Switch between My Docs and All Team, jump across Month, Week, or Folders, and search across dates.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 14,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
    {
      id: "progress-bell",
      route: "/",
      targetId: "progress-bell",
      moduleLabel: "Progress",
      title: "Live hours & alerts",
      description:
        "Track your cumulative OJT hours at a glance and open notifications for approvals, comments, and replies.",
      preferredPlacement: "right",
      padding: 6,
      radius: 14,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
    {
      id: "upload-dropzone",
      route: "/upload",
      targetId: "upload-dropzone",
      moduleLabel: "Upload",
      title: "Batch photo upload",
      description: canReview
        ? "Pick from gallery or camera to auto-compress, crop, read EXIF timestamps, and tag shift photos."
        : "Pick from gallery or camera to auto-compress, crop, and tag shift photos. Uploads go through quick admin or mentor approval.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 16,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
    {
      id: "feed-composer",
      route: "/feed",
      targetId: "feed-composer",
      moduleLabel: "Team Feed",
      title: "Casual team updates",
      description:
        "Share shift moments, multi-photo posts, custom reactions, and threaded replies—kept separate from official DTR reports.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 16,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
  ];

  if (canReview) {
    steps.push({
      id: "review-queue",
      route: "/review",
      targetId: "review-queue",
      moduleLabel: "Review",
      title: "Approve intern docs",
      description:
        "Triage pending intern photos, approve in bulk, or send back quick revision notes with one-tap undo.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 14,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    });
  }

  steps.push(
    {
      id: "reports-export",
      route: "/reports",
      targetId: "reports-export",
      moduleLabel: "Reports",
      title: "Export DTR & photos",
      description:
        "Generate printable weekly, monthly, or custom-range DTR PDFs, Excel-safe CSVs, and photo ZIPs.",
      preferredPlacement: "bottom",
      padding: 6,
      radius: 12,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
    {
      id: "settings-walkthrough",
      route: "/settings",
      targetId: "settings-walkthrough",
      moduleLabel: "Settings",
      title: "Replay anytime",
      description:
        "Manage your profile, dark mode, and supervisor share links—or restart this walkthrough whenever you want.",
      preferredPlacement: "right",
      padding: 6,
      radius: 12,
      cooldownMs: FIRST_VISIT_COOLDOWN_MS,
    },
  );

  return steps;
}

export function getEffectiveStepCooldownMs(
  step: SpotlightStepConfig,
  visitedStepIds: ReadonlySet<string>,
): number {
  return visitedStepIds.has(step.id) ? REVISIT_COOLDOWN_MS : step.cooldownMs;
}

export function canAdvanceTourStep(params: {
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

export function getNextStepButtonLabel(
  currentStep: SpotlightStepConfig,
  nextStep: SpotlightStepConfig | null,
): string {
  if (!nextStep) return "Finish";
  if (nextStep.route !== currentStep.route) {
    return `Next: ${nextStep.moduleLabel}`;
  }
  return "Next";
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

export function expandSpotlightRect(
  rect: SpotlightRect,
  padding: number,
  viewport: ViewportBounds,
): SpotlightRect {
  const edgePad = 4;
  const left = clamp(rect.left - padding, edgePad, viewport.width - edgePad);
  const top = clamp(rect.top - padding, edgePad, viewport.height - edgePad);
  const right = clamp(
    rect.left + rect.width + padding,
    left + 16,
    viewport.width - edgePad,
  );
  const bottom = clamp(
    rect.top + rect.height + padding,
    top + 16,
    viewport.height - edgePad,
  );

  return {
    top,
    left,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function getCandidateOrder(
  preferred: PreferredTourPlacement,
  isNarrowViewport: boolean,
): readonly PreferredTourPlacement[] {
  if (isNarrowViewport) {
    if (preferred === "top") return ["top", "bottom", "right", "left"];
    return ["bottom", "top", "right", "left"];
  }

  switch (preferred) {
    case "bottom":
      return ["bottom", "top", "right", "left"];
    case "top":
      return ["top", "bottom", "right", "left"];
    case "right":
      return ["right", "left", "bottom", "top"];
    case "left":
      return ["left", "right", "bottom", "top"];
  }
}

export function computePopoverPosition(
  targetRect: SpotlightRect | null,
  popoverSize: { width: number; height: number },
  viewport: ViewportBounds,
  safeInsets: SafeInsets,
  preferredPlacement: PreferredTourPlacement,
): ComputedPopoverPosition {
  const minLeft = safeInsets.left;
  const maxLeft = Math.max(
    minLeft,
    viewport.width - safeInsets.right - popoverSize.width,
  );
  const minTop = safeInsets.top;
  const maxTop = Math.max(
    minTop,
    viewport.height - safeInsets.bottom - popoverSize.height,
  );

  if (!targetRect) {
    return {
      left: clamp((viewport.width - popoverSize.width) / 2, minLeft, maxLeft),
      top: clamp(
        safeInsets.top +
          (viewport.height -
            safeInsets.top -
            safeInsets.bottom -
            popoverSize.height) /
            2,
        minTop,
        maxTop,
      ),
      placement: "center",
      arrowOffset: 0,
    };
  }

  const spaceBySide: Record<PreferredTourPlacement, number> = {
    bottom:
      viewport.height -
      safeInsets.bottom -
      (targetRect.top + targetRect.height) -
      POPOVER_GAP_PX,
    top: targetRect.top - safeInsets.top - POPOVER_GAP_PX,
    right:
      viewport.width -
      safeInsets.right -
      (targetRect.left + targetRect.width) -
      POPOVER_GAP_PX,
    left: targetRect.left - safeInsets.left - POPOVER_GAP_PX,
  };

  const isNarrowViewport = viewport.width < 768;
  const candidates = getCandidateOrder(preferredPlacement, isNarrowViewport);

  const fitsSide = (side: PreferredTourPlacement): boolean => {
    if (side === "top" || side === "bottom") {
      return spaceBySide[side] >= popoverSize.height;
    }
    return spaceBySide[side] >= popoverSize.width;
  };

  let chosen: PreferredTourPlacement = candidates[0] ?? "bottom";
  const fitting = candidates.find(fitsSide);
  if (fitting) {
    chosen = fitting;
  } else {
    const fallbackPool: readonly PreferredTourPlacement[] = isNarrowViewport
      ? ["bottom", "top"]
      : candidates;
    chosen = fallbackPool.reduce((best, candidate) =>
      spaceBySide[candidate] > spaceBySide[best] ? candidate : best,
    );
  }

  const targetCenterX = targetRect.left + targetRect.width / 2;
  const targetCenterY = targetRect.top + targetRect.height / 2;

  if (chosen === "bottom" || chosen === "top") {
    const rawTop =
      chosen === "bottom"
        ? targetRect.top + targetRect.height + POPOVER_GAP_PX
        : targetRect.top - POPOVER_GAP_PX - popoverSize.height;
    const top = clamp(rawTop, minTop, maxTop);
    const left = clamp(
      targetCenterX - popoverSize.width / 2,
      minLeft,
      maxLeft,
    );
    const arrowOffset = clamp(
      targetCenterX - left,
      ARROW_EDGE_MARGIN_PX,
      Math.max(ARROW_EDGE_MARGIN_PX, popoverSize.width - ARROW_EDGE_MARGIN_PX),
    );
    return { top, left, placement: chosen, arrowOffset };
  }

  const rawLeft =
    chosen === "right"
      ? targetRect.left + targetRect.width + POPOVER_GAP_PX
      : targetRect.left - POPOVER_GAP_PX - popoverSize.width;
  const left = clamp(rawLeft, minLeft, maxLeft);
  const top = clamp(targetCenterY - popoverSize.height / 2, minTop, maxTop);
  const arrowOffset = clamp(
    targetCenterY - top,
    ARROW_EDGE_MARGIN_PX,
    Math.max(ARROW_EDGE_MARGIN_PX, popoverSize.height - ARROW_EDGE_MARGIN_PX),
  );
  return { top, left, placement: chosen, arrowOffset };
}
