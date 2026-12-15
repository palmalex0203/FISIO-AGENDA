/**
 * Date e orari. Le date del database sono stringhe "YYYY-MM-DD" senza fuso:
 * le trattiamo come giorni di calendario, e "oggi" è sempre oggi in Italia
 * (anche quando il server Vercel gira in un altro fuso).
 */

import type { Weekday } from "./types";

const TZ = "Europe/Rome";

/** Oggi in Italia, come "YYYY-MM-DD". */
export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Mezzogiorno UTC del giorno: nessun cambio d'ora può spostarlo al giorno prima o dopo. */
function toUTCNoon(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = toUTCNoon(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Giorni da `from` a `to` (negativo se `to` è prima). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUTCNoon(to).getTime() - toUTCNoon(from).getTime()) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  const d = toUTCNoon(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 1 = lunedì … 7 = domenica. */
export function weekdayOf(iso: string): Weekday {
  const js = toUTCNoon(iso).getUTCDay(); // 0 = domenica
  return (js === 0 ? 7 : js) as Weekday;
}

const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("it-IT", { ...options, timeZone: "UTC" });

const longFmt = fmt({ weekday: "long", day: "numeric", month: "long" });
const mediumFmt = fmt({ day: "numeric", month: "long", year: "numeric" });

/** "giovedì 26 novembre" */
export function formatDateLong(iso: string): string {
  return longFmt.format(toUTCNoon(iso));
}

/** "26 novembre 2026" */
export function formatDateMedium(iso: string): string {
  return mediumFmt.format(toUTCNoon(iso));
}

/** Il lunedì della settimana che contiene il giorno. */
export function mondayOf(iso: string): string {
  return addDays(iso, 1 - weekdayOf(iso));
}

const dayMonthFmt = fmt({ day: "numeric", month: "long" });
const dayFmt = fmt({ day: "numeric" });

/** "23 – 29 novembre" oppure "30 novembre – 6 dicembre" */
export function formatWeekRange(monday: string): string {
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  const start = (sameMonth ? dayFmt : dayMonthFmt).format(toUTCNoon(monday));
  return `${start} – ${dayMonthFmt.format(toUTCNoon(sunday))}`;
}

/** "oggi", "domani", "fra 5 giorni", "ieri", "3 giorni fa" rispetto a `today`. */
export function relativeDay(iso: string, today: string): string {
  const days = daysBetween(today, iso);
  if (days === 0) return "oggi";
  if (days === 1) return "domani";
  if (days === -1) return "ieri";
  return days > 0 ? `fra ${days} giorni` : `${-days} giorni fa`;
}

const shortMonthFmt = fmt({ month: "short" });

/** { day: "28", month: "nov" } per i riquadri con la data. */
export function dateParts(iso: string): { day: string; month: string } {
  const d = toUTCNoon(iso);
  return { day: String(d.getUTCDate()), month: shortMonthFmt.format(d).replace(".", "") };
}

/** Anni compiuti alla data `today`. */
export function ageOn(birth: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4));
  return today.slice(5) < birth.slice(5) ? years - 1 : years;
}

/** "10:00:00" → "10:00" */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}

export const WEEKDAYS: { n: Weekday; short: string; long: string }[] = [
  { n: 1, short: "lun", long: "lunedì" },
  { n: 2, short: "mar", long: "martedì" },
  { n: 3, short: "mer", long: "mercoledì" },
  { n: 4, short: "gio", long: "giovedì" },
  { n: 5, short: "ven", long: "venerdì" },
  { n: 6, short: "sab", long: "sabato" },
  { n: 7, short: "dom", long: "domenica" },
];

export const weekdayShort = (n: number) => WEEKDAYS[n - 1]?.short ?? "?";
export const weekdayLong = (n: number) => WEEKDAYS[n - 1]?.long ?? "?";

const monthFmt = fmt({ month: "long", year: "numeric" });

/** "dicembre 2026" */
export function formatMonth(iso: string): string {
  return monthFmt.format(toUTCNoon(`${iso.slice(0, 7)}-01`));
}

/** Primo e ultimo giorno del mese che contiene il giorno. */
export function monthRange(iso: string): { from: string; to: string } {
  const from = `${iso.slice(0, 7)}-01`;
  const next = toUTCNoon(from);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { from, to: addDays(next.toISOString().slice(0, 10), -1) };
}

/** Il primo giorno del mese spostato di `months` (anche negativo). */
export function addMonths(iso: string, months: number): string {
  const d = toUTCNoon(`${iso.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
