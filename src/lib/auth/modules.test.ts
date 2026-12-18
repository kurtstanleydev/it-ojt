import { describe, expect, it } from "vitest";
import {
  checkProfileCompleteness,
  getDefaultLandingPath,
  getEffectiveModules,
  hasModuleAccess,
  isOjtTrackedUser,
} from "@/lib/auth/modules";

describe("workspace module access & profile completeness", () => {
  it("grants role defaults when enabled_modules is null", () => {
    expect(hasModuleAccess("member", null, "timeline")).toBe(true);
    expect(hasModuleAccess("member", null, "world")).toBe(true);
    expect(hasModuleAccess("member", null, "review")).toBe(false);
    expect(hasModuleAccess("mentor", null, "review")).toBe(true);
    expect(hasModuleAccess("admin", null, "review")).toBe(true);
  });

  it("restricts World-only guest users and routes them to /world", () => {
    const modules = ["world"];
    expect(hasModuleAccess("member", modules, "world")).toBe(true);
    expect(hasModuleAccess("member", modules, "timeline")).toBe(false);
    expect(hasModuleAccess("member", modules, "feed")).toBe(false);
    expect(getDefaultLandingPath("member", modules)).toBe("/world");
    expect(isOjtTrackedUser("member", modules)).toBe(false);
  });

  it("prevents non-reviewers from gaining review access via enabled_modules", () => {
    const allowed = getEffectiveModules("member", ["review", "world"]);
    expect(allowed.has("review")).toBe(false);
    expect(allowed.has("world")).toBe(true);
  });

  it("requires intern practicum fields (excluding adviser) only for OJT-tracked users", () => {
    const incompleteIntern = checkProfileCompleteness({
      role: "member",
      enabled_modules: null,
      full_name: "Juan Dela Cruz",
      ojt_start_date: null,
      required_hours: 486,
      school_name: "",
      program_section: "",
      student_id: "",
    });
    expect(incompleteIntern.complete).toBe(false);
    expect(incompleteIntern.missing).toEqual([
      "OJT start date",
      "School",
      "Program / Section",
      "Student ID",
    ]);

    const completeIntern = checkProfileCompleteness({
      role: "member",
      enabled_modules: null,
      full_name: "Juan Dela Cruz",
      ojt_start_date: "2026-12-01",
      required_hours: 486,
      school_name: "NCST",
      program_section: "BSIT 4A",
      student_id: "2022-00123",
    });
    expect(completeIntern.complete).toBe(true);

    const worldOnlyGuest = checkProfileCompleteness({
      role: "member",
      enabled_modules: ["world"],
      full_name: "Guest Player",
      ojt_start_date: null,
      required_hours: 486,
      school_name: "",
      program_section: "",
      student_id: "",
    });
    expect(worldOnlyGuest.complete).toBe(true);
    expect(worldOnlyGuest.requiresOjtFields).toBe(false);

    const mentor = checkProfileCompleteness({
      role: "mentor",
      enabled_modules: null,
      full_name: "Sir Alex",
    });
    expect(mentor.complete).toBe(true);
    expect(mentor.requiresOjtFields).toBe(false);
  });
});
