import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { addDays, dateTime, dayMonth, daysBetween, firstName, groupIndian, moneyCompact, plural, today, words } from '@/core/format';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { useAllowed } from '@/features/admin/access';
import { useQueues } from '@/features/admin/pieces';
import { Emblem, Hero } from '@/ui/brand';
import { Bars, Button, Card, Chips, Col, Empty, Kpi, Loaded, Menu, MenuRow, Meter, Notice, Row, Section, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const SPANS = [{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }];

export default function Overview() {
  const router = useRouter();
  const { me } = useSession();
  const allowed = useAllowed();
  const day = today();
  const [span, setSpan] = useState(30);
  const [measure, setMeasure] = useState<'bookings' | 'revenue'>('bookings');
  const from = addDays(day, 1 - span);
  const see = allowed('DASHBOARD_VIEW');
  const kpis = useQuery({ queryKey: ['kpis', from, day], queryFn: () => api.admin.dashboard(from, day), enabled: see });
  const before = useQuery({ queryKey: ['kpis', addDays(from, -span), addDays(from, -1)], queryFn: () => api.admin.dashboard(addDays(from, -span), addDays(from, -1)), enabled: see });
  const start = addDays(day, -13);
  const trend = useQuery({ queryKey: ['trend', measure, start], queryFn: () => (measure === 'bookings' ? api.admin.bookingTrend(start, day) : api.admin.revenueTrend(start, day)), enabled: see });
  const cities = useQuery({ queryKey: ['demand', from], queryFn: () => api.admin.cityDemand(from, day), enabled: see });
  const audit = useQuery({ queryKey: ['audit', 1], queryFn: () => api.admin.audit(1), enabled: allowed('STAFF_MANAGE') });
  const queues = useQueues();
  const q = queues.counts;
  const waiting = q.lodges + q.bookings + q.kyc + q.requests + q.tickets;
  const refresh = () => { void Promise.all([...(see ? [kpis.refetch(), trend.refetch(), cities.refetch()] : []), queues.refresh()]); };
  const known = new Map(trend.data?.map((p) => [p.period.slice(0, 10), Number(p.value)]));
  const bars = Array.from({ length: daysBetween(start, day) + 1 }, (_, i) => addDays(start, i)).map((d) => ({ label: dayMonth(d), value: known.get(d) ?? 0 }));
  const change = (now: number | undefined, then: number | undefined) => {
    if (now === undefined || !then) return undefined;
    const pct = Math.round(((now - then) / then) * 100);
    return pct === 0 ? 'Same as before' : `${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)}% on the ${span} days before`;
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      <Hero tall>
        <Row gap={space.m}><Emblem size={42} /><Col grow><T v="small" c="#C9D1F2">Namaste, {firstName(me?.name ?? 'Admin')}</T><T v="heading" c={color.white}>Kailash Stays control room</T></Col></Row>
        {see ? <Chips options={SPANS} value={span} onChange={setSpan} onDark /> : null}
      </Hero>
      <View style={{ paddingHorizontal: space.l, marginTop: -52, gap: space.xl, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {see ? (
          <Card style={{ gap: space.m }}>
            <Row top>
              <Col grow><T v="label" c={color.slate}>Booking value, last {span} days</T><T v="hero">{kpis.data ? moneyCompact(kpis.data.gmvPaise) : '–'}</T>
                {change(kpis.data?.gmvPaise, before.data?.gmvPaise) ? <T v="small" c={(kpis.data?.gmvPaise ?? 0) >= (before.data?.gmvPaise ?? 0) ? color.green : color.red}>{change(kpis.data?.gmvPaise, before.data?.gmvPaise)}</T> : null}</Col>
              <Col style={{ alignItems: 'flex-end' }}><T v="label" c={color.slate}>Our commission</T><T v="title" c={color.saffron}>{kpis.data ? moneyCompact(kpis.data.commissionPaise) : '–'}</T></Col>
            </Row>
            {kpis.error ? <Notice tone="bad" action="Retry" onPress={() => kpis.refetch()}>Could not load the figures.</Notice> : null}
          </Card>
        ) : (
          <Card style={{ gap: space.m }}><T v="heading">Welcome</T><T c={color.slate}>Your role shows the sections you work with.</T>{allowed('OWNER_REGISTER') ? <Button icon="account-plus-outline" title="Register an owner" onPress={() => router.push('/new-owner')} /> : null}</Card>
        )}

        <Section title={waiting ? `Waiting for you (${waiting})` : 'Waiting for you'}>
          {waiting ? (
            <Menu>
              {q.bookings ? <MenuRow icon="cash-clock" title={plural(q.bookings, 'pay at hotel booking')} text="Check and pass on to the lodge" badge={q.bookings} onPress={() => router.navigate({ pathname: '/approvals', params: { tab: 'bookings' } })} /> : null}
              {q.lodges ? <MenuRow icon="home-clock-outline" title={plural(q.lodges, 'lodge')} text="Review and put live" badge={q.lodges} onPress={() => router.navigate({ pathname: '/approvals', params: { tab: 'lodges' } })} /> : null}
              {q.kyc ? <MenuRow icon="shield-account-outline" title={`${q.kyc} owner KYC`} text="Check documents and bank details" badge={q.kyc} onPress={() => router.navigate({ pathname: '/approvals', params: { tab: 'kyc' } })} /> : null}
              {q.requests ? <MenuRow icon="inbox-arrow-down-outline" title={plural(q.requests, 'lodge application')} text="New owners who want to join" badge={q.requests} onPress={() => router.push('/requests')} /> : null}
              {q.tickets ? <MenuRow icon="lifebuoy" title={plural(q.tickets, 'open support ticket')} badge={q.tickets} onPress={() => router.push('/tickets')} /> : null}
            </Menu>
          ) : <Notice tone="good" icon="check-circle-outline">Nothing is waiting. New requests show here by themselves.</Notice>}
        </Section>

        {see ? (
          <>
            <View style={{ gap: space.m }}>
              <Row gap={space.m}><Kpi icon="calendar-check-outline" label="Bookings" value={kpis.data ? groupIndian(kpis.data.bookings) : '–'} /><Kpi icon="calendar-remove-outline" label="Cancelled" tint={color.red} value={kpis.data ? `${kpis.data.cancellations} (${kpis.data.cancellationPct}%)` : '–'} /></Row>
              <Row gap={space.m}><Kpi icon="home-city-outline" label="Live lodges" tint={color.green} value={kpis.data ? groupIndian(kpis.data.activeLodges) : '–'} /><Kpi icon="account-group-outline" label="Active users" tint={color.gold} value={kpis.data ? groupIndian(kpis.data.activeUsers) : '–'} /></Row>
            </View>
            <Section title="Last 14 days">
              <Card style={{ gap: space.m }}>
                <Chips inset={0} options={[{ value: 'bookings' as const, label: 'Bookings' }, { value: 'revenue' as const, label: 'Booking value' }]} value={measure} onChange={setMeasure} />
                <Loaded query={trend} rows={1}>{() => <Bars key={measure} data={bars} tint={measure === 'bookings' ? color.royal : color.saffron} format={(n) => (measure === 'bookings' ? plural(n, 'booking') : moneyCompact(n))} />}</Loaded>
              </Card>
            </Section>
            <Section title={`Cities, last ${span} days`}>
              <Card style={{ gap: space.l }}>
                <Loaded query={cities} rows={1} empty={{ when: (d) => !d.length, icon: 'city-variant-outline', title: 'No cities yet', text: 'Add a city under More.' }}>
                  {(rows) => {
                    const top = Math.max(1, ...rows.map((r) => r.bookings));
                    return [...rows].sort((a, b) => b.bookings - a.bookings).map((r) => (
                      <Col key={r.cityId} gap={6}>
                        <Row><T v="strong" style={{ flex: 1 }}>{r.cityName}</T><T v="strong">{plural(r.bookings, 'booking')}</T></Row>
                        <Meter value={r.bookings / top} tint={color.sunrise} />
                        <T v="small" c={color.slate}>{plural(r.searches, 'search', 'searches')} · {plural(r.liveLodges, 'live lodge')}</T>
                      </Col>
                    ));
                  }}
                </Loaded>
              </Card>
            </Section>
          </>
        ) : null}
        {allowed('STAFF_MANAGE') ? (
          <Section title="Recent activity" action="See all" onAction={() => router.push('/audit')}>
            <Card style={{ gap: space.m }}>
              <Loaded query={audit} rows={1}>{(p) => (p.items.length ? p.items.slice(0, 5).map((a) => <Col key={a.id}><T v="strong" lines={1}>{words(a.action)}</T><T v="small" c={color.slate} lines={1}>{a.detail || a.entity} · {dateTime(a.at)}</T></Col>) : <Empty icon="history" title="No activity yet" text="Decisions are listed here." />)}</Loaded>
            </Card>
          </Section>
        ) : null}
      </View>
    </ScrollView>
  );
}
