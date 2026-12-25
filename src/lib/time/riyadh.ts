export const RIYADH_TIMEZONE = "Asia/Riyadh";

export interface TimeSlot {
  startTime: string; // "HH:mm" in Asia/Riyadh
  endTime: string; // "HH:mm" in Asia/Riyadh
  startsAt: Date; // UTC Date for PostgreSQL timestamptz
  endsAt: Date; // UTC Date for PostgreSQL timestamptz
}

export interface ScheduleWindow {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_ONLY_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Validates "YYYY-MM-DD" format.
 */
export function isValidDateString(dateStr: string): boolean {
  if (!DATE_ONLY_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  return (
    check.getUTCFullYear() === y &&
    check.getUTCMonth() === m - 1 &&
    check.getUTCDate() === d
  );
}

/**
 * Validates "HH:mm" 24-hour format.
 */
export function isValidTimeString(timeStr: string): boolean {
  return TIME_ONLY_REGEX.test(timeStr);
}

/**
 * Converts "HH:mm" to minutes since midnight.
 */
export function timeToMinutes(timeStr: string): number {
  if (!isValidTimeString(timeStr)) {
    throw new Error(`Invalid time format: ${timeStr}`);
  }
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Converts minutes since midnight to "HH:mm".
 */
export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}`;
}

/**
 * Returns dayOfWeek (0 = Sun ... 6 = Sat) for a "YYYY-MM-DD" date in Asia/Riyadh.
 */
export function getRiyadhDayOfWeek(dateStr: string): number {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const noonUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: RIYADH_TIMEZONE,
    weekday: "short",
  }).format(noonUtc);

  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const dayOfWeek = map[weekdayShort];
  if (dayOfWeek === undefined) {
    throw new Error(`Could not determine weekday for ${dateStr}`);
  }
  return dayOfWeek;
}

/**
 * Converts a Riyadh local date ("YYYY-MM-DD") + time ("HH:mm") into a UTC Date.
 * Note: Riyadh is UTC+3 year-round (no DST).
 */
export function riyadhDateTimeToUtc(dateStr: string, timeStr: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const minutes = timeToMinutes(timeStr);
  const [year, month, day] = dateStr.split("-").map(Number);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  // Asia/Riyadh is fixed UTC+03:00
  return new Date(Date.UTC(year, month - 1, day, hours - 3, mins, 0, 0));
}

/**
 * Formats a Date into "YYYY-MM-DD" in Asia/Riyadh.
 */
export function formatRiyadhDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: RIYADH_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date into "HH:mm" in Asia/Riyadh.
 */
export function formatRiyadhTime(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: RIYADH_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

/**
 * Generates discrete appointment slots for a given Riyadh date from matching schedules.
 */
export function generateSlotsForDate(params: {
  dateStr: string;
  slotMinutes: number;
  schedules: ScheduleWindow[];
}): TimeSlot[] {
  const { dateStr, slotMinutes, schedules } = params;

  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
    throw new Error("slotMinutes must be a positive integer");
  }

  const targetDay = getRiyadhDayOfWeek(dateStr);
  const daySchedules = schedules.filter((s) => s.dayOfWeek === targetDay);

  const slots: TimeSlot[] = [];

  for (const schedule of daySchedules) {
    const startMin = timeToMinutes(schedule.startTime);
    const endMin = timeToMinutes(schedule.endTime);

    for (
      let cursor = startMin;
      cursor + slotMinutes <= endMin;
      cursor += slotMinutes
    ) {
      const startTime = minutesToTime(cursor);
      const endTime = minutesToTime(cursor + slotMinutes);

      slots.push({
        startTime,
        endTime,
        startsAt: riyadhDateTimeToUtc(dateStr, startTime),
        endsAt: riyadhDateTimeToUtc(dateStr, endTime),
      });
    }
  }

  // Sort and deduplicate if overlapping schedule rows exist
  slots.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return slots.filter(
    (slot, index, arr) =>
      index === 0 ||
      slot.startsAt.getTime() !== arr[index - 1].startsAt.getTime()
  );
}
