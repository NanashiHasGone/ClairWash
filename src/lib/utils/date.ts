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

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

