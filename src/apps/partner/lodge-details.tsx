import { useState } from 'react';

import type { LodgeDetail } from '@/api/types';
import { useAction } from '@/core/hooks';
import { lodgeDraftProblem } from '@/core/rules';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { LodgeForm } from '@/features/partner/LodgeForm';
import { Button, Notice } from '@/ui/kit';

function Form({ d }: { d: LodgeDetail }) {
  const [draft, setDraft] = useState({ name: d.name, cityId: d.cityId, area: d.area, phone: (d.phone ?? '').replace(/\D/g, '').slice(-10), description: d.description });
  const problem = lodgeDraftProblem(draft);
  const save = useAction(() => api.owner.updateLodge(d.id, { name: draft.name.trim(), area: draft.area.trim(), phone: draft.phone, description: draft.description.trim() }), { done: 'Saved', refresh: ['lodge', 'lodges'], inline: true });
  return (
    <>
      <LodgeForm value={draft} onChange={setDraft} fixedCity />
      {problem ?? save.error ? <Notice tone={save.error ? 'bad' : 'neutral'}>{problem ?? save.error}</Notice> : null}
      <Button title="Save" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />
    </>
  );
}
export default function LodgeDetails() {
  return <LodgePage title="Name and description">{(_, d) => <Form key={d.id} d={d} />}</LodgePage>;
}
