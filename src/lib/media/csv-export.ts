export interface CsvDtrRow {
  date: string;
  authorName?: string;
  ojtWeekLabel: string;
  status?: string;
  timeIn: string;
  timeOut: string;
  breakMinutes: number | null;
  renderedHours: number;
  photoCount: number;
  summary: string;
}

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value);
  // Protect spreadsheet tools (Excel/Sheets) from formula injection while
  // keeping genuine numeric cells untouched.
  const isPureNumber = typeof value === "number";
  const safe =
    !isPureNumber && FORMULA_PREFIX_REGEX.test(raw) ? `'${raw}` : raw;

  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface SharedDayCsvInput {
  date: string;
  photoCount: number;
  logs: ReadonlyArray<{
    user_id: string;
    authorName?: string;
    day_status?: string;
    time_in: string | null;
    time_out: string | null;
    break_minutes: number;
    rendered_hours: number;
    summary: string;
  }>;
  hourBuckets: ReadonlyArray<{
    photos: ReadonlyArray<{ user_id: string; authorName?: string }>;
  }>;
}

export function buildSharedGalleryCsvRows(params: {
  days: readonly SharedDayCsvInput[];
  showAuthorColumn: boolean;
  getWeekLabel: (date: string) => string;
  getStatusLabel: (status?: string) => string;
}): CsvDtrRow[] {
  const { days, showAuthorColumn, getWeekLabel, getStatusLabel } = params;
  const sortedAsc = [...days].sort((a, b) => a.date.localeCompare(b.date));
  return sortedAsc.flatMap<CsvDtrRow>((day) => {
    const ojtWeekLabel = getWeekLabel(day.date);
    const photosByUser = new Map<string, { authorName: string; count: number }>();
    for (const bucket of day.hourBuckets) {
      for (const p of bucket.photos) {
        const existing = photosByUser.get(p.user_id);
        if (existing) existing.count += 1;
        else {
          photosByUser.set(p.user_id, {
            authorName: p.authorName ?? "Intern",
            count: 1,
          });
        }
      }
    }
    if (day.logs.length === 0) {
      if (showAuthorColumn && photosByUser.size > 0) {
        return [...photosByUser.values()].map((entry) => ({
          date: day.date,
          authorName: entry.authorName,
          ojtWeekLabel,
          status: "On-site",
          timeIn: "",
          timeOut: "",
          breakMinutes: null,
          renderedHours: 0,
          photoCount: entry.count,
          summary: "",
        }));
      }
      return [
        {
          date: day.date,
          authorName: showAuthorColumn ? "—" : undefined,
          ojtWeekLabel,
          status: "On-site",
          timeIn: "",
          timeOut: "",
          breakMinutes: null,
          renderedHours: 0,
          photoCount: day.photoCount,
          summary: "",
        },
      ];
    }
    const loggedIds = new Set(day.logs.map((l) => l.user_id));
    const logRows: CsvDtrRow[] = day.logs.map((log, idx) => ({
      date: day.date,
      authorName: log.authorName,
      ojtWeekLabel,
      status: getStatusLabel(log.day_status),
      timeIn: log.time_in ? log.time_in.slice(0, 5) : "",
      timeOut: log.time_out ? log.time_out.slice(0, 5) : "",
      breakMinutes: log.break_minutes,
      renderedHours: Number(log.rendered_hours),
      photoCount: showAuthorColumn
        ? (photosByUser.get(log.user_id)?.count ?? 0)
        : idx === 0
          ? day.photoCount
          : 0,
      summary: log.summary,
    }));
    if (showAuthorColumn) {
      for (const [uid, entry] of photosByUser.entries()) {
        if (loggedIds.has(uid)) continue;
        logRows.push({
          date: day.date,
          authorName: entry.authorName,
          ojtWeekLabel,
          status: "On-site",
          timeIn: "",
          timeOut: "",
          breakMinutes: null,
          renderedHours: 0,
          photoCount: entry.count,
          summary: "",
        });
      }
    }
    return logRows;
  });
}

export function buildDtrCsv(input: {
  rows: readonly CsvDtrRow[];
  includeAuthor: boolean;
  totalHours: number;
  totalPhotos: number;
}): string {
  const { rows, includeAuthor, totalHours, totalPhotos } = input;
  const includeStatus = rows.some((row) => Boolean(row.status));
  const headers = includeAuthor
    ? [
        "Date",
        "Intern",
        "OJT Week",
        ...(includeStatus ? ["Status"] : []),
        "Time In",
        "Time Out",
        "Break (min)",
        "Rendered Hours",
        "Photos",
        "Accomplishments",
      ]
    : [
        "Date",
        "OJT Week",
        ...(includeStatus ? ["Status"] : []),
        "Time In",
        "Time Out",
        "Break (min)",
        "Rendered Hours",
        "Photos",
        "Accomplishments",
      ];

  const lines: string[] = [headers.map(escapeCsvCell).join(",")];

  for (const row of rows) {
    const cells = includeAuthor
      ? [
          row.date,
          row.authorName ?? "",
          row.ojtWeekLabel,
          ...(includeStatus ? [row.status ?? "On-site"] : []),
          row.timeIn,
          row.timeOut,
          row.breakMinutes ?? "",
          row.renderedHours.toFixed(2),
          row.photoCount,
          row.summary,
        ]
      : [
          row.date,
          row.ojtWeekLabel,
          ...(includeStatus ? [row.status ?? "On-site"] : []),
          row.timeIn,
          row.timeOut,
          row.breakMinutes ?? "",
          row.renderedHours.toFixed(2),
          row.photoCount,
          row.summary,
        ];
    lines.push(cells.map(escapeCsvCell).join(","));
  }

  const totalRow = includeAuthor
    ? [
        "TOTAL",
        "",
        "",
        ...(includeStatus ? [""] : []),
        "",
        "",
        "",
        totalHours.toFixed(2),
        totalPhotos,
        `${rows.length} entries`,
      ]
    : [
        "TOTAL",
        "",
        ...(includeStatus ? [""] : []),
        "",
        "",
        "",
        totalHours.toFixed(2),
        totalPhotos,
        `${rows.length} entries`,
      ];
  lines.push(totalRow.map(escapeCsvCell).join(","));

  // Prefix UTF-8 BOM so Microsoft Excel detects UTF-8 automatically.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
