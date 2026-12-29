import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { LodgeDetail } from '@/api/types';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { amenityIcon } from '@/ui/amenities';
import { Button, Check, Icon, Loaded, Menu, Notice, Row, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

function Form({ d }: { d: LodgeDetail }) {
  const all = useQuery({ queryKey: ['amenities'], queryFn: api.common.amenities });
  const [codes, setCodes] = useState(d.amenities);
  const save = useAction(() => api.owner.setAmenities(d.id, codes), { done: 'Amenities saved', refresh: ['lodge'], inline: true });
  return (
    <>
      <T c={color.slate}>Guests filter by these, so tick everything your lodge has.</T>
      <Loaded query={all}>
        {(list) => <Menu>{list.map((a) => (
          <Row key={a.code} gap={space.m} style={{ paddingHorizontal: 14, paddingVertical: 4 }}><Icon name={amenityIcon(a.code)} tint={color.royal} /><T style={{ flex: 1 }}>{a.name}</T><Check label="" name={a.name} value={codes.includes(a.code)} onChange={(on) => setCodes(on ? [...codes, a.code] : codes.filter((c) => c !== a.code))} /></Row>
        ))}</Menu>}
      </Loaded>
      {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
      <Button title={`Save (${codes.length})`} busy={save.busy} onPress={() => save.run()} />
    </>
  );
}
export default function Amenities() {
  return <LodgePage title="Amenities">{(_, d) => <Form key={d.id} d={d} />}</LodgePage>;
}
