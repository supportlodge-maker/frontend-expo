/** Money is integer paise and dates are YYYY-MM-DD strings, the same as the backend. */

export function groupIndian(value: number): string {
  const sign = value < 0 ? '−' : '';
  const digits = Math.abs(Math.trunc(value)).toString();
  if (digits.length <= 3) return sign + digits;
  const last = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}${rest},${last}`;
}

/** ₹1,499 or ₹1,499.50: paise appear only when there are some. */
export function money(paise: number | null | undefined): string {
  const value = Math.round(paise ?? 0);
  const rupees = Math.trunc(Math.abs(value) / 100);
  const rest = Math.abs(value) % 100;
  return `${value < 0 ? '−' : ''}₹${groupIndian(rupees)}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

export function moneyRounded(paise: number | null | undefined): string {
  return money(Math.round((paise ?? 0) / 100) * 100);
}

/** ₹2.4 L style figures for dashboards. */
export function moneyCompact(paise: number | null | undefined): string {
  const rupees = (paise ?? 0) / 100;
  const abs = Math.abs(rupees);
  const short = (n: number, unit: string) => `₹${n.toFixed(n >= 100 ? 0 : 1).replace(/\.0$/, '')} ${unit}`;
  if (abs >= 1e7) return short(rupees / 1e7, 'Cr');
  if (abs >= 1e5) return short(rupees / 1e5, 'L');
  return moneyRounded(paise);
}

/** Rupees typed by a person, as paise. Null when it is not an amount above zero with at most two decimals. */
export function parseRupees(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole = '0', part = ''] = clean.split('.');
  const paise = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  return paise > 0 && Number.isSafeInteger(paise) ? paise : null;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export const today = () => toIso(new Date());

/** Day arithmetic runs in UTC, so a clock change can never skip or repeat a night. */
const utc = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUtc = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export function addDays(iso: string, days: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUtc(d);
}
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);
}
export function weekday(iso: string): number {
  return utc(iso).getUTCDay();
}
export function firstOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}
export function addMonths(iso: string, months: number): string {
  const d = utc(firstOfMonth(iso));
  d.setUTCMonth(d.getUTCMonth() + months);
  return fromUtc(d);
}
export function daysInMonth(iso: string): number {
  return daysBetween(firstOfMonth(iso), addMonths(iso, 1));
}
export function monthTitle(iso: string): string {
  const d = utc(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
/** 5 Jan */
export function dayMonth(iso: string): string {
  const d = utc(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]!.slice(0, 3)}`;
}
/** Tue, 5 Jan */
export function dayLabel(iso: string): string {
  return `${DAYS[weekday(iso)]}, ${dayMonth(iso)}`;
}
export function longDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return `${dayMonth(iso)} ${iso.slice(0, 4)}`;
}
export function stayDates(checkIn: string, checkOut: string): string {
  return `${dayMonth(checkIn)} – ${dayMonth(checkOut)} · ${plural(daysBetween(checkIn, checkOut), 'night')}`;
}
/** A server timestamp in the phone's own time. */
export function dateTime(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.replace('T', ' ').slice(0, 16);
  const hour = d.getHours();
  return `${dayMonth(toIso(d))}, ${hour % 12 || 12}:${pad(d.getMinutes())} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** 14:00 becomes 2 PM. */
export function clock12(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

export function plural(count: number, one: string, many = one.endsWith('y') && !/[aeiou]y$/.test(one) ? `${one.slice(0, -1)}ies` : `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** PENDING_APPROVAL becomes "Pending approval". */
export function words(code: string | null | undefined): string {
  if (!code) return '';
  const text = code.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';
export const digits = (text: string, max: number) => text.replace(/\D/g, '').slice(0, max);
