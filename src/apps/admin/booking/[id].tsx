import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { bookingStatus, bookingSteps, canCancel, paymentLabel } from '@/core/booking';
import { dateTime, dayLabel, money, parseRupees, plural, words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Col, Divider, Field, InfoRow, Loaded, Notice, Pill, Row, Section, Sheet, T, Timeline } from '@/ui/kit';
import { ConfirmSheet, ReasonSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function BookingDetail() {
  const router = useRouter();
  const allowed = useAllowed();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const booking = useQuery({ queryKey: ['booking', id], queryFn: () => api.admin.booking(id), enabled: allowed('BOOKING_MANAGE') });
  const [ask, setAsk] = useState<'cancel' | 'refund' | 'forward' | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const close = () => setAsk(null);
  const refresh = ['booking', 'bookings', 'queue', 'refunds', 'kpis'];
  const cancel = useAction((why: string) => api.admin.cancelBooking(id, why), { inline: true, refresh, done: 'Booking cancelled', onDone: close });
  const forward = useAction(() => api.admin.forwardBooking(id), { inline: true, refresh, done: 'Sent to the lodge', onDone: close });
  const paise = parseRupees(amount);
  const refund = useAction(() => api.admin.refundBooking(id, paise ?? 0, reason.trim()), { inline: true, refresh, done: 'Refund started', onDone: () => { close(); setAmount(''); setReason(''); } });
  return (
    <Screen title={booking.data?.bookingNo ?? 'Booking'} subtitle={booking.data?.lodgeName ?? undefined} need={['BOOKING_MANAGE']} onRefresh={booking.refetch}>
      <Loaded query={booking}>
        {(b) => {
          const s = bookingStatus(b);
          const left = b.amountPaidOnlinePaise - b.refundPaise;
          return (
            <>
              <Card style={{ gap: space.l }}>
                <Row><T v="title" style={{ flex: 1 }}>{b.guestName}</T><Pill label={s.label} tone={s.tone} /></Row>
                <Timeline steps={bookingSteps(b)} />
                {b.status === 'PENDING_ADMIN' && !b.forwardedToLodge ? <Notice tone="warn" icon="cash-clock">Pay at hotel. The lodge does not know about it until you send it.</Notice> : null}
              </Card>
              <Card>
                <InfoRow label="Check-in" value={dayLabel(b.checkIn)} /><InfoRow label="Check-out" value={dayLabel(b.checkOut)} />
                <InfoRow label="Stay" value={`${plural(b.nights, 'night')}, ${plural(b.rooms, 'room')}, ${plural(b.guests, 'guest')}`} />
                <InfoRow label="Room" value={b.roomTypeName} /><InfoRow label="Phone" value={b.guestPhone} /><InfoRow label="Booked through" value={words(b.source)} /><InfoRow label="Booked on" value={dateTime(b.createdAt)} />
                {allowed('LODGE_MANAGE') ? <><Divider /><Button kind="quiet" small icon="home-city-outline" title="Open the lodge" onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: b.lodgeId } })} /></> : null}
              </Card>
              <Section title="Money">
                <Card>
                  <InfoRow label="Room price" value={money(b.subtotalPaise)} />
                  {b.discountPaise ? <InfoRow label={b.couponCode ? `Discount (${b.couponCode})` : 'Discount'} value={`−${money(b.discountPaise)}`} tint={color.green} /> : null}
                  <InfoRow label="GST" value={money(b.gstPaise)} />{b.surchargePaise ? <InfoRow label="Pay at hotel fee" value={money(b.surchargePaise)} /> : null}
                  <Divider /><InfoRow bold label="Total" value={money(b.totalPaise)} /><InfoRow label="Payment" value={paymentLabel(b.paymentStatus)} />
                  <InfoRow label="Paid online" value={money(b.amountPaidOnlinePaise)} />{b.amountDueAtHotelPaise ? <InfoRow label="Due at the lodge" value={money(b.amountDueAtHotelPaise)} /> : null}{b.refundPaise ? <InfoRow label="Refunded" value={money(b.refundPaise)} tint={color.red} /> : null}
                </Card>
              </Section>
              {b.payments.length || b.refunds.length ? (
                <Section title="Transactions"><Card style={{ gap: space.m }}>
                  {b.payments.map((p) => <Row key={`p${p.id}`}><Col grow><T v="strong">{words(p.status)} payment</T><T v="small" c={color.slate}>{[words(p.method), dateTime(p.createdAt)].filter(Boolean).join(' · ')}</T></Col><T v="strong">{money(p.amountPaise)}</T></Row>)}
                  {b.refunds.map((r) => <Row key={`r${r.id}`}><Col grow><T v="strong">{words(r.status)} refund</T><T v="small" c={color.slate}>{r.reason}</T></Col><T v="strong" c={color.red}>−{money(r.amountPaise)}</T></Row>)}
                </Card></Section>
              ) : null}
              {b.history.length ? <Section title="History"><Card style={{ gap: space.m }}>{b.history.map((h) => <Col key={`${h.toStatus}${h.changedAt}`}><T v="strong">{words(h.toStatus)}</T><T v="small" c={color.slate}>{dateTime(h.changedAt)}</T></Col>)}</Card></Section> : null}
              {b.status === 'PENDING_ADMIN' && !b.forwardedToLodge ? <Button icon="send" title="Send to lodge" onPress={() => { forward.reset(); setAsk('forward'); }} /> : null}
              {allowed('FINANCE_MANAGE') && left > 0 ? <Button kind="secondary" icon="cash-refund" title="Refund money" onPress={() => { refund.reset(); setAsk('refund'); }} /> : null}
              {canCancel(b) ? <Button kind="danger" icon="calendar-remove-outline" title="Cancel booking" onPress={() => { cancel.reset(); setAsk('cancel'); }} /> : null}
              <Sheet open={ask === 'refund'} title="Refund money" onClose={close}>
                <T c={color.slate}>Up to {money(left)} can go back to the guest.</T>
                <Field label="Amount" prefix="₹" value={amount} onChange={setAmount} keyboardType="decimal-pad" error={paise && paise > left ? `At most ${money(left)}` : undefined} />
                <Field label="Reason" value={reason} onChange={setReason} multiline maxLength={300} />
                <Notice tone="warn" icon="alert-outline">This cannot be undone.</Notice>
                {refund.error ? <Notice tone="bad">{refund.error}</Notice> : null}
                <Button kind="danger" title={paise ? `Refund ${money(paise)}` : 'Refund'} busy={refund.busy} disabled={!paise || paise > left || reason.trim().length < 3} onPress={() => refund.run()} />
              </Sheet>
            </>
          );
        }}
      </Loaded>
      <ReasonSheet open={ask === 'cancel'} title="Cancel this booking?" text="The guest gets back everything paid online. This cannot be undone." confirm="Cancel booking" min={5} busy={cancel.busy} error={cancel.error} onClose={close} onConfirm={cancel.run} />
      <ConfirmSheet open={ask === 'forward'} title="Send to the lodge?" text="The owner sees the booking and gets it ready. The guest pays at the lodge." confirm="Send to lodge" busy={forward.busy} error={forward.error} onClose={close} onConfirm={() => forward.run()} />
    </Screen>
  );
}
