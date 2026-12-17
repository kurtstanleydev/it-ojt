export {
  getCurrentManilaTimeHHmm,
  getManilaGreeting,
  getTodayInManila,
  MANILA_UTC_OFFSET,
  parseExifCaptureInstant,
  parseExifCaptureInstantWithSource,
  toManilaDateParts,
  WORKSPACE_TIMEZONE,
  type ExifCaptureInput,
  type ExifCaptureSource,
  type ManilaDateParts,
} from "./manila";

export {
  addCalendarDays,
  calculateRenderedHours,
  calendarDaysBetween,
  computeOjtPaceProjection,
  getIsoWeekBounds,
  getMonthWeekSlices,
  getOjtWeekNumber,
  isValidCalendarDate,
  parseValidCalendarDate,
  parseValidYearMonth,
  type IsoWeekBounds,
  type MonthWeekSlice,
  type OjtPaceProjection,
} from "./ojt-calendar";

export {
  clampReportDateRange,
  isPreOjtDate,
  MAX_REPORT_RANGE_DAYS,
  MAX_UPLOAD_BATCH_SIZE,
  MIN_WORKSPACE_LOG_DATE,
  validateCapturedAtBounds,
  validateLogDateBounds,
  validateShiftTimesAndHours,
  type DateGateFailureCode,
  type DateGateResult,
} from "./date-gates";
