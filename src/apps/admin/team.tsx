import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { View } from 'react-native';

import type { SubAdmin } from '@/api/types';
import { words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isEmail } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { ROLES } from '@/features/admin/access';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Check, Col, Field, Loaded, Notice, Pill, Row, Sheet, T } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

function RolePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <Card pad={12}>
      {ROLES.map((r) => {
        const on = value.includes(r.value);
        return <Row key={r.value} gap={space.s}><Check label="" name={r.label} value={on} onChange={() => onChange(on ? value.filter((x) => x !== r.value) : [...value, r.value])} /><Col grow style={{ paddingVertical: 6 }}><T v="strong">{r.label}</T><T v="small" c={color.slate}>{r.hint}</T></Col></Row>;
      })}
    </Card>
  );
}

export default function Team() {
  const { me } = useSession();
  const list = useQuery({ queryKey: ['team'], queryFn: api.admin.staff });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SubAdmin | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roles, setRoles] = useState<string[]>([]);
  const [secret, setSecret] = useState<{ code: string; email: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const add = useAction(() => api.admin.addStaff({ email: email.trim().toLowerCase(), name: name.trim(), password, roles }), {
    inline: true, refresh: ['team'], onDone: (r) => { setSecret({ code: r.totpSecret, email: email.trim().toLowerCase() }); setCopied(false); setAdding(false); setName(''); setEmail(''); setPassword(''); setRoles([]); },
  });
  const save = useAction(() => api.admin.setRoles(editing?.id ?? 0, roles), { inline: true, refresh: ['team'], done: 'Roles saved. This person signs in again.', onDone: () => setEditing(null) });
  const [gone, setGone] = useState<SubAdmin | null>(null);
  const remove = useAction((a: SubAdmin) => api.admin.removeStaff(a.id), { inline: true, refresh: ['team'], done: 'Login switched off', onDone: () => setGone(null) });
  const problem = name.trim().length < 2 ? 'Enter the name' : !isEmail(email.trim()) ? 'Enter a valid email address' : password.length < 12 ? 'The password needs at least 12 characters' : !roles.length ? 'Choose at least one role' : null;
  return (
    <Screen title="Sub-admins" need={['STAFF_MANAGE']} onRefresh={list.refetch}>
      <Button icon="account-plus-outline" title="Add a sub-admin" onPress={() => { add.reset(); setRoles([]); setAdding(true); }} />
      <Loaded query={list}>
        {(all) => all.map((a) => (
          <Card key={a.id} style={{ gap: space.s }}>
            <Row><Col grow><T v="strong">{a.name}{a.id === me?.id ? ' (you)' : ''}</T><T v="small" c={color.slate}>{a.email}</T></Col><Pill tone={a.role === 'ADMIN' ? 'info' : a.status === 'ACTIVE' ? 'good' : 'neutral'} label={a.role === 'ADMIN' ? 'Super admin' : words(a.status)} /></Row>
            {a.role !== 'ADMIN' ? <><T v="small" c={color.slate}>Can use: {a.permissions.map((p) => words(p).replace(/ (manage|view)$/, '')).join(', ') || 'nothing yet'}</T>{a.status === 'ACTIVE' ? <Row><Button grow small kind="secondary" title="Change roles" onPress={() => { save.reset(); setRoles(a.roles ?? []); setEditing(a); }} /><Button grow small kind="danger" title="Switch off" onPress={() => { remove.reset(); setGone(a); }} /></Row> : null}</> : null}
          </Card>
        ))}
      </Loaded>
      <Sheet open={adding} title="Add a sub-admin" onClose={() => setAdding(false)}>
        <Field label="Name" value={name} onChange={setName} maxLength={80} />
        <Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Password" value={password} onChange={setPassword} autoCapitalize="none" autoCorrect={false} hint={`${password.length} of at least 12 characters`} />
        <RolePicker value={roles} onChange={setRoles} />
        {add.error ? <Notice tone="bad">{add.error}</Notice> : problem && name ? <Notice tone="neutral">{problem}</Notice> : null}
        <Button title="Add" busy={add.busy} disabled={!!problem} onPress={() => add.run()} />
      </Sheet>
      <Sheet open={!!editing} title={`Roles of ${editing?.name ?? ''}`} onClose={() => setEditing(null)}>
        <T c={color.slate}>Choose every role this person needs. These replace the present ones, and the person is signed out.</T>
        <RolePicker value={roles} onChange={setRoles} />
        {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
        <Button title="Save roles" busy={save.busy} disabled={!roles.length} onPress={() => save.run()} />
      </Sheet>
      <ConfirmSheet open={!!gone} danger title={`Switch off ${gone?.name ?? ''}?`} text="They are signed out at once and cannot sign in again. The app has no button to switch the login on again." confirm="Switch off" busy={remove.busy} error={remove.error} onClose={() => setGone(null)} onConfirm={() => gone && remove.run(gone)} />
      <Sheet open={!!secret} title="Set up the sign-in code" onClose={() => setSecret(null)}>
        <T>Add this key for {secret?.email} in an authenticator app such as Google Authenticator. It gives the 6-digit code for every sign-in.</T>
        <View style={{ backgroundColor: color.indigoTint, borderRadius: 14, padding: space.l }}><T v="heading" center c={color.indigo} style={{ letterSpacing: 2 }}>{secret?.code.match(/.{1,4}/g)?.join(' ')}</T></View>
        <Button kind="secondary" icon={copied ? 'check' : 'content-copy'} title={copied ? 'Copied' : 'Copy key'} onPress={() => { void Clipboard.setStringAsync(secret?.code ?? '').then(() => setCopied(true)); }} />
        <Notice tone="warn" icon="alert-outline">This key is shown only once. Give it to the person in a safe way.</Notice>
        <Button title="I have saved it" onPress={() => setSecret(null)} />
      </Sheet>
    </Screen>
  );
}
