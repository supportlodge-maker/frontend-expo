import type { Booking } from '../api/types';
import type { Tone } from '../ui/theme';
import { dayMonth, plural } from './format';

const STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: 'Awaiting payment', tone: 'warn' },
  PENDING_ADMIN: { label: 'Awaiting confirmation', tone: 'warn' },
  CONFIRMED: { label: 'Confirmed', tone: 'good' },
  REJECTED: { label: 'Rejected by lodge', tone: 'bad' },
  CHECKED_IN: { label: 'Checked in', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'bad' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  NO_SHOW: { label: 'No-show', tone: 'bad' },
};
export function bookingStatus(b: Pick<Booking, 'status' | 'needsAcceptance'>): { label: string; tone: Tone } {
  if (b.status === 'CONFIRMED' && b.needsAcceptance) return { label: 'Waiting for the lodge', tone: 'warn' };
  return STATUS[b.status] ?? { label: b.status, tone: 'neutral' };
}

const PAYMENT: Record<string, string> = {
  PENDING: 'Payment pending', PAID: 'Paid online', PAY_AT_HOTEL: 'Pay at the hotel', PAID_AT_HOTEL: 'Paid at the hotel',
  REFUNDED: 'Refunded', PARTIALLY_REFUNDED: 'Partly refunded', REFUND_INITIATED: 'Refund started', FAILED: 'Payment failed',
};
export const paymentLabel = (status: string) => PAYMENT[status] ?? status.replace(/_/g, ' ').toLowerCase();

export type GuestTab = 'upcoming' | 'completed' | 'cancelled';
export function guestTab(b: Pick<Booking, 'status'>): GuestTab {
  if (['COMPLETED', 'NO_SHOW'].includes(b.status)) return 'completed';
  if (['CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status)) return 'cancelled';
  return 'upcoming';
}
export const canCancel = (b: Pick<Booking, 'status'>) => ['PENDING_PAYMENT', 'PENDING_ADMIN', 'CONFIRMED'].includes(b.status);
export const hasInvoice = (b: Pick<Booking, 'status'>) => ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status);

export type StepState = 'done' | 'now' | 'next' | 'bad';
/** Where a booking stands, as the steps a guest goes through. */
export function bookingSteps(b: Pick<Booking, 'status' | 'needsAcceptance' | 'paymentOption' | 'refundPaise'>): { label: string; state: StepState }[] {
  const line = (labels: string[], at: number) => labels.map((label, i) => ({ label, state: (i < at ? 'done' : i === at ? 'now' : 'next') as StepState }));
  if (b.status === 'CANCELLED' || b.status === 'REJECTED') {
    return [{ label: 'Booked', state: 'done' }, { label: b.status === 'CANCELLED' ? 'Cancelled' : 'Rejected by the lodge', state: 'bad' }, ...(b.refundPaise > 0 ? [{ label: 'Refund started', state: 'now' as StepState }] : [])];
  }
  if (b.status === 'EXPIRED' || b.status === 'NO_SHOW') return [];
  const at = { PENDING_PAYMENT: 0, PENDING_ADMIN: 1, CONFIRMED: b.needsAcceptance ? 1 : 1.5, CHECKED_IN: 2.5, COMPLETED: 4 }[b.status] ?? 0;
  return line([b.paymentOption === 'PAY_NOW' ? 'Paid' : 'Booked', 'Confirmed', 'Checked in', 'Stay completed'], at);
}

/** Opens the event form of Google Calendar with the stay filled in. */
export function calendarLink(b: Pick<Booking, 'lodgeName' | 'bookingNo' | 'checkIn' | 'checkOut' | 'roomTypeName'>): string {
  const day = (iso: string) => iso.replace(/-/g, '');
  const text = encodeURIComponent(`Stay at ${b.lodgeName ?? 'the lodge'}`);
  const details = encodeURIComponent(`Booking ${b.bookingNo}, ${b.roomTypeName}. Carry a photo ID.`);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${day(b.checkIn)}/${day(b.checkOut)}&details=${details}`;
}
export const tripText = (b: Pick<Booking, 'lodgeName' | 'bookingNo' | 'checkIn' | 'checkOut' | 'nights' | 'roomTypeName'>) =>
  `Our stay at ${b.lodgeName ?? 'the lodge'}: ${dayMonth(b.checkIn)} to ${dayMonth(b.checkOut)}, ${plural(b.nights, 'night')}, ${b.roomTypeName}. Booking ${b.bookingNo} on Kailash Stays.`;

export type OwnerTab = 'today' | 'upcoming' | 'past';
/** Same split as the Kotlin partner app: live stays around today, later arrivals, and everything else. */
export function ownerTab(b: Pick<Booking, 'status' | 'checkIn' | 'checkOut'>, day: string): OwnerTab {
  const live = ['CONFIRMED', 'CHECKED_IN', 'PENDING_PAYMENT'].includes(b.status);
  // A guest who stays past the check-out day is still in the house until reception checks them out.
  if (b.status === 'CHECKED_IN') return 'today';
  if (live && b.checkIn <= day && b.checkOut >= day) return 'today';
  if (['CONFIRMED', 'PENDING_PAYMENT'].includes(b.status) && b.checkIn > day) return 'upcoming';
  return 'past';
}
