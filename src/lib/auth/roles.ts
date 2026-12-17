import type { ProfileRole } from "@/types/database.types";

export const PROFILE_ROLES = ["member", "mentor", "admin"] as const;

export interface ProfileRoleMeta {
  value: ProfileRole;
  label: string;
  shortLabel: string;
  defaultHeadline: string;
  summary: string;
  tracksOjtHours: boolean;
  canReview: boolean;
  isAdmin: boolean;
}

export const ROLE_META: Record<ProfileRole, ProfileRoleMeta> = {
  member: {
    value: "member",
    label: "Intern",
    shortLabel: "Intern",
    defaultHeadline: "OJT Intern",
    summary: "Logs daily shifts, uploads photos for approval, and posts updates.",
    tracksOjtHours: true,
    canReview: false,
    isAdmin: false,
  },
  mentor: {
    value: "mentor",
    label: "Mentor",
    shortLabel: "Mentor",
    defaultHeadline: "OJT Mentor",
    summary:
      "Approves intern photos, monitors intern progress & PDFs, and creates share links.",
    tracksOjtHours: false,
    canReview: true,
    isAdmin: false,
  },
  admin: {
    value: "admin",
    label: "Admin",
    shortLabel: "Admin",
    defaultHeadline: "Workspace Admin",
    summary:
      "Full workspace settings, member roles, invite codes, storage, and approvals.",
    tracksOjtHours: true,
    canReview: true,
    isAdmin: true,
  },
};

export function isWorkspaceAdmin(role: ProfileRole): boolean {
  return role === "admin";
}

export function canReviewSubmissions(role: ProfileRole): boolean {
  return role === "admin" || role === "mentor";
}

export function canViewTeamOversight(role: ProfileRole): boolean {
  return role === "admin" || role === "mentor";
}

export function isInternTrackedRole(role: ProfileRole): boolean {
  return role !== "mentor";
}

export function getRoleLabel(role: ProfileRole): string {
  return ROLE_META[role]?.label ?? "Intern";
}

export function getRoleDefaultHeadline(role: ProfileRole): string {
  return ROLE_META[role]?.defaultHeadline ?? "OJT Intern";
}

export function getRoleSummary(role: ProfileRole): string {
  return ROLE_META[role]?.summary ?? ROLE_META.member.summary;
}
