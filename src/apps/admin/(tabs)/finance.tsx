import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Payout } from '@/api/types';
import { addDays, dateTime, longDate, money, parseRupees, plural, today, weekday, words } from '@/core/format';
import { useAction, usePaged } from '@/core/hooks';
import { api } from '@/core/services';
import { Guard } from '@/features/admin/access';
import { DateField } from '@/ui/dates';
import { Button, Card, Check, Chips, Col, Empty, Field, InfoRow, Kpi, Loaded, Notice, Page, Pill, Row, Sheet, ShowMore, T, TopBar } from '@/ui/kit';
import { color, space, type Tone } from '@/ui/theme';

const TONE: Record<string, Tone> = { PAID: 'good', PROCESSED: 'good', CAPTURED: 'good', PENDING: 'warn', CREATED: 'neutral', AUTHORIZED: 'info', FAILED: 'bad' };

function Settlements() {
  const list = useQuery({ queryKey: ['payouts'], queryFn: api.admin.payouts });
  const [status, setStatus] = useState<'PENDING' | 'PAID'>('PENDING');
  const [chosen, setChosen] = useState<string[]>([]);
  const [utr, setUtr] = useState('');
  const [paying, setPaying] = useState(false);
  const [making, setMaking] = useState(false);
  // Last Monday to Sunday.
  const sunday = addDays(today(), -(weekday(today()) || 7));
  const [from, setFrom] = useState(addDays(sunday, -6));
  const [to, setTo] = useState(sunday);
  const make = useAction(() => api.admin.makePayouts(from, to), { inline: true, refresh: ['payouts'], done: (r) => (r.created ? `${plural(r.created, 'payout')} made` : 'Nothing to settle for these dates'), onDone: () => setMaking(false) });
  const all = list.data?.items ?? [];
  const pending = all.filter((p) => p.status !== 'PAID');
  const picked = pending.filter((p) => chosen.includes(p.id));
  const pay = useAction(async (rows: Payout[]) => { for (const p of rows) await api.admin.markPaid(p.id, utr); }, { inline: true, refresh: ['payouts'], done: 'Marked as paid', onDone: () => { setPaying(false); setChosen([]); setUtr(''); } });
  const sum = (rows: Payout[]) => rows.reduce((n, p) => n + p.netPaise, 0);
  return (
    <>
      <Row gap={space.m}><Kpi icon="clock-outline" label="To pay" tint={color.saffron} value={money(sum(pending))} note={plural(pending.length, 'payout')} /><Kpi icon="check-circle-outline" label="Paid" tint={color.green} value={money(sum(all.filter((p) => p.status === 'PAID')))} note="latest 100" /></Row>
      <Button kind="secondary" icon="calendar-sync-outline" title="Make payouts for a period" onPress={() => { make.reset(); setMaking(true); }} />
      <Chips options={[{ value: 'PENDING' as const, label: `To pay (${pending.length})` }, { value: 'PAID' as const, label: 'Paid' }]} value={status} onChange={setStatus} />
      <Loaded query={list}>
        {() => {
          const rows = status === 'PAID' ? all.filter((p) => p.status === 'PAID') : pending;
          if (!rows.length) return <Empty icon="bank-check" title={status === 'PAID' ? 'Nothing paid yet' : 'Nothing to pay'} text="Make payouts settles the completed stays of a past period." />;
          return rows.map((p) => {
            const on = chosen.includes(p.id);
            return (
              <Card key={p.id} style={{ gap: 4 }}>
                <Row gap={space.m}>
                  {status === 'PENDING' ? <Check label="" name={`Choose ${p.lodgeName ?? p.id}`} value={on} onChange={() => setChosen(on ? chosen.filter((x) => x !== p.id) : [...chosen, p.id])} /> : null}
                  <Col grow><T v="strong" lines={1}>{p.lodgeName ?? p.ownerName ?? p.id}</T><T v="small" c={color.slate}>{p.periodLabel} · {plural(p.bookings, 'booking')}</T></Col>
                  <Col style={{ alignItems: 'flex-end' }}><T v="heading">{money(p.netPaise)}</T><Pill tone={TONE[p.status] ?? 'neutral'} label={words(p.status)} /></Col>
                </Row>
                <T v="small" c={color.slate}>Guests paid {money(p.grossPaise)}, commission {p.commissionPct}%, other deductions {money(p.deductionPaise)}</T>
                {p.utr ? <T v="small" c={color.slate}>UTR {p.utr} · {dateTime(p.paidAt)}</T> : null}
              </Card>
            );
          });
        }}
      </Loaded>
      {picked.length && status === 'PENDING' ? <Button icon="check-all" title={`Mark ${plural(picked.length, 'payout')} paid, ${money(sum(picked))}`} onPress={() => { pay.reset(); setPaying(true); }} /> : null}
      <Sheet open={paying} title="Mark as paid" onClose={() => setPaying(false)}>
        <InfoRow bold label={plural(picked.length, 'payout')} value={money(sum(picked))} />
        <T c={color.slate}>Transfer the money from your bank first. Then enter the reference number of the transfer.</T>
        <Field label="Bank reference (UTR)" value={utr} onChange={(v) => setUtr(v.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 22))} autoCapitalize="characters" hint="6 to 22 letters and digits" />
        {pay.error ? <Notice tone="bad">{pay.error}</Notice> : null}
        <Button title="Mark as paid" busy={pay.busy} disabled={utr.length < 6 || !picked.length} onPress={() => pay.run(picked)} />
      </Sheet>
      <Sheet open={making} title="Make payouts" onClose={() => setMaking(false)}>
        <T c={color.slate}>Settles the stays that ended on these dates, one payout per lodge. No stay is settled twice.</T>
        <Row><DateField grow label="From" value={from} max={addDays(today(), -1)} onChange={(d) => { setFrom(d); if (d > to) setTo(d); }} /><DateField grow label="To" value={to} min={from} max={addDays(today(), -1)} onChange={setTo} /></Row>
        {make.error ? <Notice tone="bad">{make.error}</Notice> : null}
        <Button title="Make payouts" busy={make.busy} onPress={() => make.run()} />
      </Sheet>
    </>
  );
}

