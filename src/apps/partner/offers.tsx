import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { addDays, dayMonth, digits, longDate, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { DateField } from '@/ui/dates';
import { Button, Card, Chip, Empty, Field, Loaded, Notice, Pill, Row, Section, Sheet, T, Toggle } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const TEMPLATES: [string, number][] = [['Weekday saver', 10], ['Monsoon offer', 15], ['Last-minute deal', 20], ['Long stay offer', 12]];

function Offers({ lodgeId }: { lodgeId: number }) {
  const list = useQuery({ queryKey: ['offers'], queryFn: api.owner.offers });
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [pct, setPct] = useState('');
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(addDays(today(), 14));
  const add = useAction(() => api.owner.addOffer({ lodgeId, title: title.trim(), discountPct: Number(pct), validFrom: from, validTo: to }), { inline: true, done: 'Offer added', refresh: ['offers', 'lodge'], onDone: () => { setOpen(false); setTitle(''); setPct(''); } });
  const toggle = useAction((o: { id: number; on: boolean }) => api.owner.setOfferActive(o.id, o.on), { refresh: ['offers', 'lodge'], done: (_, o) => (o.on ? 'Offer is on' : 'Offer is off') });
  const start = (name = '', n = 0) => { setTitle(name); setPct(n ? String(n) : ''); add.reset(); setOpen(true); };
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
              </Card>
            );
          }) : <Empty icon="tag-outline" title="No offers yet" text="A small discount helps you fill quiet nights. Guests see it on your lodge." />;
        }}
      </Loaded>
      <Sheet open={open} title="New offer" onClose={() => setOpen(false)}>
        <Field label="Name" placeholder="Monsoon offer" value={title} onChange={setTitle} maxLength={80} />
        <Field label="Discount, %" value={pct} onChange={(v) => setPct(digits(v, 2))} keyboardType="number-pad" hint="1 to 50" />
        <Row><DateField grow label="First night" value={from} min={today()} onChange={(d) => { setFrom(d); if (d > to) setTo(d); }} /><DateField grow label="Last night" value={to} min={from} onChange={setTo} /></Row>
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title="Add offer" busy={add.busy} disabled={title.trim().length < 3 || !(Number(pct) >= 1 && Number(pct) <= 50)} onPress={() => add.run()} />
      </Sheet>
    </View>
  );
}
export default function OffersPage() {
  return <LodgePage title="Offers">{(l) => <Offers key={l.id} lodgeId={l.id} />}</LodgePage>;
}
