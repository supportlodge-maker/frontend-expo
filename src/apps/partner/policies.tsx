import { useState } from 'react';

import type { LodgeDetail } from '@/api/types';
import { clock12 } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { Button, Card, Field, Notice, Row, T, Toggle } from '@/ui/kit';
import { PickerField } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

function Form({ d }: { d: LodgeDetail }) {
  const [v, setV] = useState({ checkInTime: d.checkInTime, checkOutTime: d.checkOutTime, coupleFriendly: d.coupleFriendly, payAtLodge: d.payAtLodge, instantConfirm: d.instantConfirm });
  const [rules, setRules] = useState(d.houseRules.join('\n'));
  const lines = rules.split('\n').map((r) => r.trim()).filter(Boolean);
  const save = useAction(() => api.owner.setPolicies(d.id, { ...v, houseRules: lines }), { done: 'Saved', refresh: ['lodge'], inline: true });
  const times = [...new Set([...TIMES, d.checkInTime, d.checkOutTime])].sort().map((t) => ({ value: t, label: clock12(t) }));
  const problem = lines.length > 20 ? 'Keep it to 20 rules or fewer' : lines.some((r) => r.length > 200) ? 'Keep each rule under 200 characters' : null;
  return (
    <>
      <Card style={{ gap: space.m }}>
        <PickerField label="Check-in from" value={v.checkInTime} options={times} onChange={(checkInTime) => setV({ ...v, checkInTime })} />
        <PickerField label="Check-out by" value={v.checkOutTime} options={times} onChange={(checkOutTime) => setV({ ...v, checkOutTime })} />
      </Card>
      <Card>
        <Toggle label="Instant confirmation" hint="Paid bookings are confirmed without your answer" value={v.instantConfirm} onChange={(instantConfirm) => setV({ ...v, instantConfirm })} />
        <Toggle label="Pay at the lodge" hint="Guests may pay at your reception" value={v.payAtLodge} onChange={(payAtLodge) => setV({ ...v, payAtLodge })} />
        <Toggle label="Couple friendly" hint="Unmarried couples with ID are welcome" value={v.coupleFriendly} onChange={(coupleFriendly) => setV({ ...v, coupleFriendly })} />
      </Card>
      <Card><Field label="Other house rules, one on each line" value={rules} onChange={setRules} multiline placeholder={'No smoking in rooms\nVisitors until 9 PM'} /></Card>
      <Row><T v="small" c={color.slate}>Every guest shows a photo ID at check-in. That rule always applies.</T></Row>
      {problem ?? save.error ? <Notice tone="bad">{problem ?? save.error}</Notice> : null}
      <Button title="Save" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />
    </>
  );
}
export default function Policies() {
  return <LodgePage title="Times and house rules">{(_, d) => <Form key={d.id} d={d} />}</LodgePage>;
}
