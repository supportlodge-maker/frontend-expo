import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { Booking } from '@/api/types';
import { bookingStatus, guestTab, type GuestTab } from '@/core/booking';
import { money, stayDates } from '@/core/format';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { SignInPrompt } from '@/features/guest/account';
import { LodgePicture } from '@/ui/brand';
import { Card, Chips, Col, Empty, Loaded, Page, Pill, Row, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

function BookingCard({ b }: { b: Booking }) {
  const router = useRouter();
  const s = bookingStatus(b);
  return (
    <Card pad={12} label={`${b.lodgeName}, ${s.label}`} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })}>
      <Row gap={space.m} top>
        <View style={{ width: 84 }}><LodgePicture seed={b.lodgeId} height={84} round={12} /></View>
        <Col grow gap={3}>
          <T v="strong" lines={1}>{b.lodgeName ?? `Booking ${b.bookingNo}`}</T>
          <T v="small" c={color.slate} lines={1}>{b.roomTypeName}</T>
          <T v="small" c={color.slate}>{stayDates(b.checkIn, b.checkOut)}</T>
          <Row style={{ marginTop: 4 }}><Pill label={s.label} tone={s.tone} /><View style={{ flex: 1 }} /><T v="strong">{money(b.totalPaise)}</T></Row>
        </Col>
      </Row>
    </Card>
  );
}

const EMPTY: Record<GuestTab, string> = { upcoming: 'Your next stay will appear here.', completed: 'Stays you finish appear here with their invoices.', cancelled: 'Cancelled bookings and refunds appear here.' };

export default function Bookings() {
  const router = useRouter();
  const { phase } = useSession();
  const [tab, setTab] = useState<GuestTab>('upcoming');
  const list = useQuery({ queryKey: ['bookings'], queryFn: () => api.guest.bookings(), enabled: phase === 'signedIn' });
  if (phase !== 'signedIn') return <Page header={<TopBar title="My bookings" />}><SignInPrompt icon="calendar-check-outline" title="See your bookings" text="Sign in to find your upcoming stays, invoices and refunds." /></Page>;
  return (
    <Page header={<TopBar title="My bookings" />} onRefresh={list.refetch} gap={space.m}>
      <Chips options={[{ value: 'upcoming' as GuestTab, label: 'Upcoming' }, { value: 'completed' as GuestTab, label: 'Completed' }, { value: 'cancelled' as GuestTab, label: 'Cancelled' }]} value={tab} onChange={setTab} />
      <Loaded query={list}>
        {(all) => {
          const shown = all.filter((b) => guestTab(b) === tab).sort((a, b) => (tab === 'upcoming' ? a.checkIn.localeCompare(b.checkIn) : b.checkIn.localeCompare(a.checkIn)));
          return shown.length ? shown.map((b) => <BookingCard key={b.id} b={b} />) : <Empty icon="bag-suitcase-outline" title="No bookings here" text={EMPTY[tab]} action={tab === 'upcoming' ? 'Find a stay' : undefined} onAction={() => router.push('/search')} />;
        }}
      </Loaded>
    </Page>
  );
}
