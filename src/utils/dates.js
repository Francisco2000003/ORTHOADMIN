import { format, addDays, startOfWeek, isSameDay, parseISO } from "date-fns";

export const fmt = (date, f = "yyyy-MM-dd") => format(date, f);
export const fmtHuman = (date, f = "EEE dd MMM, HH:mm") => format(date, f);

export function weekDays(anchorDate, weekStartsOn = 1) {
  const start = startOfWeek(anchorDate, { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function asDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  return parseISO(value);
}

export function sameDay(a, b) {
  return isSameDay(asDate(a), asDate(b));
}
