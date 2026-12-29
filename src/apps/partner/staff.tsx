import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import type { Staff } from '@/api/types';
import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { useLodges } from '@/features/partner/lodge';
import { Button, Card, Check, Field, Loaded, Notice, Page, Pill, Row, Sheet, T, TopBar } from '@/ui/kit';
import { ConfirmSheet, PickerField } from '@/ui/shared';
import { color } from '@/ui/theme';

const ALLOW: [string, string][] = [['VIEW_BOOKINGS', 'See bookings'], ['CHECK_IN', 'Accept, check in and check out'], ['WALK_IN', 'Add walk-in guests'], ['MANAGE_CALENDAR', 'Change prices and block rooms']];
const START = ['VIEW_BOOKINGS', 'CHECK_IN', 'WALK_IN'];

export default function StaffPage() {
  const router = useRouter();
  const { list: lodges, lodge } = useLodges();
  const list = useQuery({ queryKey: ['staff'], queryFn: api.owner.staff });
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState<Staff | null>(null);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [place, setPlace] = useState<number | null>(null);
  const [allowed, setAllowed] = useState(START);
  const at = place ?? lodge?.id ?? null;
  const add = useAction(() => api.owner.addStaff({ name: name.trim(), mobile, lodgeId: at!, permissions: allowed }), { inline: true, done: 'Staff login added', refresh: ['staff'], onDone: () => { setOpen(false); setName(''); setMobile(''); setAllowed(START); } });
  const remove = useAction((s: Staff) => api.owner.removeStaff(s.staffId), { inline: true, done: 'Login removed', refresh: ['staff'], onDone: () => setGone(null) });
  return (
    <Page header={<TopBar title="Staff logins" onBack={() => router.back()} />} onRefresh={list.refetch}>
      <T c={color.slate}>Reception signs in to this app with its own number. They never see earnings or bank details.</T>
      <Button title="Add a staff login" icon="account-plus-outline" onPress={() => { add.reset(); setOpen(true); }} />
      <Loaded query={list} empty={{ when: (d) => !d.length, icon: 'account-group-outline', title: 'No staff logins yet', text: 'Add your reception so they can check guests in.' }}>
        {(all) => all.map((s) => (
          <Card key={s.staffId} style={{ gap: 8 }}>
            <Row><T v="heading" style={{ flex: 1 }}>{s.name}</T><Button small kind="danger" title="Remove" onPress={() => { remove.reset(); setGone(s); }} /></Row>
            <T v="small" c={color.slate}>+91 {s.mobile}{s.lodgeId ? ` · ${lodges.data?.find((l) => l.id === s.lodgeId)?.name ?? ''}` : ''}</T>
            <Row wrap gap={6}>{ALLOW.filter(([k]) => s.permissions.includes(k)).map(([k, label]) => <Pill key={k} label={label} />)}</Row>
          </Card>
        ))}
      </Loaded>
      <Sheet open={open} title="Add a staff login" onClose={() => setOpen(false)}>
        <Field label="Name" value={name} onChange={setName} maxLength={80} />
        <Field label="Mobile number" prefix="+91" value={mobile} onChange={(v) => setMobile(digits(v, 10))} keyboardType="phone-pad" />
        <PickerField label="Works at" value={at} options={(lodges.data ?? []).map((l) => ({ value: l.id, label: l.name, hint: l.area }))} onChange={setPlace} />
        <Card pad={12}>{ALLOW.map(([k, label]) => <Check key={k} label={label} value={allowed.includes(k)} onChange={(on) => setAllowed(on ? [...allowed, k] : allowed.filter((x) => x !== k))} />)}</Card>
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title="Add login" busy={add.busy} disabled={name.trim().length < 2 || !isMobile(mobile) || !at || !allowed.length} onPress={() => add.run()} />
      </Sheet>
      <ConfirmSheet open={!!gone} danger title={`Remove ${gone?.name ?? ''}?`} text="They are signed out at once and cannot sign in again." confirm="Remove" busy={remove.busy} error={remove.error} onClose={() => setGone(null)} onConfirm={() => gone && remove.run(gone)} />
    </Page>
  );
}
