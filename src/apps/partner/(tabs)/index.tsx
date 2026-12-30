import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';

import { addDays, dayMonth, moneyCompact, plural, today, words } from '@/core/format';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { OwnerBookingCard, useOwnerBookings } from '@/features/partner/bookings';
import { LodgeChips, lodgeStatus, useCan, useLodges } from '@/features/partner/lodge';
import { Emblem, Hero } from '@/ui/brand';
import { Bars, Button, Card, Col, Empty, IconButton, Kpi, Loaded, Meter, Notice, Pill, Row, Section, T } from '@/ui/kit';
import { useNotices } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function Dashboard() {
  const router = useRouter();
  const { me } = useSession();
  const { owner, can } = useCan();
  const { list, lodge } = useLodges();
  const day = today();
  const stats = useQuery({ queryKey: ['dashboard'], queryFn: api.owner.dashboard });
  const bookings = useOwnerBookings();
  const nights = useQuery({ queryKey: ['occupancy', day, 'tonight'], queryFn: () => api.owner.occupancy(day, addDays(day, 1)), enabled: owner });
  const unread = useNotices().data?.pages[0]?.items.some((n) => !n.isRead);
  const mine = (bookings.data ?? []).filter((b) => !lodge || b.lodgeId === lodge.id);
  const waiting = mine.filter((b) => b.status === 'CONFIRMED' && b.needsAcceptance);
  const arriving = mine.filter((b) => b.status === 'CONFIRMED' && !b.needsAcceptance && b.checkIn === day);
  const leaving = mine.filter((b) => b.status === 'CHECKED_IN' && b.checkOut <= day);
  const inHouse = mine.filter((b) => b.status === 'CHECKED_IN');
  const days = Array.from({ length: 14 }, (_, i) => addDays(day, i)).map((date) => ({
    label: dayMonth(date),
    value: mine.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status) && b.checkIn <= date && b.checkOut > date).reduce((n, b) => n + b.rooms, 0),
  }));
  const total = nights.data?.find((r) => r.lodgeId === lodge?.id)?.roomsTotal ?? lodge?.rooms ?? 0;
  const tonight = days[0]?.value ?? 0;
  const refresh = () => { void Promise.all([stats.refetch(), bookings.refetch(), list.refetch()]); };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      <Hero tall>
        <Row gap={space.m}>
          <Emblem size={42} />
          <Col grow><T v="small" c="#C9D1F2">Namaste, {me?.name}</T><T v="heading" c={color.white} lines={1}>{me?.owner?.businessName ?? 'Reception'}</T></Col>
          <View>
            <IconButton name="bell-outline" label={unread ? 'Notifications, some unread' : 'Notifications'} tint={color.white} bg="rgba(255,255,255,0.14)" onPress={() => router.push('/notifications')} />
            {unread ? <View style={{ position: 'absolute', right: 10, top: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: color.sunrise }} /> : null}
          </View>
        </Row>
        <LodgeChips onDark />
      </Hero>
      <View style={{ paddingHorizontal: space.l, marginTop: -52, gap: space.xl, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <Card style={{ gap: space.m }}>
          <Row><Col grow><T v="label" c={color.slate}>Tonight</T><T v="title">{total ? `${tonight} of ${plural(total, 'room')} booked` : 'No rooms added yet'}</T></Col>
            {lodge ? <Pill tone={lodge.status === 'LIVE' ? 'good' : 'warn'} label={lodgeStatus(lodge.status)} /> : null}</Row>
          <Meter value={total ? tonight / total : 0} tint={color.sunrise} />
          {can('WALK_IN') ? <Row><Button grow small icon="account-plus-outline" title="Walk-in guest" onPress={() => router.push('/walk-in')} />
            {can('MANAGE_CALENDAR') ? <Button grow small kind="secondary" icon="calendar-lock-outline" title="Block rooms" onPress={() => router.navigate('/calendar')} /> : null}</Row> : null}
        </Card>

        {list.data && !list.data.length ? <Empty icon="home-plus-outline" title="Add your first lodge" text="Then add its location, photos and rooms, and send it for approval." action="Add a lodge" onAction={() => router.push('/add-lodge')} /> : null}
        {owner && me?.owner && me.owner.kycStatus !== 'VERIFIED' ? <Notice tone="warn" icon="shield-alert-outline" action="Open" onPress={() => router.push('/kyc')}>KYC: {words(me.owner.kycStatus)}. We need your documents before payouts.</Notice> : null}
        {lodge && ['DRAFT', 'REJECTED'].includes(lodge.status) && owner ? <Notice tone="info" icon="clipboard-check-outline" action="Finish" onPress={() => router.push('/lodge')}>{lodge.name} is not live yet. Finish its details and send it for approval.</Notice> : null}

        {waiting.length ? <Section title={`Needs your answer (${waiting.length})`}>{waiting.map((b) => <OwnerBookingCard key={b.id} b={b} />)}</Section> : null}

        <View style={{ gap: space.m }}>
          <Row gap={space.m}><Kpi icon="login-variant" label="Arriving today" value={String(arriving.length)} tint={color.green} /><Kpi icon="logout-variant" label="Leaving today" value={String(leaving.length)} tint={color.saffron} /></Row>
          <Row gap={space.m}><Kpi icon="bed-outline" label="Guests in house" value={String(inHouse.reduce((n, b) => n + b.guests, 0))} />{owner ? <Kpi icon="cash-multiple" label="Revenue this month" value={stats.data ? moneyCompact(stats.data.revenueMonthPaise) : '–'} tint={color.gold} /> : <Kpi icon="calendar-arrow-right" label="Coming up" value={String(stats.data?.upcoming ?? 0)} />}</Row>
        </View>

        <Loaded query={bookings} rows={2}>
          {() => (
            <View style={{ gap: space.xl }}>
              {arriving.length ? <Section title="Arriving today">{arriving.map((b) => <OwnerBookingCard key={b.id} b={b} />)}</Section> : null}
              {leaving.length ? <Section title="Leaving today">{leaving.map((b) => <OwnerBookingCard key={b.id} b={b} />)}</Section> : null}
              {!arriving.length && !leaving.length && !waiting.length ? <Notice tone="good" icon="check-circle-outline">Nothing needs you right now. New bookings and arrivals show here.</Notice> : null}
            </View>
          )}
        </Loaded>
        <Section title="Rooms booked, next 14 nights"><Card><Bars data={days} format={(n) => plural(n, 'room')} /></Card></Section>
      </View>
    </ScrollView>
  );
}
