import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Booking, PaymentOption } from '@/api/types';
import { ApiError, messageOf } from '@/core/client';
import { clock12, digits, money, plural, stayDates } from '@/core/format';
import { useCountdown } from '@/core/hooks';
import { isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { collectPayment } from '@/features/guest/payment';
import { PriceTable } from '@/features/guest/PriceTable';
import { useStay } from '@/features/guest/stay';
import { LodgePicture } from '@/ui/brand';
import { Button, Card, Chip, Col, Field, Icon, Loaded, Notice, Page, Pill, Row, Section, Sheet, T, TopBar } from '@/ui/kit';
import { ConfirmSheet, useConfig } from '@/ui/shared';
import { color, space } from '@/ui/theme';

function PayChoice({ on, title, text, price, onPress, disabled }: { on: boolean; title: string; text: string; price: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on, disabled }} disabled={disabled} onPress={onPress}>
      <Card pad={14} style={{ borderWidth: 2, borderColor: on ? color.indigo : 'transparent', opacity: disabled ? 0.55 : 1 }}>
        <Row gap={space.m} top><Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} tint={on ? color.indigo : '#A3A9BB'} /><Col grow><T v="strong">{title}</T><T v="small" c={color.slate}>{text}</T></Col><T v="heading">{price}</T></Row>
      </Card>
    </Pressable>
  );
}

