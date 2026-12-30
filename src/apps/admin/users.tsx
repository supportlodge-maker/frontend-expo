import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { plural } from '@/core/format';
import { useDebounced } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Card, Chips, Col, Field, Loaded, Pill, Row, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const STATES = [{ value: null, label: 'All' }, { value: 'ACTIVE', label: 'Active' }, { value: 'BLOCKED', label: 'Blocked' }];
export default function Users() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const q = useDebounced(text.trim());
  const list = useQuery({ queryKey: ['users', q, status], queryFn: () => api.admin.users(q || undefined, status ?? undefined), placeholderData: (old) => old });
  return (
    <Screen title="Users" need={['USER_MANAGE']} onRefresh={list.refetch}>
      <Field label="Search" icon="magnify" placeholder="Name, mobile or email" value={text} onChange={setText} autoCapitalize="none" />
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'account-search-outline', title: 'Nobody found', text: 'Try part of the name or the mobile number.' }}>
        {(p) => (
          <>
            <T v="small" c={color.slate}>{p.total > p.items.length ? `${p.items.length} of ${plural(p.total, 'user')}. Search to narrow down.` : plural(p.total, 'user')}</T>
            {p.items.map((u) => (
              <Card key={u.id} pad={14} label={`${u.name ?? 'User'}, open`} onPress={() => router.push({ pathname: '/user/[id]', params: { id: u.id } })}>
                <Row gap={space.m}><Col style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: color.indigoTint, alignItems: 'center', justifyContent: 'center' }}><T v="heading" c={color.royal}>{(u.name?.[0] ?? '?').toUpperCase()}</T></Col><Col grow><T v="strong" lines={1}>{u.name || 'No name yet'}</T><T v="small" c={color.slate} lines={1}>{[u.mobile, u.email].filter(Boolean).join(' · ') || 'No contact'}</T></Col>{u.status !== 'ACTIVE' ? <Pill tone="bad" label="Blocked" /> : null}</Row>
              </Card>
            ))}
          </>
        )}
      </Loaded>
    </Screen>
  );
}