function Refunds() {
  const [status, setStatus] = useState<string | null>(null);
  const list = usePaged(['refunds', status], (page) => api.admin.refunds(status ?? undefined, page));
  const [open, setOpen] = useState(false);
  const [no, setNo] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const paise = parseRupees(amount);
  const refund = useAction(async () => {
    const found = (await api.admin.bookings({ booking_no: no.trim().toUpperCase() })).items[0];
    if (!found) throw new Error('No booking has this number');
    await api.admin.refundBooking(found.id, paise ?? 0, reason.trim());
  }, { inline: true, refresh: ['refunds', 'bookings', 'booking'], done: 'Refund started', onDone: () => { setOpen(false); setNo(''); setAmount(''); setReason(''); } });
  return (
    <>
      <Button kind="secondary" icon="cash-refund" title="Refund a booking" onPress={() => { refund.reset(); setOpen(true); }} />
      <Chips options={[{ value: null, label: 'All' }, ...['PENDING', 'PROCESSED', 'FAILED'].map((s) => ({ value: s as string | null, label: words(s) }))]} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'cash-refund', title: 'No refunds', text: 'Cancellations and manual refunds show here.' }}>
        {(p) => p.items.map((r) => <Card key={r.id} style={{ gap: 4 }}><Row><T v="strong" style={{ flex: 1 }}>{r.bookingNo}</T><T v="heading">{money(r.amountPaise)}</T></Row><T v="small" c={color.slate}>{r.reason}</T><Row><T v="small" c={color.slate} style={{ flex: 1 }}>{dateTime(r.createdAt)}</T><Pill tone={TONE[r.status] ?? 'neutral'} label={words(r.status)} /></Row></Card>)}
      </Loaded>
      <ShowMore list={list} />
      <Sheet open={open} title="Refund a booking" onClose={() => setOpen(false)}>
        <Field label="Booking number" placeholder="KS2612180001" value={no} onChange={setNo} autoCapitalize="characters" />
        <Field label="Amount" prefix="₹" value={amount} onChange={setAmount} keyboardType="decimal-pad" />
        <Field label="Reason" value={reason} onChange={setReason} maxLength={300} multiline />
        <Notice tone="warn" icon="alert-outline">The money goes back to the guest. This cannot be undone.</Notice>
        {refund.error ? <Notice tone="bad">{refund.error}</Notice> : null}
        <Button kind="danger" title={paise ? `Refund ${money(paise)}` : 'Refund'} busy={refund.busy} disabled={no.trim().length < 6 || !paise || reason.trim().length < 3} onPress={() => refund.run()} />
      </Sheet>
    </>
  );
}

function Payments() {
  const [status, setStatus] = useState<string | null>(null);
  const list = usePaged(['payments', status], (page) => api.admin.payments(status ?? undefined, page));
  return (
    <>
      <Chips options={[{ value: null, label: 'All' }, ...['CAPTURED', 'CREATED', 'FAILED'].map((s) => ({ value: s as string | null, label: words(s) }))]} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'credit-card-outline', title: 'No payments', text: 'Online payments show here.' }}>
        {(p) => p.items.map((x) => <Card key={x.id ?? x.paymentId} style={{ gap: 4 }}><Row><T v="strong" style={{ flex: 1 }}>{x.bookingNo ?? `Booking ${x.bookingId}`}</T><T v="heading">{money(x.amountPaise)}</T></Row><T v="small" c={color.slate}>{[words(x.method), x.gatewayOrderId].filter(Boolean).join(' · ')}</T><Row><T v="small" c={color.slate} style={{ flex: 1 }}>{dateTime(x.createdAt)}</T><Pill tone={TONE[x.status] ?? 'neutral'} label={words(x.status)} /></Row></Card>)}
      </Loaded>
      <ShowMore list={list} />
    </>
  );
}

const TABS = [{ value: 'settle' as const, label: 'Settlements' }, { value: 'refunds' as const, label: 'Refunds' }, { value: 'payments' as const, label: 'Payments' }];
export default function Finance() {
  const [tab, setTab] = useState<'settle' | 'refunds' | 'payments'>('settle');
  return (
    <Page header={<TopBar title="Finance" subtitle={`Today is ${longDate(today())}`} />}>
      <Guard need={['FINANCE_MANAGE']}><Chips options={TABS} value={tab} onChange={setTab} />{tab === 'settle' ? <Settlements /> : tab === 'refunds' ? <Refunds /> : <Payments />}</Guard>
    </Page>
  );
}
