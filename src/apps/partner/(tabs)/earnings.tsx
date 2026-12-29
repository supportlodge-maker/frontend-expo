import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Payout } from '@/api/types';
import { addDays, addMonths, dayMonth, firstOfMonth, longDate, money, moneyCompact, plural, today, words } from '@/core/format';
import { api } from '@/core/services';
import { useCan } from '@/features/partner/lodge';
import { Bars, Card, Chips, Col, Divider, Empty, InfoRow, Loaded, Page, Pill, Row, Section, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const PERIODS = { week: 'Last 7 days', month: 'This month', last: 'Last month' } as const;
type Period = keyof typeof PERIODS;
const rangeOf = (p: Period): [string, string] => {
  const day = today();
  if (p === 'week') return [addDays(day, -6), day];
  if (p === 'month') return [firstOfMonth(day), day];
  return [addMonths(day, -1), addDays(firstOfMonth(day), -1)];
};

function PayoutCard({ p }: { p: Payout }) {
  const commission = Math.round((p.grossPaise * p.commissionPct) / 100);
  const atLodge = p.grossPaise - commission - p.deductionPaise - p.netPaise;
  return (
    <Card>
      <Row><Col grow><T v="strong">{p.periodLabel}</T><T v="small" c={color.slate}>{plural(p.bookings, 'stay')}{p.lodgeName ? `, ${p.lodgeName}` : ''}</T></Col><Pill tone={p.status === 'PAID' ? 'good' : 'warn'} label={words(p.status)} /></Row>
      <Divider />
      <InfoRow label="Room charges" value={money(p.grossPaise)} />
      <InfoRow label={`Commission (${p.commissionPct}%)`} value={`−${money(commission)}`} />
      {p.deductionPaise ? <InfoRow label="Tax and gateway charges" value={`−${money(p.deductionPaise)}`} /> : null}
      {Math.abs(atLodge) > 1 ? <InfoRow label="Already collected at the lodge" value={`−${money(atLodge)}`} /> : null}
      <InfoRow bold label="Paid to you" value={money(p.netPaise)} tint={color.green} />
      {p.utr ? <T v="small" c={color.slate}>Bank reference {p.utr}{p.paidAt ? `, ${longDate(p.paidAt)}` : ''}</T> : null}
    </Card>
  );
}

export default function Earnings() {
  const { owner } = useCan();
  const [period, setPeriod] = useState<Period>('month');
  const [from, to] = rangeOf(period);
  const total = useQuery({ queryKey: ['earnings', from, to], queryFn: () => api.owner.earnings(from, to), enabled: owner });
  const payouts = useQuery({ queryKey: ['payouts'], queryFn: api.owner.payouts, enabled: owner });
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const daily = useQueries({ queries: week.map((d) => ({ queryKey: ['earnings', d, d], queryFn: () => api.owner.earnings(d, d), staleTime: 300_000, enabled: owner })) });
  if (!owner) return <Page header={<TopBar title="Earnings" />}><Empty icon="lock-outline" title="Only for the owner" text="Earnings and payouts are hidden from reception logins." /></Page>;
  return (
    <Page header={<TopBar title="Earnings" />} onRefresh={() => Promise.all([total.refetch(), payouts.refetch(), ...daily.map((d) => d.refetch())])} gap={space.xl}>
      <Chips options={(Object.keys(PERIODS) as Period[]).map((p) => ({ value: p, label: PERIODS[p] }))} value={period} onChange={setPeriod} />
      <Loaded query={total} rows={1}>
        {(e) => (
          <>
            <Card style={{ backgroundColor: color.indigo, borderColor: color.indigo, gap: 2 }}>
              <T c="#D5DBF5">You earn</T><T v="hero" c={color.white} style={{ fontSize: 32, lineHeight: 42 }}>{money(e.netPaise)}</T>
              <T v="small" c="#D5DBF5">From {money(e.grossPaise)} room charges, {dayMonth(from)} – {dayMonth(to)}</T>
            </Card>
            {e.lodges.map((l) => (
              <Card key={l.lodgeId}>
                <Row style={{ marginBottom: 6 }}><T v="strong" style={{ flex: 1 }}>{l.name}</T><T v="small" c={color.slate}>{plural(l.bookings, 'stay')}</T></Row>
                <InfoRow label="Room charges" value={money(l.grossPaise)} /><InfoRow label={`Commission (${l.commissionPct}%)`} value={`−${money(l.commissionPaise)}`} />
                {l.deductionsPaise ? <InfoRow label="Tax and gateway charges" value={`−${money(l.deductionsPaise)}`} /> : null}
                <Divider /><InfoRow bold label="You earn" value={money(l.netPaise)} tint={color.green} />
              </Card>
            ))}
          </>
        )}
      </Loaded>
      <Section title="Room charges, last 7 days"><Card><Bars data={week.map((d, i) => ({ label: dayMonth(d), value: daily[i]?.data?.grossPaise ?? 0 }))} format={moneyCompact} tint={color.sunrise} /></Card></Section>
      <Section title="Payouts">
        <Loaded query={payouts} empty={{ when: (d) => !d.items.length, icon: 'bank-outline', title: 'No payouts yet', text: 'Finished stays are paid to your bank account every cycle.' }}>{(d) => d.items.map((p) => <PayoutCard key={p.id} p={p} />)}</Loaded>
      </Section>
    </Page>
  );
}
