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
