// Dates shared by the build and by the browser. Every comparison uses the day in Italy
// (Europe/Rome), as an ISO string: '2027-01-14' <= '2027-01-15' works as plain text.

/** Today in Italy. In the browser, ?today=2027-01-20 in the address simulates another day;
 *  at build time the same is done with the environment variable TODAY. */
export function todayInRome(override?: string | null): string {
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);

/** "Last day", "1 day left", "9 days left"; empty when it is not close yet. */
export function countdown(today: string, last: string, within = 30): string {
  const n = daysBetween(today, last);
  if (n < 0 || n > within) return '';
  return n === 0 ? 'Last day' : n === 1 ? '1 day left' : `${n} days left`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));

export function formatDate(d: string, short = false): string {
  const [y, m, day] = d.split('-');
  const names = short ? MON : MONTHS;
  if (day) return `${+day} ${names[+m - 1]} ${y}`;
  if (m) return `${names[+m - 1]} ${y}`;
  return y;
}

/** "14–16 October 2026", "30 June – 2 July 2027", "4 September 2024". */
export function formatRange(start: string, end?: string): string {
  if (!end || end === start) return formatDate(start);
  const [y1, m1, d1] = start.split('-');
  const [y2, m2, d2] = end.split('-');
  if (y1 === y2 && m1 === m2) return `${+d1}–${+d2} ${MONTHS[+m1 - 1]} ${y1}`;
  if (y1 === y2) return `${+d1} ${MONTHS[+m1 - 1]} – ${+d2} ${MONTHS[+m2 - 1]} ${y1}`;
  return `${formatDate(start)} – ${formatDate(end)}`;
}
