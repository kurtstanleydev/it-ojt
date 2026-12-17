import { isInternTrackedRole } from "@/lib/auth/roles";
import { escapeCsvCell } from "@/lib/media/csv-export";
import { computeOjtPaceProjection } from "@/lib/time";
import type { DailyLogStatus, ProfileRole } from "@/types/database.types";

export interface TeamProgressRow {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  role: ProfileRole;
  ojtStartDate: string | null;
  renderedHours: number;
  requiredHours: number;
  remainingHours: number;
  percentComplete: number;
  isComplete: boolean;
  loggedDaysCount: number;
  loggedToday: boolean;
  todayStatus: DailyLogStatus | null;
  lastLogDate: string | null;
  pendingPhotos: number;
  rejectedPhotos: number;
  approvedPhotos: number;
  weeklyHours: number | null;
  estimatedCompletionDate: string | null;
}

export interface TeamProgressOverview {
  todayManila: string;
  members: TeamProgressRow[];
  loggedTodayCount: number;
  totalPendingPhotos: number;
  averagePercentComplete: number;
}

export function aggregateTeamProgress(params: {
  todayManila: string;
  members: ReadonlyArray<{
    id: string;
    full_name: string;
    avatar_url?: string | null;
    role: ProfileRole;
    ojt_start_date: string | null;
    required_hours: number;
  }>;
  logs: ReadonlyArray<{
    user_id: string;
    log_date: string;
    rendered_hours: number;
    day_status?: DailyLogStatus;
  }>;
  photos: ReadonlyArray<{
    user_id: string;
    status: string;
  }>;
}): TeamProgressOverview {
  const { todayManila, members, logs, photos } = params;

  const logsByUser = new Map<
    string,
    Array<{ log_date: string; rendered_hours: number; day_status?: DailyLogStatus }>
  >();
  for (const log of logs) {
    const list = logsByUser.get(log.user_id) ?? [];
    list.push({
      log_date: log.log_date,
      rendered_hours: Number(log.rendered_hours) || 0,
      day_status: log.day_status,
    });
    logsByUser.set(log.user_id, list);
  }

  const photoStatsByUser = new Map<
    string,
    { pending: number; rejected: number; approved: number }
  >();
  for (const photo of photos) {
    const entry = photoStatsByUser.get(photo.user_id) ?? {
      pending: 0,
      rejected: 0,
      approved: 0,
    };
    if (photo.status === "pending") entry.pending += 1;
    else if (photo.status === "rejected") entry.rejected += 1;
    else if (photo.status === "approved") entry.approved += 1;
    photoStatsByUser.set(photo.user_id, entry);
  }

  const trackedMembers = members.filter((member) =>
    isInternTrackedRole(member.role),
  );

  const rows: TeamProgressRow[] = trackedMembers.map((member) => {
    const userLogs = logsByUser.get(member.id) ?? [];
    const totalRendered =
      Math.round(
        userLogs.reduce((sum, item) => sum + item.rendered_hours, 0) * 100,
      ) / 100;
    const requiredHours = Math.max(0.01, Number(member.required_hours) || 486);
    const remainingHours = Math.max(
      0,
      Math.round((requiredHours - totalRendered) * 100) / 100,
    );
    const percentComplete = Math.min(
      100,
      Math.round((totalRendered / requiredHours) * 1000) / 10,
    );
    const isComplete = totalRendered >= requiredHours;

    let lastLogDate: string | null = null;
    let todayLog: { day_status?: DailyLogStatus } | null = null;
    for (const item of userLogs) {
      if (!lastLogDate || item.log_date > lastLogDate) {
        lastLogDate = item.log_date;
      }
      if (item.log_date === todayManila) {
        todayLog = item;
      }
    }

    const pace = isComplete
      ? null
      : computeOjtPaceProjection({
          loggedDays: userLogs,
          remainingHours,
          todayManila,
        });

    const pStats = photoStatsByUser.get(member.id) ?? {
      pending: 0,
      rejected: 0,
      approved: 0,
    };

    return {
      userId: member.id,
      fullName: member.full_name,
      avatarUrl: member.avatar_url ?? null,
      role: member.role,
      ojtStartDate: member.ojt_start_date,
      renderedHours: totalRendered,
      requiredHours,
      remainingHours,
      percentComplete,
      isComplete,
      loggedDaysCount: userLogs.length,
      loggedToday: Boolean(todayLog),
      todayStatus: todayLog ? (todayLog.day_status ?? "regular") : null,
      lastLogDate,
      pendingPhotos: pStats.pending,
      rejectedPhotos: pStats.rejected,
      approvedPhotos: pStats.approved,
      weeklyHours: pace?.weeklyHours ?? null,
      estimatedCompletionDate: pace?.estimatedCompletionDate ?? null,
    };
  });

  const loggedTodayCount = rows.filter((r) => r.loggedToday).length;
  const totalPendingPhotos = rows.reduce((sum, r) => sum + r.pendingPhotos, 0);
  const averagePercentComplete =
    rows.length > 0
      ? Math.round(
          (rows.reduce((sum, r) => sum + r.percentComplete, 0) / rows.length) *
            10,
        ) / 10
      : 0;

  return {
    todayManila,
    members: rows,
    loggedTodayCount,
    totalPendingPhotos,
    averagePercentComplete,
  };
}

export function buildTeamProgressCsv(overview: TeamProgressOverview): string {
  const headers = [
    "Intern",
    "Role",
    "OJT Start Date",
    "Rendered Hours",
    "Required Hours",
    "Remaining Hours",
    "Progress (%)",
    "Logged Days",
    `Logged Today (${overview.todayManila})`,
    "Last Log Date",
    "Est. Weekly Hours",
    "Est. Completion Date",
    "Approved Photos",
    "Pending Photos",
    "Rejected Photos",
  ];

  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of overview.members) {
    lines.push(
      [
        row.fullName,
        row.role,
        row.ojtStartDate ?? "",
        row.renderedHours.toFixed(2),
        row.requiredHours.toFixed(2),
        row.remainingHours.toFixed(2),
        row.percentComplete.toFixed(1),
        row.loggedDaysCount,
        row.loggedToday ? "Yes" : "No",
        row.lastLogDate ?? "",
        row.weeklyHours !== null ? row.weeklyHours.toFixed(1) : "",
        row.isComplete ? "Complete" : (row.estimatedCompletionDate ?? ""),
        row.approvedPhotos,
        row.pendingPhotos,
        row.rejectedPhotos,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
