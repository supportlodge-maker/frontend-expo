import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import type { AdminLodge, Booking } from '@/api/types';
import { bookingStatus, paymentLabel } from '@/core/booking';
import { money, plural, stayDates } from '@/core/format';
import { api } from '@/core/services';
import { LodgePicture } from '@/ui/brand';
import { Card, Col, Page, Pill, Row, T, TopBar } from '@/ui/kit';
import { useCities } from '@/ui/shared';
import { color, space, type Tone } from '@/ui/theme';

import { Guard, type Permission, useAllowed } from './access';

/** A screen opened from the menu, with its title, back button and permission. */
export function Screen({ title, subtitle, need, onRefresh, footer, right, children }: {
  title: string; subtitle?: string; need: Permission[]; onRefresh?: () => Promise<unknown>; footer?: ReactNode; right?: ReactNode; children: ReactNode;
}) {
  const router = useRouter();
  const allowed = useAllowed()(...need);
  return (
    <Page header={<TopBar title={title} subtitle={subtitle} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} right={allowed ? right : null} />} footer={allowed ? footer : undefined} onRefresh={onRefresh}>
      <Guard need={need}>{children}</Guard>
    </Page>
  );
}

const LODGE: Record<string, [string, Tone]> = {
  LIVE: ['Live', 'good'], PENDING_APPROVAL: ['Waiting for approval', 'warn'], DRAFT: ['Draft', 'neutral'], REJECTED: ['Rejected', 'bad'], SUSPENDED: ['Suspended', 'bad'], OFFLINE: ['Paused by owner', 'neutral'],
};
export function LodgePill({ status }: { status: string }) {
  const [label, tone] = LODGE[status] ?? [status, 'neutral' as Tone];
  return <Pill label={label} tone={tone} />;
}
const KYC: Record<string, [string, Tone]> = { VERIFIED: ['KYC verified', 'good'], SUBMITTED: ['KYC to review', 'warn'], REJECTED: ['KYC refused', 'bad'], PENDING: ['No KYC yet', 'neutral'] };
export function KycPill({ status }: { status: string }) {
  const [label, tone] = KYC[status] ?? [status, 'neutral' as Tone];
  return <Pill label={label} tone={tone} />;
}

export function useCityName() {
  const cities = useCities();
  return (id: number | null | undefined) => cities.data?.find((c) => c.id === id)?.name ?? '';
}

export function LodgeRow({ l, children }: { l: AdminLodge; children?: ReactNode }) {
  const router = useRouter();
  const city = useCityName();
  return (
    <Card pad={12} label={`${l.name}, open`} onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: l.id } })}>
      <Row gap={space.m} top>
        <Col style={{ width: 72 }}><LodgePicture seed={l.id} url={l.photos?.[0]?.url} height={72} round={12} /></Col>
        <Col grow gap={4}>
          <T v="strong" lines={1}>{l.name}</T>
          <T v="small" c={color.slate} lines={1}>{[l.area, city(l.cityId)].filter(Boolean).join(', ')}</T>
          <LodgePill status={l.status} />
          {children}
        </Col>
      </Row>
    </Card>
  );
}

export function BookingRow({ b, children }: { b: Booking; children?: ReactNode }) {
  const router = useRouter();
  const s = bookingStatus(b);
  return (
    <Card style={{ gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Booking ${b.bookingNo}, open`} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })} style={{ gap: 6 }}>
        <Row><T v="label" c={color.slate} style={{ flex: 1 }}>{b.bookingNo}</T><Pill label={s.label} tone={s.tone} /></Row>
        <Row top gap={space.m}>
          <Col grow gap={2}><T v="strong" lines={1}>{b.lodgeName ?? b.roomTypeName}</T><T v="small" c={color.slate}>{b.guestName} · {plural(b.guests, 'guest')}</T><T v="small" c={color.slate}>{stayDates(b.checkIn, b.checkOut)}</T></Col>
          <Col style={{ alignItems: 'flex-end' }}><T v="strong">{money(b.totalPaise)}</T><T v="label" c={color.slate}>{paymentLabel(b.paymentStatus)}</T></Col>
        </Row>
      </Pressable>
      {children}
    </Card>
  );
}

/** What waits for a decision, shared by the overview, the tab badge and the approval lists. */
export function useQueues() {
  const allowed = useAllowed();
  const every = { refetchInterval: 60_000 };
  const lodges = useQuery({ queryKey: ['queue', 'lodges'], queryFn: api.admin.reviewQueue, enabled: allowed('LODGE_MANAGE'), ...every });
  const bookings = useQuery({ queryKey: ['queue', 'bookings'], queryFn: () => api.admin.bookings({ status: 'PENDING_ADMIN', payment_status: 'PAY_AT_HOTEL', forwarded: false }), enabled: allowed('BOOKING_MANAGE'), ...every });
  const kyc = useQuery({ queryKey: ['queue', 'kyc'], queryFn: () => api.admin.owners('SUBMITTED'), enabled: allowed('KYC_MANAGE'), ...every });
  const requests = useQuery({ queryKey: ['queue', 'requests'], queryFn: () => api.admin.requests('SUBMITTED'), enabled: allowed('ONBOARDING_MANAGE'), ...every });
  const tickets = useQuery({ queryKey: ['queue', 'tickets'], queryFn: () => api.admin.tickets('OPEN'), enabled: allowed('SUPPORT_MANAGE'), ...every });
  const count = (q: { data?: { total: number } }) => q.data?.total ?? 0;
  return {
    lodges, bookings, kyc, requests, tickets,
    counts: { lodges: count(lodges), bookings: count(bookings), kyc: count(kyc), requests: count(requests), tickets: count(tickets) },
    refresh: () => Promise.all([lodges, bookings, kyc, requests, tickets].filter((q) => q.isEnabled).map((q) => q.refetch())),
  };
}