export default function Checkout() {
  const router = useRouter();
  const client = useQueryClient();
  const { me } = useSession();
  const { stay } = useStay();
  const params = useLocalSearchParams<{ lodgeId: string; roomTypeId: string }>();
  const lodgeId = Number(params.lodgeId);
  const roomTypeId = Number(params.roomTypeId);
  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState((me?.mobile ?? '').slice(-10));
  const [couponText, setCouponText] = useState('');
  const [coupon, setCoupon] = useState<string | undefined>();
  const [option, setOption] = useState<PaymentOption>('PAY_NOW');
  const [held, setHeld] = useState<Booking | null>(null);
  const [paidUnverified, setPaidUnverified] = useState(false);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [coupons, setCoupons] = useState(false);

  const config = useConfig();
  const lodge = useQuery({ queryKey: ['lodge', lodgeId], queryFn: () => api.guest.lodge(lodgeId) });
  const saved = useQuery({ queryKey: ['guests'], queryFn: api.guest.guests });
  const offers = useQuery({ queryKey: ['offers'], queryFn: api.guest.offers });
  const base = { lodgeId, roomTypeId, checkIn: stay.checkIn, checkOut: stay.checkOut, rooms: stay.rooms, guests: stay.guests, ...(coupon ? { couponCode: coupon } : {}) };
  const quote = useQuery({ queryKey: ['quote', base], queryFn: () => api.guest.quote(base), placeholderData: keepPreviousData, staleTime: 0 });
  const left = useCountdown(held?.holdExpiresAt ? new Date(held.holdExpiresAt).getTime() : null);
  const expired = !!held?.holdExpiresAt && left === 0;

  /** Leaving while a room is held gives the room back, so nobody else is blocked by it. */
  usePreventRemove(!!held && !finished && !expired, ({ repeat }) => {
    setLeaving(() => repeat);
  });

  const release = async (booking: Booking) => {
    await api.guest.cancel(booking.id, 'Payment not completed').catch(() => undefined);
  };
  const finish = (booking: Booking) => {
    setFinished(true);
    setHeld(null);
    for (const key of ['bookings', 'rooms', 'notifications']) void client.invalidateQueries({ queryKey: [key] });
    router.dismissTo('/bookings');
    router.push({ pathname: '/booking/[id]', params: { id: booking.id, fresh: '1' } });
  };
  const step = async (label: string, work: () => Promise<void>) => {
    if (busy) return;
    setBusy(label);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  const pay = async (booking: Booking) => {
    const order = await api.guest.paymentOrder(booking.id);
    const result = await collectPayment(order, { name: name.trim(), phone });
    if (result.kind === 'paid') {
      try {
        finish(await api.guest.verifyPayment({ razorpayOrderId: order.orderId, razorpayPaymentId: result.paymentId, razorpaySignature: result.signature }));
      } catch (e) {
        setPaidUnverified(true);
        if (e instanceof ApiError && !e.noAnswer) setError(e.message);
      }
    } else if (result.kind === 'cancelled') setError('Payment cancelled. Your room is still held, so you can try again.');
    else setError(result.reason);
  };
  const book = (paymentOption: PaymentOption) => step(paymentOption, async () => {
    if (name.trim().length < 2) throw new Error("Enter the main guest's name");
    if (!isMobile(phone)) throw new Error('Enter a valid 10-digit mobile number');
    if (held) await release(held);
    setHeld(null);
    // A coupon the server refused stays visible with its reason, but must not stop the booking.
    const refused = !!quote.data?.couponError;
    const booking = await api.guest.book({ ...base, ...(refused ? { couponCode: undefined } : {}), guestName: name.trim(), guestPhone: phone, paymentOption });
    if (paymentOption === 'PAY_AT_HOTEL') return finish(booking);
    setHeld(booking);
    await pay(booking);
  });
  const recheck = () => step('check', async () => {
    const booking = await api.guest.booking(held?.id!);
    if (booking.status === 'CONFIRMED') finish(booking);
    else setError('The bank has not confirmed the payment yet. Please wait a minute and check again.');
  });

  const q = quote.data;
  const freeHours = config.data?.cancellationSlabs.find((c) => c.refundPct === 100)?.hoursBefore ?? 24;
  const room = lodge.data?.roomTypes.find((r) => r.id === roomTypeId);
  const atHotel = option === 'PAY_AT_HOTEL';
  const total = q ? (atHotel ? q.payAtHotelTotalPaise : q.totalPaise) : 0;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  const footer = paidUnverified ? (
    <Button title="Check my payment" busy={busy === 'check'} onPress={recheck} />
  ) : held && !expired ? (
    <View style={{ gap: space.s }}>
      <Button title={`Pay ${money(held.totalPaise)}`} busy={busy === 'pay'} disabled={!!busy} onPress={() => step('pay', () => pay(held))} />
      {lodge.data?.payAtLodge ? <Button kind="quiet" title="Pay at the hotel instead" busy={busy === 'PAY_AT_HOTEL'} disabled={!!busy} onPress={() => book('PAY_AT_HOTEL')} /> : null}
    </View>
  ) : (
    <Row gap={space.l}>
      <Col grow><T v="heading">{q ? money(total) : ''}</T><T v="label" c={color.slate}>{atHotel ? 'to pay at the hotel' : 'GST included'}</T></Col>
      <Button title={atHotel ? 'Confirm booking' : 'Continue to pay'} busy={!!busy} disabled={!q || quote.isPlaceholderData} onPress={() => { if (expired) setHeld(null); void book(option); }} />
    </Row>
  );

  return (
    <Page header={<TopBar title="Review and pay" onBack={() => router.back()} />} footer={footer} gap={space.xl}>
      {paidUnverified ? <Notice tone="warn" icon="clock-alert-outline">Your payment went through but we could not confirm it yet. Do not pay again. Check again in a minute, or contact support with booking {held?.bookingNo}.</Notice> : null}
      {held && !paidUnverified ? <Notice tone={expired ? 'bad' : 'info'} icon="timer-outline">{expired ? 'The hold on this room has ended. Continue to hold it again.' : `Your room is held for ${clock}. Pay before then to confirm.`}</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle-outline">{error}</Notice> : null}

      <Card pad={0} style={{ overflow: 'hidden' }}>
        <LodgePicture url={lodge.data?.photos[0]?.url} seed={lodgeId} height={110} />
        <View style={{ padding: 14, gap: 2 }}>
          <T v="heading">{lodge.data?.name ?? 'Your stay'}</T>
          <T>{room?.name ?? ''}</T>
          <T v="small" c={color.slate}>{stayDates(stay.checkIn, stay.checkOut)}</T>
          <T v="small" c={color.slate}>{plural(stay.rooms, 'room')}, {plural(stay.guests, 'guest')}</T>
        </View>
      </Card>

      {held ? null : (
        <>
          <Notice tone="info" icon="calendar-check-outline">{lodge.data ? `Check-in from ${clock12(lodge.data.checkInTime)}. ` : ''}Free cancellation up to {freeHours} hours before check-in.</Notice>
          <Section title="Main guest">
            {saved.data?.length ? <Row wrap>{[...(me?.name ? [{ id: 0, name: me.name }] : []), ...saved.data].map((g) => <Chip key={g.id} label={g.name} on={name === g.name} onPress={() => setName(g.name)} />)}</Row> : null}
            <Card style={{ gap: space.m }}>
              <Field label="Full name, as on the ID" value={name} onChange={setName} autoComplete="name" maxLength={80} />
              <Field label="Mobile number" prefix="+91" value={phone} onChange={(v) => setPhone(digits(v, 10))} keyboardType="phone-pad" />
            </Card>
          </Section>

          <Section title="Coupon" action={offers.data?.length ? 'See coupons' : undefined} onAction={() => setCoupons(true)}>
            {q?.couponCode && !q.couponError ? (
              <Card pad={14}><Row><Icon name="ticket-percent-outline" tint={color.green} /><Col grow><T v="strong">{q.couponCode}</T><T v="small" c={color.green}>You save {money(q.couponDiscountPaise)}</T></Col><Button small kind="quiet" title="Remove" onPress={() => { setCoupon(undefined); setCouponText(''); }} /></Row></Card>
            ) : (
              <Row style={{ alignItems: 'flex-end' }}>
                <Field grow label="Coupon code" value={couponText} onChange={(v) => setCouponText(v.toUpperCase())} autoCapitalize="characters" maxLength={30} error={q?.couponError} />
                <Button kind="secondary" title="Apply" disabled={couponText.trim().length < 3} busy={quote.isFetching && !!coupon} onPress={() => setCoupon(couponText.trim())} />
              </Row>
            )}
          </Section>

          <Section title="How would you like to pay?">
            <PayChoice on={!atHotel} title="Pay now" text="UPI, card or net banking. Confirmed at once." price={q ? money(q.totalPaise) : ''} onPress={() => setOption('PAY_NOW')} />
            <PayChoice on={atHotel} disabled={!lodge.data?.payAtLodge} title="Pay at the hotel" text={lodge.data?.payAtLodge ? `Includes a ${q?.payAtHotelFeePct ?? 0}% fee. Our team confirms the booking first.` : 'This lodge takes online payment only.'} price={q ? money(q.payAtHotelTotalPaise) : ''} onPress={() => setOption('PAY_AT_HOTEL')} />
          </Section>
        </>
      )}

      <Section title="Price details">
        <Loaded query={quote}>
          {(p) => (
            <Card><PriceTable quote={p} atHotel={atHotel} /></Card>
          )}
        </Loaded>
        <Row wrap><Pill icon="shield-check-outline" tone="good" label="Payments by Razorpay" /></Row>
      </Section>

      <Sheet open={coupons} title="Coupons" onClose={() => setCoupons(false)}>
        {(offers.data ?? []).map((o) => <Card key={o.code} onPress={() => { setCouponText(o.code); setCoupon(o.code); setCoupons(false); }}><T v="strong" c={color.saffron}>{o.code}</T><T v="small">{o.description}</T></Card>)}
      </Sheet>
      <ConfirmSheet open={!!leaving} danger title="Leave without paying?" text="The room will be released and the booking cancelled." confirm="Leave" busy={busy === 'leave'}
        onClose={() => setLeaving(null)}
        onConfirm={() => step('leave', async () => { if (held && !paidUnverified) await release(held); setFinished(true); const go = leaving; setLeaving(null); go?.(); })} />
    </Page>
  );
}
