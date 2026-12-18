import { canReviewSubmissions, isInternTrackedRole } from "@/lib/auth/roles";
import type { ProfileRole } from "@/types/database.types";

export const WORKSPACE_MODULES = [
  "timeline",
  "feed",
  "world",
  "upload",
  "review",
  "reports",
] as const;

export type WorkspaceModule = (typeof WORKSPACE_MODULES)[number];

export interface WorkspaceModuleMeta {
  id: WorkspaceModule;
  label: string;
  href: string;
  description: string;
}

export const MODULE_META: Record<WorkspaceModule, WorkspaceModuleMeta> = {
  timeline: {
    id: "timeline",
    label: "Timeline",
    href: "/",
    description: "Daily shift logs, hours progress, and OJT calendar.",
  },
  feed: {
    id: "feed",
    label: "Feed",
    href: "/feed",
    description: "Team updates, reactions, and comments.",
  },
  world: {
    id: "world",
    label: "World",
    href: "/world",
    description: "Interactive 3D OJT island and mini-games.",
  },
  upload: {
    id: "upload",
    label: "Upload",
    href: "/upload",
    description: "Batch photo documentation uploader.",
  },
  review: {
    id: "review",
    label: "Review",
    href: "/review",
    description: "Approve or request revisions on intern photos.",
  },
  reports: {
    id: "reports",
    label: "Reports",
    href: "/reports",
    description: "DTR sheets, ZIP exports, and OJT documents.",
  },
};

export const GUEST_DEFAULT_MODULES: readonly WorkspaceModule[] = ["world"];

export interface ModulePreset {
  id: string;
  label: string;
  modules: WorkspaceModule[] | null;
}

export const MODULE_PRESETS: readonly ModulePreset[] = [
  { id: "standard", label: "Standard (Role default)", modules: null },
  { id: "world-only", label: "World only (Guest)", modules: ["world"] },
  { id: "world-feed", label: "World + Feed", modules: ["world", "feed"] },
];

export function isWorkspaceModule(value: unknown): value is WorkspaceModule {
  return (
    typeof value === "string" &&
    (WORKSPACE_MODULES as readonly string[]).includes(value)
  );
}

export function normalizeEnabledModules(
  raw: readonly string[] | null | undefined,
): WorkspaceModule[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }
  const seen = new Set<WorkspaceModule>();
  const cleaned: WorkspaceModule[] = [];
  for (const item of raw) {
    if (isWorkspaceModule(item) && !seen.has(item)) {
      seen.add(item);
      cleaned.push(item);
    }
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function getDefaultModulesForRole(role: ProfileRole): WorkspaceModule[] {
  if (canReviewSubmissions(role)) {
    return ["timeline", "feed", "world", "upload", "review", "reports"];
  }
  return ["timeline", "feed", "world", "upload", "reports"];
}

export function getEffectiveModules(
  role: ProfileRole,
  enabledModules: readonly string[] | null | undefined,
): Set<WorkspaceModule> {
  const normalized = normalizeEnabledModules(enabledModules);
  if (!normalized) {
    return new Set(getDefaultModulesForRole(role));
  }
  const allowed = new Set<WorkspaceModule>(normalized);
  if (!canReviewSubmissions(role)) {
    allowed.delete("review");
  }
  if (allowed.size === 0) {
    allowed.add("world");
  }
  return allowed;
}

export function hasModuleAccess(
  role: ProfileRole,
  enabledModules: readonly string[] | null | undefined,
  mod: WorkspaceModule,
): boolean {
  return getEffectiveModules(role, enabledModules).has(mod);
}

export function getDefaultLandingPath(
  role: ProfileRole,
  enabledModules: readonly string[] | null | undefined,
): string {
  const allowed = getEffectiveModules(role, enabledModules);
  if (allowed.has("timeline")) return "/";
  const ordered: WorkspaceModule[] = [
    "world",
    "feed",
    "upload",
    "review",
    "reports",
  ];
  for (const mod of ordered) {
    if (allowed.has(mod)) {
      return MODULE_META[mod].href;
    }
  }
  return "/settings";
}

export function isOjtTrackedUser(
  role: ProfileRole,
  enabledModules: readonly string[] | null | undefined,
): boolean {
  return (
    isInternTrackedRole(role) &&
    hasModuleAccess(role, enabledModules, "timeline")
  );
}

export function isGuestModuleProfile(
  role: ProfileRole,
  enabledModules: readonly string[] | null | undefined,
): boolean {
  const normalized = normalizeEnabledModules(enabledModules);
  if (!normalized) return false;
  return !hasModuleAccess(role, normalized, "timeline");
}

export interface ProfileCompletenessInput {
  role: ProfileRole;
  enabled_modules?: readonly string[] | null;
  full_name?: string | null;
  ojt_start_date?: string | null;
  required_hours?: number | string | null;
  school_name?: string | null;
  program_section?: string | null;
  student_id?: string | null;
}

export interface ProfileCompletenessResult {
  complete: boolean;
  requiresOjtFields: boolean;
  missing: string[];
}

export function checkProfileCompleteness(
  profile: ProfileCompletenessInput,
): ProfileCompletenessResult {
  const missing: string[] = [];
  const fullName = (profile.full_name ?? "").trim();
  if (fullName.length < 2) {
    missing.push("Full name");
  }

  const requiresOjtFields = isOjtTrackedUser(
    profile.role,
    profile.enabled_modules,
  );

  if (requiresOjtFields) {
    if (!(profile.ojt_start_date ?? "").trim()) {
      missing.push("OJT start date");
    }
    const hours = Number(profile.required_hours);
    if (!Number.isFinite(hours) || hours <= 0) {
      missing.push("Required hours");
    }
    if ((profile.school_name ?? "").trim().length < 2) {
      missing.push("School");
    }
    if ((profile.program_section ?? "").trim().length < 2) {
      missing.push("Program / Section");
    }
    if ((profile.student_id ?? "").trim().length < 2) {
      missing.push("Student ID");
    }
  }

  return {
    complete: missing.length === 0,
    requiresOjtFields,
    missing,
  };
}
