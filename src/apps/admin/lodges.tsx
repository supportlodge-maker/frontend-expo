import { useState } from 'react';

import { plural } from '@/core/format';
import { usePaged } from '@/core/hooks';
import { api } from '@/core/services';
import { LodgeRow, Screen } from '@/features/admin/pieces';
import { Chips, Empty, Field, Loaded, ShowMore, T } from '@/ui/kit';
import { PickerField, useCities } from '@/ui/shared';
import { color } from '@/ui/theme';

const STATES = [{ value: null, label: 'All' }, { value: 'LIVE', label: 'Live' }, { value: 'PENDING_APPROVAL', label: 'Waiting' }, { value: 'DRAFT', label: 'Drafts' }, { value: 'SUSPENDED', label: 'Suspended' }, { value: 'REJECTED', label: 'Rejected' }, { value: 'OFFLINE', label: 'Paused' }];
export default function Lodges() {
  const cities = useCities();
  const [status, setStatus] = useState<string | null>(null);
  const [city, setCity] = useState(0);
  const [text, setText] = useState('');
  const list = usePaged(['lodges', status, city], (page) => api.admin.lodges({ status: status ?? undefined, city_id: city || undefined, page }));
  return (
    <Screen title="All lodges" need={['LODGE_MANAGE']} onRefresh={list.refetch}>
      <Field label="Search" icon="magnify" placeholder="Lodge or area" value={text} onChange={setText} />
      <PickerField label="City" value={city} options={[{ value: 0, label: 'All cities' }, ...(cities.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} onChange={setCity} />
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list}>
        {(p) => {
          const rows = p.items.filter((l) => `${l.name} ${l.area}`.toLowerCase().includes(text.trim().toLowerCase()));
          return rows.length ? <><T v="small" c={color.slate}>{plural(rows.length, 'lodge')}{p.total > p.items.length ? ` of the first ${p.items.length}. Show more at the end of the list, or choose a city.` : ''}</T>{rows.map((l) => <LodgeRow key={l.id} l={l}><T v="label" c={color.slate}>Commission {l.commissionPct}%{l.reviewCount ? ` · ★ ${l.rating}` : ''}</T></LodgeRow>)}</> : <Empty icon="home-search-outline" title="No lodge found" text="Change the search or the filters." />;
        }}
      </Loaded>
      <ShowMore list={list} />
    </Screen>
  );
}
