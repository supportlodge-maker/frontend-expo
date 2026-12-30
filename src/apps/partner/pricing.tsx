import { useState } from 'react';
import { View } from 'react-native';

import type { RoomType } from '@/api/types';
import { addDays, daysBetween, digits, money, plural, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { priceInRange, raised, rangeProblem } from '@/core/rules';
import { api } from '@/core/services';
import { LodgePage, useRoomTypes } from '@/features/partner/lodge';
import { DateField } from '@/ui/dates';
import { Button, Card, Chip, Empty, Field, InfoRow, Loaded, Notice, Row, Section, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const STEPS = [10, 15, 20, 30, 50];

function Percent({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <><Row wrap>{STEPS.map((n) => <Chip key={n} label={`+${n}%`} on={value === String(n)} onPress={() => onChange(String(n))} />)}</Row><Field label="Or another increase, %" value={value} onChange={(v) => onChange(digits(v, 3))} keyboardType="number-pad" /></>;
}

function Form({ rooms }: { rooms: RoomType[] }) {
  const [picked, setPicked] = useState<number[]>(rooms.map((r) => r.id));
  const [weekend, setWeekend] = useState('20');
  const [season, setSeason] = useState('30');
  const [from, setFrom] = useState(addDays(today(), 1));
  const [to, setTo] = useState(addDays(today(), 3));
  const chosen = rooms.filter((r) => picked.includes(r.id));
  const refresh = ['room-types', 'lodge', 'calendar'];
  const saveWeekend = useAction(() => Promise.all(chosen.map((r) => api.owner.setPricingRules(r.id, [{ ruleType: 'WEEKEND', valuePct: Number(weekend) }]))), { refresh, inline: true, done: 'Weekend prices saved' });
  const saveSeason = useAction(() => Promise.all(chosen.map((r) => api.owner.setPrice(r.id, from, addDays(to, 1), raised(r.basePricePaise, Number(season))))), { refresh, inline: true, done: 'Prices saved for these nights' });
  const range = rangeProblem(from, to);
  const tooHigh = (v: string) => { const r = chosen.find((x) => !priceInRange(raised(x.basePricePaise, Number(v || 0)))); return r ? `${r.name} would cost more than ₹1,00,000 a night. Choose a smaller increase.` : null; };
  const ok = (v: string) => Number(v) >= 1 && Number(v) <= 300 && chosen.length > 0 && !tooHigh(v);
  const preview = (pct: string) => chosen.map((r) => <InfoRow key={r.id} label={`${r.name} (${money(r.basePricePaise)})`} value={money(raised(r.basePricePaise, Number(pct || 0)))} />);
  return (
    <View style={{ gap: space.xl }}>
      <Section title="Apply to"><Row wrap>{rooms.map((r) => <Chip key={r.id} label={r.name} on={picked.includes(r.id)} onPress={() => setPicked(picked.includes(r.id) ? picked.filter((x) => x !== r.id) : [...picked, r.id])} />)}</Row></Section>
      <Section title="Every weekend">
        <Card style={{ gap: space.m }}>
          <T v="small" c={color.slate}>Friday and Saturday nights, above your normal price.</T>
          <Percent value={weekend} onChange={setWeekend} />
          <View>{preview(weekend)}</View>
          {tooHigh(weekend) || saveWeekend.error ? <Notice tone="bad">{tooHigh(weekend) ?? saveWeekend.error}</Notice> : null}
          <Button title="Save weekend prices" busy={saveWeekend.busy} disabled={!ok(weekend)} onPress={() => saveWeekend.run()} />
        </Card>
      </Section>
      <Section title="Festival or season">
        <Card style={{ gap: space.m }}>
          <Row><DateField grow label="First night" value={from} min={today()} onChange={(d) => { setFrom(d); if (d > to) setTo(d); }} /><DateField grow label="Last night" value={to} min={from} onChange={setTo} /></Row>
          <Percent value={season} onChange={setSeason} />
          <View>{preview(season)}</View>
          {range || tooHigh(season) || saveSeason.error ? <Notice tone="bad">{range ?? tooHigh(season) ?? saveSeason.error}</Notice> : null}
          <Button title={range ? 'Save' : `Save for ${plural(daysBetween(from, to) + 1, 'night')}`} busy={saveSeason.busy} disabled={!ok(season) || !!range} onPress={() => saveSeason.run()} />
          <T v="small" c={color.slate}>These nights get a gold border in the calendar. You can go back to the normal price there.</T>
        </Card>
      </Section>
    </View>
  );
}
function Load({ lodgeId }: { lodgeId: number }) {
  const rooms = useRoomTypes(lodgeId);
  return <Loaded query={rooms}>{(r) => (r.length ? <Form rooms={r} /> : <Empty icon="bed-outline" title="No room types yet" text="Add a room type first." />)}</Loaded>;
}
export default function Pricing() {
  return <LodgePage title="Weekend and season prices">{(l) => <Load key={l.id} lodgeId={l.id} />}</LodgePage>;
}
