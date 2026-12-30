import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { addDays, dayMonth, digits, longDate, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import type { LodgeOffer } from '@/api/types';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { DateField } from '@/ui/dates';
import { ConfirmSheet } from '@/ui/shared';
import { Button, Card, Chip, Empty, Field, Loaded, Notice, Pill, Row, Section, Sheet, T, Toggle } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const TEMPLATES: [string, number][] = [['Weekday saver', 10], ['Monsoon offer', 15], ['Last-minute deal', 20], ['Long stay offer', 12]];

function Offers({ lodgeId }: { lodgeId: number }) {
  const list = useQuery({ queryKey: ['offers'], queryFn: api.owner.offers });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LodgeOffer | null>(null);
  const [gone, setGone] = useState<LodgeOffer | null>(null);
  const [title, setTitle] = useState('');
  const [pct, setPct] = useState('');
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(addDays(today(), 14));
  const add = useAction(() => (editing
    ? api.owner.updateOffer(editing.offerId, { title: title.trim(), discountPct: Number(pct), validTo: to })
    : api.owner.addOffer({ lodgeId, title: title.trim(), discountPct: Number(pct), validFrom: from, validTo: to })), { inline: true, done: () => (editing ? 'Offer saved' : 'Offer added'), refresh: ['offers', 'lodge'], onDone: () => { setOpen(false); setTitle(''); setPct(''); } });
  const toggle = useAction((o: { id: number; on: boolean }) => api.owner.updateOffer(o.id, { active: o.on }), { refresh: ['offers', 'lodge'], done: (_, o) => (o.on ? 'Offer is on' : 'Offer is off') });
  const remove = useAction((o: LodgeOffer) => api.owner.removeOffer(o.offerId), { inline: true, refresh: ['offers', 'lodge'], done: 'Offer deleted', onDone: () => setGone(null) });
  const start = (name = '', n = 0) => { setEditing(null); setTitle(name); setPct(n ? String(n) : ''); setFrom(today()); setTo(addDays(today(), 14)); add.reset(); setOpen(true); };
  const edit = (o: LodgeOffer) => { setEditing(o); setTitle(o.title); setPct(String(o.discountPct)); setFrom(o.validFrom); setTo(o.validTo); add.reset(); setOpen(true); };
  const earliest = from > today() ? from : today();
  return (
    <View style={{ gap: space.l }}>
      <Section title="Start from an idea"><Row wrap>{TEMPLATES.map(([name, n]) => <Chip key={name} icon="tag-plus-outline" label={`${name}, ${n}%`} onPress={() => start(name, n)} />)}</Row></Section>
      <Button title="New offer" icon="plus" onPress={() => start()} />
      <Loaded query={list}>
        {(all) => {
          const mine = all.filter((o) => o.lodgeId === lodgeId);
          return mine.length ? mine.map((o) => {
            const ended = o.validTo < today();
            const state = ended ? 'Ended' : !o.active ? 'Off' : o.validFrom > today() ? `Starts ${dayMonth(o.validFrom)}` : 'Running';
            return (
              <Card key={o.offerId} style={{ gap: 6 }}>
                <Row><T v="heading" style={{ flex: 1 }}>{o.title}</T><Pill tone={state === 'Running' ? 'good' : 'neutral'} label={state} /></Row>
                <T v="title" c={color.saffron}>{o.discountPct}% off</T><T v="small" c={color.slate}>{longDate(o.validFrom)} – {longDate(o.validTo)}</T>
                {ended ? null : <Toggle label="Show to guests" value={!!o.active} disabled={toggle.busy} onChange={(on) => toggle.run({ id: o.offerId, on })} />}
                <Row>{ended ? null : <Button grow small kind="secondary" icon="pencil-outline" title="Edit" onPress={() => edit(o)} />}<Button grow small kind="danger" title="Delete" onPress={() => { remove.reset(); setGone(o); }} /></Row>
              </Card>
            );
          }) : <Empty icon="tag-outline" title="No offers yet" text="A small discount helps you fill quiet nights. Guests see it on your lodge." />;
        }}
      </Loaded>
      <Sheet open={open} title={editing ? 'Edit offer' : 'New offer'} onClose={() => setOpen(false)}>
        <Field label="Name" placeholder="Monsoon offer" value={title} onChange={setTitle} maxLength={80} />
        <Field label="Discount, %" value={pct} onChange={(v) => setPct(digits(v, 2))} keyboardType="number-pad" hint="1 to 50" />
        <Row>{editing ? null : <DateField grow label="First night" value={from} min={today()} onChange={(d) => { setFrom(d); if (d > to) setTo(d); }} />}<DateField grow label="Last night" value={to} min={earliest} onChange={setTo} /></Row>
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title={editing ? 'Save' : 'Add offer'} busy={add.busy} disabled={title.trim().length < 3 || !(Number(pct) >= 1 && Number(pct) <= 50)} onPress={() => add.run()} />
      </Sheet>
      <ConfirmSheet open={!!gone} danger title={`Delete ${gone?.title ?? 'this offer'}?`} text="Guests no longer get this discount. Bookings already made keep their price." confirm="Delete" busy={remove.busy} error={remove.error} onClose={() => setGone(null)} onConfirm={() => gone && remove.run(gone)} />
    </View>
  );
}
export default function OffersPage() {
  return <LodgePage title="Offers">{(l) => <Offers key={l.id} lodgeId={l.id} />}</LodgePage>;
}
