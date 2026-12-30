import { addDays, daysBetween } from './format';

export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v);
export const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
export const isPincode = (v: string) => /^[1-9]\d{5}$/.test(v);
export const isIfsc = (v: string) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v);
export const isAccountNo = (v: string) => /^\d{9,18}$/.test(v);
export const isUpi = (v: string) => /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(v);
/** A key id that Razorpay issued. The backend's stand-in payment provider sends "rzp_test_fake". */
export const isRazorpayKey = (v: string) => /^rzp_(test|live)_[A-Za-z0-9]{10,}$/.test(v);

export const MAX_ROOMS = 5;

export interface LodgeDraft {
  name: string;
  cityId: number;
  area: string;
  phone: string;
  description: string;
}
export function lodgeDraftProblem(d: LodgeDraft): string | null {
  const name = d.name.trim().length;
  const area = d.area.trim().length;
  if (name < 3 || name > 120) return 'Lodge name must be 3 to 120 characters';
  if (d.cityId <= 0) return 'Choose the city';
  if (area < 2 || area > 80) return 'Enter the area or locality (2 to 80 characters)';
  if (!isMobile(d.phone.trim())) return 'Enter a valid 10-digit mobile number';
  if (d.description.length > 3000) return 'Description is too long (3000 characters at most)';
  return null;
}

export function bankProblem(d: { holder: string; accountNo: string; ifsc: string; upi: string }): string | null {
  if (d.holder.trim().length < 2) return "Enter the account holder's name";
  if (!d.accountNo && !d.upi) return 'Enter a bank account or a UPI ID';
  if (d.accountNo && !isAccountNo(d.accountNo)) return 'The account number must be 9 to 18 digits';
  if (d.accountNo && !isIfsc(d.ifsc)) return 'Enter the 11-character IFSC, like HDFC0001234';
  if (d.upi && !isUpi(d.upi)) return 'Enter a valid UPI ID, like name@bank';
  return null;
}

export interface SubmitCheck {
  photos: number;
  locationStatus: string;
  address: string;
  roomTypes: number;
}
export const MIN_LODGE_PHOTOS = 3;
export const MAX_ROOM_PHOTOS = 10;
export const MAX_LODGE_PHOTOS = 40;
export function submitChecks(l: SubmitCheck): { label: string; ok: boolean }[] {
  return [
    { label: `At least ${MIN_LODGE_PHOTOS} photos`, ok: l.photos >= MIN_LODGE_PHOTOS },
    { label: 'Location pin saved', ok: l.locationStatus !== 'NOT_SET' && l.locationStatus !== '' },
    { label: 'Full address', ok: l.address.trim().length > 0 },
    { label: 'At least one room type', ok: l.roomTypes > 0 },
  ];
}
/** Only drafts and rejected lodges can be sent for approval. */
export const canSubmit = (status: string) => ['DRAFT', 'REJECTED'].includes(status);

export function rangeProblem(from: string, to: string, maxDays = 366): string | null {
  const days = daysBetween(from, to);
  if (days < 0) return 'The end date must be on or after the start date';
  if (days > maxDays) return 'Choose a range of a year or less';
  return null;
}

/** Blocks overlapping the range are removed; what they covered outside it is blocked again. */
export function leftoverBlocks(
  block: { from: string; toExclusive: string },
  range: { from: string; toExclusive: string },
  today: string,
): { from: string; toExclusive: string }[] {
  const start = block.from > today ? block.from : today;
  return [
    { from: start, toExclusive: range.from },
    { from: range.toExclusive, toExclusive: block.toExclusive },
  ].filter((r) => r.from < r.toExclusive);
}

/** Distance in metres, used to warn when a pin moved far from the city. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export type UpdateKind = 'none' | 'optional' | 'required';
const compareVersions = (a: string, b: string) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};
export function updateKind(
  current: string,
  c: { minAppVersion: string; latestAppVersion: string; forceUpdate: boolean; appUpdateUrl: string },
): UpdateKind {
  const newer = !!c.latestAppVersion && compareVersions(c.latestAppVersion, current) > 0;
  if (c.minAppVersion && compareVersions(c.minAppVersion, current) > 0) return 'required';
  if (newer && c.forceUpdate) return 'required';
  return newer && c.appUpdateUrl ? 'optional' : 'none';
}

/** A price raised by a percentage, in whole rupees. */
export const raised = (paise: number, pct: number) => Math.round((paise * (100 + pct)) / 10_000) * 100;

/** Accepts the whole invitation link or only the code at its end. */
export const inviteToken = (text: string) => text.trim().split(/[?#]/)[0]!.replace(/\/+$/, '').split('/').pop() ?? '';

/** The backend reports only nights that were ever booked or changed. The others were empty, and must count as empty. */
export function fillNights(rows: { date: string; roomsTotal: number; roomsBooked: number }[], from: string, to: string, rooms: number) {
  const known = new Map(rows.map((r) => [r.date, r]));
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) => {
    const date = addDays(from, i);
    const roomsTotal = Number(known.get(date)?.roomsTotal ?? rooms);
    const roomsBooked = Number(known.get(date)?.roomsBooked ?? 0);
    return { date, roomsTotal, roomsBooked, occupancyPct: roomsTotal ? (100 * roomsBooked) / roomsTotal : 0 };
  });
}

export interface Nights { from: string; to: string }
/** Tapping nights in the price calendar: a later or earlier night stretches the selection, one inside it ends it there. */
export function pickNight(chosen: Nights | null, day: string): Nights | null {
  if (!chosen) return { from: day, to: day };
  if (chosen.from === chosen.to && day === chosen.from) return null;
  return day < chosen.from ? { from: day, to: chosen.to } : { from: chosen.from, to: day };
}

/** Prices the server accepts, for a night before GST. */
export const priceInRange = (paise: number | null): paise is number => paise !== null && paise >= 10_000 && paise <= 10_000_000;
