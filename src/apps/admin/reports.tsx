import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { shareFile } from '@/core/device';
import { addDays, addMonths, dayMonth, firstOfMonth, money, plural, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { rangeProblem } from '@/core/rules';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { DateField } from '@/ui/dates';
import { Card, Chip, Col, Empty, InfoRow, Loaded, Menu, MenuRow, Notice, Row, Section, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const FILES = [['gst', 'GST report', 'receipt-text-outline'], ['bookings', 'Bookings', 'clipboard-text-outline'], ['payouts', 'Payouts, all dates', 'bank-outline'], ['cities', 'City demand', 'city-variant-outline']] as const;
export default function Reports() {
  const day = today();
  const month = firstOfMonth(day);
  const [from, setFrom] = useState(month);
  const [to, setTo] = useState(day);
  const bad = rangeProblem(from, to);
  const gst = useQuery({ queryKey: ['gst', from, to], queryFn: () => api.admin.gst(from, to), enabled: !bad });
  const file = useAction(async (report: string) => shareFile(`${report}-${from}-${to}.csv`, 'text/csv', await api.admin.exportCsv(report, from, to)));
  const pick = (a: string, b: string) => { setFrom(a); setTo(b); };
  return (
    <Screen title="Reports" need={['FINANCE_MANAGE']} onRefresh={gst.refetch}>
      <Card style={{ gap: space.m }}>
        <Row wrap><Chip label="This month" on={from === month && to === day} onPress={() => pick(month, day)} /><Chip label="Last month" on={from === addMonths(day, -1)} onPress={() => pick(addMonths(day, -1), addDays(month, -1))} /><Chip label="Last 90 days" on={from === addDays(day, -89)} onPress={() => pick(addDays(day, -89), day)} /></Row>
        <Row><DateField grow label="From" value={from} onChange={setFrom} /><DateField grow label="To" value={to} onChange={setTo} /></Row>
        {bad ? <Notice tone="bad">{bad}</Notice> : null}
      </Card>
      <Section title="Download for Excel"><Menu>{FILES.map(([id, title, icon]) => <MenuRow key={id} icon={icon} title={title} text={file.busy && file.input === id ? 'Preparing…' : 'CSV file'} onPress={() => { if (!bad) file.run(id); }} />)}</Menu></Section>
      <Section title="GST">
        <Loaded query={gst} rows={2}>
          {(g) => (
            <>
              <Card><InfoRow label="Taxable value" value={money(g.totals.taxablePaise)} /><InfoRow label="GST" value={money(g.totals.gstPaise)} bold /><InfoRow label="Pay at hotel fees" value={money(g.totals.payAtHotelFeePaise)} /></Card>
              {g.rows.length ? (
                <Card style={{ gap: space.m }}>
                  {g.rows.slice(0, 100).map((r) => <Row key={r.bookingNo} gap={space.m}><Col grow><T v="strong" lines={1}>{r.lodgeName}</T><T v="small" c={color.slate}>{dayMonth(r.date)} · {r.bookingNo}</T></Col><Col style={{ alignItems: 'flex-end' }}><T v="strong">{money(r.gstPaise)}</T><T v="small" c={color.slate}>on {money(r.taxablePaise)}</T></Col></Row>)}
                  {g.rows.length > 100 ? <T v="small" c={color.slate}>First 100 of {plural(g.rows.length, 'booking')}. Download the file for all.</T> : null}
                </Card>
              ) : <Empty icon="receipt-text-outline" title="No taxable stays" text="Choose other dates." />}
            </>
          )}
        </Loaded>
      </Section>
    </Screen>
  );
}
