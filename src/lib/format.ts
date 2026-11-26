import { hhmm, weekdayShort } from "./dates";

type SlotLike = { weekday: number; start_time: string };

/** Link per avviare la chiamata. */
export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Link che apre Google Maps già in modalità navigazione verso l'indirizzo. */
export function mapsHref(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function fullName(p: { first_name: string; last_name: string }): string {
  return `${p.first_name} ${p.last_name}`;
}

/**
 * Riassunto leggibile degli orari fissi:
 * "lun, mer, ven alle 10:00" se l'orario è lo stesso,
 * "lun 9:00, gio 15:00" se cambia.
 */
export function scheduleSummary(slots: SlotLike[]): string {
  if (slots.length === 0) return "Nessun giorno fisso";
  const sorted = [...slots].sort(
    (a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
  );
  const times = new Set(sorted.map((s) => hhmm(s.start_time)));
  if (times.size === 1) {
    return `${sorted.map((s) => weekdayShort(s.weekday)).join(", ")} alle ${hhmm(sorted[0].start_time)}`;
  }
  return sorted.map((s) => `${weekdayShort(s.weekday)} ${hhmm(s.start_time)}`).join(", ");
}

export function sessionsPerWeek(count: number): string {
  return count === 1 ? "1 seduta a settimana" : `${count} sedute a settimana`;
}

/** Per la ricerca: minuscole e senza accenti ("Nicolò" trova "nicolo"). */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
