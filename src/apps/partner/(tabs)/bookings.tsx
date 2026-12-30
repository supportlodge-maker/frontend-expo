import { useRouter } from 'expo-router';
import { useState } from 'react';

import { type OwnerTab, ownerTab } from '@/core/booking';
import { today } from '@/core/format';
import { OwnerBookingCard, useOwnerBookings } from '@/features/partner/bookings';
import { LodgeChips, useCan, useLodges } from '@/features/partner/lodge';
import { Button, Chips, Empty, Field, Loaded, Page, TopBar } from '@/ui/kit';
import { space } from '@/ui/theme';

const EMPTY: Record<OwnerTab, string> = { today: 'Guests staying, arriving or leaving today appear here.', upcoming: 'New bookings for later dates appear here.', past: 'Finished, rejected and cancelled bookings appear here.' };

export default function Bookings() {
  const router = useRouter();
  const [tab, setTab] = useState<OwnerTab>('today');
  const [text, setText] = useState('');
  const { lodge } = useLodges();
  const { can } = useCan();
  const list = useOwnerBookings();
  const q = text.trim().toLowerCase();
  const day = today();
  const mine = (list.data ?? []).filter((b) => !lodge || b.lodgeId === lodge.id);
  const count = (t: OwnerTab) => mine.filter((b) => ownerTab(b, day) === t).length;
  const shown = mine
    .filter((b) => (q ? `${b.guestName} ${b.guestPhone} ${b.bookingNo}`.toLowerCase().includes(q) : ownerTab(b, day) === tab))
    .sort((a, b) => Number(b.needsAcceptance) - Number(a.needsAcceptance) || (tab === 'past' ? b.checkIn.localeCompare(a.checkIn) : a.checkIn.localeCompare(b.checkIn)));
  return (
    <Page header={<TopBar title="Bookings" right={can('WALK_IN') ? <Button small kind="quiet" icon="plus" title="Walk-in" onPress={() => router.push('/walk-in')} /> : null} />} onRefresh={list.refetch} gap={space.m}>
      <LodgeChips />
      <Field label="Find a booking" icon="magnify" placeholder="Guest name, phone or booking number" value={text} onChange={setText} autoCorrect={false} />
      {q ? null : <Chips options={(['today', 'upcoming', 'past'] as OwnerTab[]).map((t) => ({ value: t, label: `${{ today: 'Today', upcoming: 'Upcoming', past: 'Past' }[t]} (${count(t)})` }))} value={tab} onChange={setTab} />}
      <Loaded query={list}>
        {() => shown.length ? shown.map((b) => <OwnerBookingCard key={b.id} b={b} />) : <Empty icon="clipboard-text-outline" title={q ? 'No booking found' : 'No bookings here'} text={q ? 'Check the name, number or booking ID.' : EMPTY[tab]} />}
      </Loaded>
    </Page>
  );
}
