import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { addDays, dayLabel, dayMonth, plural, today } from '@/core/format';
import { fillNights } from '@/core/rules';
import { api } from '@/core/services';
import { LodgeChips, useLodges } from '@/features/partner/lodge';
import { Bars, Card, Chips, Empty, InfoRow, Kpi, Loaded, Page, Row, Section, TopBar } from '@/ui/kit';
import { space } from '@/ui/theme';

const SPANS = [{ value: -30, label: 'Last 30 days' }, { value: -7, label: 'Last 7 days' }, { value: 7, label: 'Next 7 days' }, { value: 30, label: 'Next 30 days' }];

export default function Reports() {
  const router = useRouter();
  const { lodge } = useLodges();
  const [span, setSpan] = useState(-30);
  const from = span < 0 ? addDays(today(), span) : today();
  const to = span < 0 ? addDays(today(), -1) : addDays(today(), span - 1);
  const report = useQuery({ queryKey: ['occupancy', from, to], queryFn: () => api.owner.occupancy(from, addDays(to, 1)) });
  return (
    <Page header={<TopBar title="Occupancy report" onBack={() => router.back()} />} onRefresh={report.refetch}>
      <LodgeChips />
      <Chips options={SPANS} value={span} onChange={setSpan} />
      <Loaded query={report}>
        {(all) => {
          const rows = fillNights(all.filter((r) => r.lodgeId === lodge?.id), from, to, lodge?.rooms ?? 0);
          const nights = rows.reduce((n, r) => n + r.roomsTotal, 0);
          const sold = rows.reduce((n, r) => n + r.roomsBooked, 0);
          const best = [...rows].sort((a, b) => b.occupancyPct - a.occupancyPct)[0];
          return nights ? (
            <>
              <Row gap={space.m}><Kpi icon="percent-outline" label="Occupancy" value={`${nights ? Math.round((sold / nights) * 100) : 0}%`} /><Kpi icon="bed-outline" label="Room nights sold" value={String(sold)} note={`of ${nights}`} /></Row>
              <Section title="Day by day"><Card><Bars data={rows.map((r) => ({ label: dayMonth(r.date), value: r.occupancyPct }))} format={(n) => `${Math.round(n)}%`} /></Card></Section>
              <Card>{best ? <InfoRow label="Best night" value={`${dayLabel(best.date)}, ${plural(best.roomsBooked, 'room')}`} /> : null}<InfoRow label="Empty room nights" value={String(nights - sold)} /></Card>
            </>
          ) : <Empty icon="chart-box-outline" title="No rooms yet" text="Add a room type to see how full your lodge is." />;
        }}
      </Loaded>
    </Page>
  );
}
