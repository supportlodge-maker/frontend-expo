import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAction } from '@/core/hooks';
import { lodgeDraftProblem } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { useLodges } from '@/features/partner/lodge';
import { EMPTY_DRAFT, LodgeForm } from '@/features/partner/LodgeForm';
import { Button, Notice, Page, T, TopBar } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function AddLodge() {
  const router = useRouter();
  const { me } = useSession();
  const { pick } = useLodges();
  const [draft, setDraft] = useState({ ...EMPTY_DRAFT, phone: (me?.mobile ?? '').slice(-10) });
  const problem = lodgeDraftProblem(draft);
  const save = useAction(() => api.owner.createLodge({ ...draft, name: draft.name.trim(), area: draft.area.trim(), description: draft.description.trim() }), {
    inline: true, refresh: ['lodges'], done: 'Draft saved. Now add its location, photos and rooms.', onDone: (r) => { pick(r.id); router.replace('/lodge'); },
  });
  return (
    <Page header={<TopBar title="Add a lodge" onBack={() => router.back()} />} footer={<Button title="Save as a draft" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />}>
      <T c={color.slate}>It starts as a draft. Guests see it only after our team approves it.</T>
      <LodgeForm value={draft} onChange={setDraft} />
      {problem && draft.name ? <Notice tone="neutral" icon="information-outline">{problem}</Notice> : null}
      {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
    </Page>
  );
}
