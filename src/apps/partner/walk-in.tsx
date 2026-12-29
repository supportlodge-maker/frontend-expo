import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { Booking } from '@/api/types';
import { addDays, dayLabel, digits, money, moneyRounded, plural, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { LodgeChips, useLodges, useRoomTypes } from '@/features/partner/lodge';
import { Button, Card, Chip, Empty, Field, Icon, InfoRow, Loaded, Notice, Page, Row, Section, Stepper, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function WalkIn() {
  const router = useRouter();
  const { lodge } = useLodges();
  const rooms = useRoomTypes(lodge?.id);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [nights, setNights] = useState(1);
  const [count, setCount] = useState(1);
  const [guests, setGuests] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [made, setMade] = useState<Booking | null>(null);
  const room = rooms.data?.find((r) => r.id === roomId) ?? rooms.data?.[0];
  const days = useQuery({ queryKey: ['calendar', room?.id, 'walk-in', nights], queryFn: () => api.owner.calendar(room?.id!, today(), nights), enabled: !!room, staleTime: 0 });
  const free = days.data?.length ? Math.min(...days.data.map((d) => d.free)) : 0;
  const most = (room?.maxGuests ?? 1) * count;
  const charge = (days.data ?? []).reduce((sum, d) => sum + (d.pricePaise ?? room?.basePricePaise ?? 0), 0) * count;
  const save = useAction(() => api.owner.walkIn({ lodgeId: lodge?.id!, roomTypeId: room?.id!, checkIn: today(), checkOut: addDays(today(), nights), rooms: count, guests: Math.min(guests, most), guestName: name.trim(), guestPhone: phone }), {
    refresh: ['bookings', 'calendar', 'dashboard', 'occupancy'], inline: true, onDone: setMade,
  });
  const problem = !room ? 'Add a room type first' : days.isSuccess && free < count ? 'Not enough free rooms for these nights' : name.trim().length < 2 ? 'Enter the guest name' : !isMobile(phone) ? 'Enter a 10-digit mobile number' : null;

  if (made) {
    return (
      <Page header={<TopBar title="Walk-in guest" onBack={() => router.back()} />}>
        <Card style={{ alignItems: 'center', gap: space.s, backgroundColor: color.greenTint }}>
          <Icon name="check-decagram" size={52} tint={color.green} /><T v="title" center>Room booked for {made.guestName}</T><T c={color.slate}>{made.bookingNo}</T>
          <T center>{made.roomTypeName}, until {dayLabel(made.checkOut)}</T><T v="hero">{money(made.amountDueAtHotelPaise || made.totalPaise)}</T><T v="small" c={color.slate}>to collect at the desk, GST included</T>
        </Card>
        {made.status === 'CONFIRMED' ? <Button icon="card-account-details-outline" title="Check in with photo ID" onPress={() => router.replace({ pathname: '/booking/[id]', params: { id: made.id } })} /> : null}
        <Button kind="secondary" title="See bookings" onPress={() => router.dismissTo('/bookings')} />
        <Button kind="secondary" title="Add another guest" onPress={() => { setMade(null); setName(''); setPhone(''); setCount(1); setNights(1); setGuests(1); }} />
      </Page>
    );
  }
  return (
    <Page header={<TopBar title="Walk-in guest" subtitle={lodge?.name} onBack={() => router.back()} />}
      footer={<View style={{ gap: 6 }}><Row><T style={{ flex: 1 }} c={color.slate}>Room charges, before GST</T><T v="heading">{moneyRounded(charge)}</T></Row><Button title="Book the room" busy={save.busy} disabled={!!problem || !days.isSuccess} onPress={() => save.run()} /></View>}>
      <LodgeChips />
      <Loaded query={rooms}>
        {(types) => types.length ? (
          <>
            <Section title="Room type"><Row wrap>{types.map((r) => <Chip key={r.id} label={r.name} on={r.id === room?.id} onPress={() => { setRoomId(r.id); setCount(1); }} />)}</Row></Section>
            <Card>
              <InfoRow label="Free for these nights" value={days.isPending ? '…' : plural(free, 'room')} tint={free ? color.green : color.red} />
              <Stepper label="Nights" hint={`Until ${dayLabel(addDays(today(), nights))}`} value={nights} onChange={setNights} max={30} />
              <Stepper label="Rooms" value={count} onChange={setCount} max={Math.max(1, Math.min(10, free))} />
              <Stepper label="Guests" hint={`Up to ${most}`} value={Math.min(guests, most)} onChange={setGuests} max={most} />
            </Card>
            <Card style={{ gap: space.m }}>
              <Field label="Guest name" value={name} onChange={setName} icon="account-outline" maxLength={80} />
              <Field label="Mobile number" prefix="+91" value={phone} onChange={(v) => setPhone(digits(v, 10))} keyboardType="phone-pad" />
            </Card>
            {problem && (name || phone) ? <Notice tone="neutral" icon="information-outline">{problem}</Notice> : null}
            {save.error ? <Notice tone="bad" icon="alert-circle-outline">{save.error}</Notice> : null}
          </>
        ) : <Empty icon="bed-outline" title="No room types yet" text="Add a room type before you check guests in." action="Add a room type" onAction={() => router.push('/rooms')} />}
      </Loaded>
    </Page>
  );
}
