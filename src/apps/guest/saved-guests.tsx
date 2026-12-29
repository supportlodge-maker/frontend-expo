import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Button, Card, Chip, Col, Field, IconButton, Loaded, Notice, Page, Row, Sheet, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const GENDERS: Record<string, string> = { F: 'Female', M: 'Male', O: 'Other' };

export default function SavedGuests() {
  const router = useRouter();
  const list = useQuery({ queryKey: ['guests'], queryFn: api.guest.guests });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const add = useAction(() => api.guest.addGuest({ name: name.trim(), ...(age ? { age: Number(age) } : {}), gender }), {
    refresh: ['guests'], inline: true, done: 'Guest saved', onDone: () => { setOpen(false); setName(''); setAge(''); setGender(''); },
  });
  const remove = useAction((id: number) => api.guest.removeGuest(id), { refresh: ['guests'], done: 'Guest removed' });
  return (
    <Page header={<TopBar title="Saved guests" onBack={() => router.back()} />} onRefresh={list.refetch} gap={space.m} footer={<Button icon="plus" title="Add a guest" onPress={() => setOpen(true)} />}>
      <Loaded query={list} empty={{ when: (d) => !d.length, icon: 'account-multiple-outline', title: 'No saved guests', text: 'Save the people you book for, and pick them at checkout.' }}>
        {(items) => items.map((g) => <Card key={g.id} pad={12}><Row><Col grow><T v="strong">{g.name}</T><T v="small" c={color.slate}>{[g.age ? `${g.age} years` : '', GENDERS[g.gender ?? ''] ?? ''].filter(Boolean).join(' · ')}</T></Col><IconButton name="trash-can-outline" label={`Remove ${g.name}`} tint={color.red} onPress={() => remove.run(g.id)} /></Row></Card>)}
      </Loaded>
      <Sheet open={open} title="Add a guest" onClose={() => setOpen(false)}>
        <Field label="Full name, as on the ID" value={name} onChange={setName} maxLength={80} />
        <Field label="Age (optional)" value={age} onChange={(v) => setAge(digits(v, 3))} keyboardType="number-pad" />
        <Row wrap>{Object.entries(GENDERS).map(([v, l]) => <Chip key={v} label={l} on={gender === v} onPress={() => setGender(gender === v ? '' : v)} />)}</Row>
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title="Save guest" busy={add.busy} disabled={name.trim().length < 2 || !gender} onPress={() => add.run()} />
      </Sheet>
    </Page>
  );
}
