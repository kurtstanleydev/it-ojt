import { describe, expect, it } from "vitest";
import {
  aggregateTeamProgress,
  buildTeamProgressCsv,
} from "@/lib/workspace/team-progress-csv";

describe("aggregateTeamProgress & CSV export", () => {
  it("computes per-member totals, logged-today status, photo counts, and pace projections", () => {
    const overview = aggregateTeamProgress({
      todayManila: "2026-12-11",
      members: [
        {
          id: "u1",
          full_name: "Ana Santos",
          role: "member",
          ojt_start_date: "2026-12-07",
          required_hours: 100,
        },
        {
          id: "u2",
          full_name: "=EvilName",
          role: "admin",
          ojt_start_date: "2026-12-07",
          required_hours: 50,
        },
      ],
      logs: [
        { user_id: "u1", log_date: "2026-12-07", rendered_hours: 8 },
        { user_id: "u1", log_date: "2026-12-08", rendered_hours: 8 },
        { user_id: "u1", log_date: "2026-12-11", rendered_hours: 8, day_status: "wfh" },
        { user_id: "u2", log_date: "2026-12-07", rendered_hours: 50 },
      ],
      photos: [
        { user_id: "u1", status: "pending" },
        { user_id: "u1", status: "pending" },
        { user_id: "u1", status: "rejected" },
        { user_id: "u2", status: "approved" },
      ],
    });

    expect(overview.loggedTodayCount).toBe(1);
    expect(overview.totalPendingPhotos).toBe(2);

    const ana = overview.members.find((m) => m.userId === "u1")!;
    expect(ana.renderedHours).toBe(24);
    expect(ana.remainingHours).toBe(76);
    expect(ana.loggedToday).toBe(true);
    expect(ana.todayStatus).toBe("wfh");
    expect(ana.pendingPhotos).toBe(2);
    expect(ana.rejectedPhotos).toBe(1);
    expect(ana.estimatedCompletionDate).not.toBeNull();

    const adminRow = overview.members.find((m) => m.userId === "u2")!;
    expect(adminRow.isComplete).toBe(true);
    expect(adminRow.loggedToday).toBe(false);

    const csv = buildTeamProgressCsv(overview);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=EvilName");
    expect(csv).toContain("Complete");
  });

  it("excludes mentor staff profiles from intern OJT hour progress & averages", () => {
    const overview = aggregateTeamProgress({
      todayManila: "2026-12-11",
      members: [
        {
          id: "u1",
          full_name: "Ana Santos",
          role: "member",
          ojt_start_date: "2026-12-07",
          required_hours: 100,
        },
        {
          id: "u3",
          full_name: "Engr. Marco Reyes",
          role: "mentor",
          ojt_start_date: null,
          required_hours: 486,
        },
      ],
      logs: [{ user_id: "u1", log_date: "2026-12-11", rendered_hours: 50 }],
      photos: [],
    });

    expect(overview.members).toHaveLength(1);
    expect(overview.members[0]?.userId).toBe("u1");
    expect(overview.averagePercentComplete).toBe(50);
    expect(overview.loggedTodayCount).toBe(1);
  });
});
