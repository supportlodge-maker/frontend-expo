import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Amenity } from '@/api/types';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { amenityIcon } from '@/ui/amenities';
import { Button, Field, Loaded, Menu, MenuRow, Notice, Sheet, T } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color } from '@/ui/theme';

export default function Amenities() {
  const list = useQuery({ queryKey: ['amenities'], queryFn: api.common.amenities });
  const [open, setOpen] = useState<Amenity | 'new' | null>(null);
  const [removing, setRemoving] = useState<Amenity | null>(null);
  const [name, setName] = useState('');
  const code = name.trim().toUpperCase().replace(/[^A-Z]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);
  const save = useAction(() => (open === 'new' || !open ? api.admin.addAmenity(code, name.trim()) : api.admin.updateAmenity(open.code, { name: name.trim() })), { inline: true, refresh: ['amenities'], done: 'Amenity saved', onDone: () => setOpen(null) });
  const remove = useAction((c: string) => api.admin.updateAmenity(c, { active: false }), { inline: true, refresh: ['amenities'], done: 'Amenity removed', onDone: () => setRemoving(null) });
  const start = (a: Amenity | 'new') => { save.reset(); setName(a === 'new' ? '' : a.name); setOpen(a); };
  return (
    <Screen title="Amenities" need={['MASTER_MANAGE']} onRefresh={list.refetch}>
      <T c={color.slate}>Owners tick these for their lodge, and guests filter by them.</T>
      <Button icon="plus" title="Add an amenity" onPress={() => start('new')} />
      <Loaded query={list}>{(all) => <Menu>{all.map((a) => <MenuRow key={a.code} icon={amenityIcon(a.code)} title={a.name} onPress={() => start(a)} />)}</Menu>}</Loaded>
      <Sheet open={!!open} title={open === 'new' ? 'Add an amenity' : 'Edit amenity'} onClose={() => setOpen(null)}>
        <Field label="Name" placeholder="Swimming pool" value={name} onChange={setName} maxLength={60} />
        {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
        <Button title="Save" busy={save.busy} disabled={name.trim().length < 2 || code.length < 2} onPress={() => save.run()} />
        {open && open !== 'new' ? <Button kind="danger" title="Remove" onPress={() => { remove.reset(); setRemoving(open); setOpen(null); }} /> : null}
      </Sheet>
      <ConfirmSheet open={!!removing} danger title={`Remove ${removing?.name ?? ''}?`} text="Owners and guests no longer see it, and it leaves this list." confirm="Remove" busy={remove.busy} error={remove.error} onClose={() => setRemoving(null)} onConfirm={() => removing && remove.run(removing.code)} />
    </Screen>
  );
}
