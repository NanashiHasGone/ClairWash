const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface JakartaDateParts {
  year: number;
  month: number;
  day: number;
}

export function nowIso(date: Date = new Date()): string {
  return date.toISOString();
}

export function jakartaParts(date: Date): JakartaDateParts {
  const shifted = new Date(date.getTime() + JAKARTA_OFFSET_MS);

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function jakartaIso(
  parts: JakartaDateParts,
  dayOffset = 0,
  hour = 0,
  minute = 0,
): string {
  const timestamp = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day + dayOffset,
    hour - 7,
    minute,
  );

  return new Date(timestamp).toISOString();
}

export function jakartaClock(date: Date | string): { hour: number; minute: number } {
  const value = typeof date === "string" ? new Date(date) : date;
  const shifted = new Date(value.getTime() + JAKARTA_OFFSET_MS);

  return {
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

export function parseJakartaDateTimeInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const [year, month, day, hour, minute] = match.slice(1).map(Number);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const parts = { year, month, day };
  const iso = jakartaIso(parts, 0, hour, minute);
  const parsedParts = jakartaParts(new Date(iso));

  if (
    parsedParts.year !== year ||
    parsedParts.month !== month ||
    parsedParts.day !== day
  ) {
    return null;
  }

  return iso;
}

export function formatJakartaDateTimeInput(
  date: Date,
  dayOffset = 0,
  hour = 0,
  minute = 0,
): string {
  const target = new Date(
    date.getTime() + dayOffset * 24 * 60 * 60 * 1000,
  );
  const parts = jakartaParts(target);

  return `${parts.year}-${padNumber(parts.month)}-${padNumber(parts.day)}T${padNumber(hour)}:${padNumber(minute)}`;
}

function padNumber(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

