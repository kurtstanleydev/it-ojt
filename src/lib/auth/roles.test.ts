import { describe, expect, it } from "vitest";
import {
  canReviewSubmissions,
  canViewTeamOversight,
  getRoleDefaultHeadline,
  getRoleLabel,
  isInternTrackedRole,
  isWorkspaceAdmin,
  PROFILE_ROLES,
} from "@/lib/auth/roles";

describe("workspace role capability helpers", () => {
  it("defines admin, mentor, and member capabilities consistently", () => {
    expect(PROFILE_ROLES).toEqual(["member", "mentor", "admin"]);

    expect(isWorkspaceAdmin("admin")).toBe(true);
    expect(isWorkspaceAdmin("mentor")).toBe(false);
    expect(isWorkspaceAdmin("member")).toBe(false);

    expect(canReviewSubmissions("admin")).toBe(true);
    expect(canReviewSubmissions("mentor")).toBe(true);
    expect(canReviewSubmissions("member")).toBe(false);

    expect(canViewTeamOversight("admin")).toBe(true);
    expect(canViewTeamOversight("mentor")).toBe(true);
    expect(canViewTeamOversight("member")).toBe(false);

    expect(isInternTrackedRole("member")).toBe(true);
    expect(isInternTrackedRole("admin")).toBe(true);
    expect(isInternTrackedRole("mentor")).toBe(false);
  });

  it("returns clean human labels and fallback headlines for all roles", () => {
    expect(getRoleLabel("member")).toBe("Intern");
    expect(getRoleLabel("mentor")).toBe("Mentor");
    expect(getRoleLabel("admin")).toBe("Admin");

    expect(getRoleDefaultHeadline("member")).toBe("OJT Intern");
    expect(getRoleDefaultHeadline("mentor")).toBe("OJT Mentor");
    expect(getRoleDefaultHeadline("admin")).toBe("Workspace Admin");
  });
});
