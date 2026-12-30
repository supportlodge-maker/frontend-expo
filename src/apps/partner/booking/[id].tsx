import { useLocalSearchParams, useRouter } from 'expo-router';

import { bookingStatus, bookingSteps, paymentLabel } from '@/core/booking';
import { callPhone } from '@/core/device';
import { dateTime, dayLabel, money, plural } from '@/core/format';
import { BookingActions, useOwnerBookings } from '@/features/partner/bookings';
import { useLodges } from '@/features/partner/lodge';
import { Button, Card, Col, Divider, Empty, InfoRow, Loaded, Page, Pill, Row, Section, T, Timeline, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function BookingPage() {
  const router = useRouter();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const list = useOwnerBookings();
  const { list: lodges } = useLodges();
  const b = list.data?.find((x) => x.id === id);
  const s = b ? bookingStatus(b) : null;
  const steps = b ? bookingSteps(b) : [];
  return (
    <Page header={<TopBar title="Booking" subtitle={b?.bookingNo} onBack={() => router.back()} />} onRefresh={list.refetch}>
      <Loaded query={list}>
        {() => b && s ? (
          <>
            <Card style={{ gap: space.s }}>
              <Row style={{ justifyContent: 'space-between' }}><Pill label={s.label} tone={s.tone} />{b.source === 'WALK_IN' ? <Pill label="Walk-in" /> : null}</Row>
              <T v="title">{b.guestName}</T>
              <T c={color.slate}>{b.roomTypeName}, {lodges.data?.find((l) => l.id === b.lodgeId)?.name}</T>
              <Row style={{ backgroundColor: color.paper, borderRadius: 12, padding: 12 }}>
                <Col grow><T v="label" c={color.slate}>Check-in</T><T v="strong">{dayLabel(b.checkIn)}</T></Col><Pill tone="info" label={plural(b.nights, 'night')} />
                <Col grow style={{ alignItems: 'flex-end' }}><T v="label" c={color.slate}>Check-out</T><T v="strong">{dayLabel(b.checkOut)}</T></Col>
              </Row>
              <T v="small" c={color.slate}>{plural(b.rooms, 'room')}, {plural(b.guests, 'guest')} · booked {dateTime(b.createdAt)}</T>
              {/^\+?\d{10,}$/.test(b.guestPhone) ? <Button small kind="secondary" icon="phone-outline" title={`Call ${b.guestPhone}`} onPress={() => callPhone(b.guestPhone)} /> : <T v="small" c={color.slate}>Phone {b.guestPhone}</T>}
              <BookingActions b={b} />
            </Card>
            {steps.length ? <Card><Timeline steps={steps} /></Card> : null}
            <Section title="Payment">
              <Card>
                <InfoRow label="Room charges" value={money(b.subtotalPaise)} />
                {b.discountPaise ? <InfoRow label="Discount" value={`−${money(b.discountPaise)}`} tint={color.green} /> : null}
                <InfoRow label="GST" value={money(b.gstPaise)} />
                {b.surchargePaise ? <InfoRow label="Pay-at-hotel fee" value={money(b.surchargePaise)} /> : null}
                <Divider /><InfoRow bold label="Total" value={money(b.totalPaise)} /><InfoRow label="Status" value={paymentLabel(b.paymentStatus)} />
                {b.amountPaidOnlinePaise ? <InfoRow label="Paid online" value={money(b.amountPaidOnlinePaise)} /> : null}
                {b.amountDueAtHotelPaise ? <InfoRow label="To collect" value={money(b.amountDueAtHotelPaise)} tint={color.saffron} /> : null}
                {b.refundPaise ? <InfoRow label="Refunded" value={money(b.refundPaise)} /> : null}
              </Card>
            </Section>
          </>
        ) : <Empty icon="clipboard-text-off-outline" title="Booking not found" text="It may belong to another lodge." />}
      </Loaded>
    </Page>
  );
}
