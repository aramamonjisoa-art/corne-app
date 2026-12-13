/**
 * Small French formatting helpers shared by the screens: dates, ratings,
 * greetings. Corne writes in lower case, with a warm "tu".
 */

const MONTHS_SHORT = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];
export const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Local date as YYYY-MM-DD, the format of Postgres `date` columns. */
export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses a YYYY-MM-DD date as a local date (not UTC midnight). */
export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** "14 oct." */
export function shortDate(value: string | Date): string {
  const date = typeof value === 'string' ? parseISODate(value) : value;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

/** Whole days between two YYYY-MM-DD dates, counting both ends. */
export function daysBetween(from: string, to: string): number {
  const ms = parseISODate(to).getTime() - parseISODate(from).getTime();
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

/** "hier", "aujourd'hui", "il y a 3 jours", or a short date. */
export function relativeDay(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const today = parseISODate(toISODate());
  const day = parseISODate(toISODate(date));
  const diff = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (diff <= 0) return "aujourd'hui";
  if (diff === 1) return 'hier';
  if (diff < 7) return `il y a ${diff} jours`;
  return shortDate(date);
}

/** Rating stored as quarter stars (0 to 20) → "4,25". */
export function formatRating(rating: number): string {
  const value = rating / 4;
  return String(Number(value.toFixed(2))).replace('.', ',');
}

/** 11482 → "11 482" */
export function formatNumber(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** 52 → "52 min", 125 → "2 h 05" */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Stopwatch display: "52:14" or "1:02:09". */
export function formatStopwatch(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Greeting and prompt for the home screen, by time of day. */
export function greetingFor(date: Date = new Date()): { hello: string; prompt: string } {
  const h = date.getHours();
  if (h >= 5 && h < 11) return { hello: 'bonjour', prompt: 'un chapitre avec le café ?' };
  if (h >= 11 && h < 14) return { hello: 'salut', prompt: 'une pause lecture ?' };
  if (h >= 14 && h < 18) return { hello: 'bon après-midi', prompt: 'quelques pages ?' };
  if (h >= 18 && h < 23) return { hello: 'bonsoir', prompt: 'on reprend la lecture ?' };
  return { hello: 'encore debout ?', prompt: 'juste un dernier chapitre…' };
}

/** "1 livre", "34 livres" */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

/** Day of the year (1-based) and number of days in that year. */
export function yearProgress(date: Date = new Date()): { day: number; days: number } {
  const start = new Date(date.getFullYear(), 0, 1);
  const next = new Date(date.getFullYear() + 1, 0, 1);
  const day = Math.floor((date.getTime() - start.getTime()) / 86_400_000) + 1;
  const days = Math.round((next.getTime() - start.getTime()) / 86_400_000);
  return { day, days };
}
