const DEFAULT_DASHBOARD_TZ = "Asia/Jakarta";

export function getDashboardTimeZone() {
  return DEFAULT_DASHBOARD_TZ;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function dtPartsToIsoLocal(parts: { year: number; month: number; day: number; hour: number; minute: number }) {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}T${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function getPartsInTimeZone(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  const parts = fmt.formatToParts(date);
  const map = new Map(parts.map((p) => [p.type, p.value]));
  const year = Number(map.get("year"));
  const month = Number(map.get("month"));
  const day = Number(map.get("day"));
  const hour = Number(map.get("hour"));
  const minute = Number(map.get("minute"));
  const second = Number(map.get("second"));
  return { year, month, day, hour, minute, second };
}

function getTimeZoneOffsetMs(date: Date, timeZone: string) {
  const p = getPartsInTimeZone(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - date.getTime();
}

export function formatDateTimeLocalInTimeZone(input: unknown, timeZone: string = getDashboardTimeZone()): string {
  if (!input) return "";
  const date = input instanceof Date ? input : new Date(String(input));
  if (!Number.isFinite(date.getTime())) return "";
  const p = getPartsInTimeZone(date, timeZone);
  return dtPartsToIsoLocal({ year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute });
}

export function parseDateTimeLocalInTimeZone(value: unknown, timeZone: string = getDashboardTimeZone()): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // If the string has an explicit timezone, trust the built-in parser.
  if (/[zZ]$/.test(trimmed) || /[+\-]\d{2}:\d{2}$/.test(trimmed)) {
    const d = new Date(trimmed);
    return Number.isFinite(d.getTime()) ? d : null;
  }

  const m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] ? Number(m[6]) : 0;
  if (![year, month, day, hour, minute, second].every((n) => Number.isInteger(n))) return null;

  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (!Number.isFinite(utcGuess.getTime())) return null;
  const offset = getTimeZoneOffsetMs(utcGuess, timeZone);
  const corrected = new Date(utcGuess.getTime() - offset);
  return Number.isFinite(corrected.getTime()) ? corrected : null;
}

