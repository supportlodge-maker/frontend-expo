import { Platform } from 'react-native';

import type { PaymentOrder } from '../../api/types';
import { isRazorpayKey } from '../../core/rules';

export type PaymentResult =
  | { kind: 'paid'; paymentId: string; signature: string }
  | { kind: 'cancelled' }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'failed'; reason: string };

/** Opens Razorpay's payment sheet. The key comes from the backend with each order, so the app holds none. */
export async function collectPayment(order: PaymentOrder, guest: { name: string; phone: string }): Promise<PaymentResult> {
  if (!isRazorpayKey(order.keyId)) return { kind: 'unavailable', reason: 'Online payment is not switched on yet. Choose pay at the hotel, or try again later.' };
  if (Platform.OS === 'web') return { kind: 'unavailable', reason: 'Online payment works in the phone app only.' };
  try {
    const { default: Razorpay } = await import('react-native-razorpay');
    const paid = await Razorpay.open({
      key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency || 'INR',
      name: order.name || 'Kailash Stays', description: order.description || `Booking ${order.bookingNo}`,
      prefill: { name: guest.name, contact: guest.phone }, theme: { color: '#1B2A6B' },
    });
    return { kind: 'paid', paymentId: paid.razorpay_payment_id, signature: paid.razorpay_signature };
  } catch (error) {
    const e = error as { code?: number | string; description?: string; message?: string };
    if (e.code === 0 || e.code === 2 || /cancel/i.test(e.description ?? '')) return { kind: 'cancelled' };
    if (/null|undefined|not found|could not be found/i.test(e.message ?? '') && e.code === undefined) {
      return { kind: 'unavailable', reason: 'Online payment needs the installed Kailash Stays app. It does not run in Expo Go.' };
    }
    return { kind: 'failed', reason: 'The payment did not go through. You have not been charged for a failed payment. Try again.' };
  }
}
