import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AgentApplication } from '@/api/types';
import { callPhone } from '@/core/device';
import { dateTime } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Chips, Loaded, Notice, Row, T } from '@/ui/kit';
import { ConfirmSheet, ReasonSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const STATES = [{ value: 'SUBMITTED', label: 'New' }, { value: 'APPROVED', label: 'Approved' }, { value: 'REJECTED', label: 'Rejected' }];
export default function Agents() {
  const [status, setStatus] = useState('SUBMITTED');
  const [ask, setAsk] = useState<{ a: AgentApplication; ok: boolean } | null>(null);
  const list = useQuery({ queryKey: ['agents', status], queryFn: () => api.admin.agents(status) });
  const decide = useAction((reason: string | undefined) => api.admin.decideAgent(ask?.a.id ?? 0, !!ask?.ok, reason), { inline: true, refresh: ['agents'], done: () => (ask?.ok ? 'Approved. Now add the login under Sub-admins.' : 'Application rejected'), onDone: () => setAsk(null) });
  const start = (a: AgentApplication, ok: boolean) => { decide.reset(); setAsk({ a, ok }); };
  return (
    <Screen title="Field agents" need={['STAFF_MANAGE']} onRefresh={list.refetch}>
      <Notice tone="neutral" icon="information-outline">Field agents register lodge owners. After you approve one, add a login under Sub-admins with the role Field agent.</Notice>
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'briefcase-account-outline', title: 'No applications', text: 'People who ask to join as field agents show here.' }}>
        {(p) => p.items.map((a) => (
          <Card key={a.id} style={{ gap: space.s }}>
            <T v="strong">{a.name}</T><T v="small" c={color.slate}>{[a.mobile, a.email, a.cityName].filter(Boolean).join(' · ')}</T>{a.note ? <T v="small">{a.note}</T> : null}{a.decisionReason ? <T v="small" c={color.red}>{a.decisionReason}</T> : null}<T v="label" c={color.slate}>{dateTime(a.createdAt)}</T>
            {a.status === 'SUBMITTED' ? <Row><Button grow small kind="secondary" title="Call" onPress={() => callPhone(a.mobile)} /><Button grow small kind="danger" title="Reject" onPress={() => start(a, false)} /><Button grow small title="Approve" onPress={() => start(a, true)} /></Row> : null}
          </Card>
        ))}
      </Loaded>
      <ConfirmSheet open={!!ask?.ok} title={`Approve ${ask?.a.name ?? ''}?`} text="Approving does not make a login. Add one under Sub-admins afterwards." confirm="Approve" busy={decide.busy} error={decide.error} onClose={() => setAsk(null)} onConfirm={() => decide.run(undefined)} />
      <ReasonSheet open={!!ask && !ask.ok} title={`Reject ${ask?.a.name ?? ''}?`} min={5} confirm="Reject" busy={decide.busy} error={decide.error} onClose={() => setAsk(null)} onConfirm={(r) => decide.run(r)} />
    </Screen>
  );
}
