import { computeDeskTier } from "@/lib/world/layout";
import type {
  WorldMemberSnapshot,
  WorldShiftStatus,
  WorldWorkspaceStats,
} from "@/lib/world/types";

export function createFallbackWorldMember(userId: string): WorldMemberSnapshot {
  return {
    id: userId,
    fullName: "Intern",
    firstName: "Intern",
    avatarUrl: null,
    headline: "",
    role: "member",
    totalRenderedHours: 0,
    requiredHours: 486,
    percentComplete: 0,
    deskTier: 0,
    shiftStatus: "offline",
    todayTimeIn: null,
    todayTimeOut: null,
    todayBreakMinutes: 60,
    todayDayStatus: "regular",
    todayRenderedHours: 0,
    todaySummary: "",
    loggedDaysCount: 0,
  };
}

export function applyShiftUpdateToMembers(
  members: readonly WorldMemberSnapshot[],
  userId: string,
  update: {
    timeIn: string | null;
    timeOut: string | null;
    breakMinutes: number;
    renderedHours: number;
    summary: string;
  },
): WorldMemberSnapshot[] {
  return members.map((member) => {
    if (member.id !== userId) return member;
    const deltaHours = update.renderedHours - member.todayRenderedHours;
    const totalRenderedHours = Math.max(
      0,
      Number((member.totalRenderedHours + deltaHours).toFixed(2)),
    );
    const percentComplete =
      member.requiredHours > 0
        ? Math.min(100, (totalRenderedHours / member.requiredHours) * 100)
        : 0;
    const shiftStatus: WorldShiftStatus = update.timeIn
      ? update.timeOut
        ? "completed"
        : "clocked_in"
      : "offline";
    const hadLogToday =
      member.todayTimeIn !== null ||
      member.todayTimeOut !== null ||
      member.todayRenderedHours > 0 ||
      member.todaySummary.length > 0;
    const hasLogToday =
      update.timeIn !== null ||
      update.timeOut !== null ||
      update.renderedHours > 0 ||
      update.summary.length > 0;
    const loggedDaysCount = Math.max(
      0,
      member.loggedDaysCount + (hasLogToday ? 1 : 0) - (hadLogToday ? 1 : 0),
    );
    return {
      ...member,
      totalRenderedHours,
      percentComplete,
      deskTier: computeDeskTier(totalRenderedHours, member.requiredHours),
      shiftStatus,
      todayTimeIn: update.timeIn,
      todayTimeOut: update.timeOut,
      todayBreakMinutes: update.breakMinutes,
      todayRenderedHours: update.renderedHours,
      todaySummary: update.summary,
      loggedDaysCount,
    };
  });
}

export function deriveWorldStats(
  baseStats: WorldWorkspaceStats,
  members: readonly WorldMemberSnapshot[],
): WorldWorkspaceStats {
  let totalTeamHours = 0;
  let clockedInTodayCount = 0;
  let completedTodayCount = 0;
  let graduatedCount = 0;
  for (const m of members) {
    totalTeamHours += m.totalRenderedHours;
    if (m.shiftStatus === "clocked_in") clockedInTodayCount += 1;
    else if (m.shiftStatus === "completed") completedTodayCount += 1;
    if (m.percentComplete >= 100) graduatedCount += 1;
  }
  return {
    ...baseStats,
    totalTeamHours: Number(totalTeamHours.toFixed(1)),
    clockedInTodayCount,
    completedTodayCount,
    graduatedCount,
  };
}
