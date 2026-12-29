import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import type { Ticket } from '@/api/types';
import { dateTime, words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Chips, Field, InfoRow, Loaded, Notice, Pill, Row, Section, Sheet, T } from '@/ui/kit';
import { ticketTone } from '@/ui/shared';
import { color } from '@/ui/theme';

const STATES = [{ value: 'OPEN', label: 'New' }, { value: 'IN_PROGRESS', label: 'In progress' }, { value: 'RESOLVED', label: 'Solved' }, { value: 'CLOSED', label: 'Closed' }, { value: null, label: 'All' }];
export default function Tickets() {
  const router = useRouter();
  const allowed = useAllowed();
  const [status, setStatus] = useState<string | null>('OPEN');
  const [open, setOpen] = useState<Ticket | null>(null);
  const [text, setText] = useState('');
  const list = useQuery({ queryKey: ['tickets', status], queryFn: () => api.admin.tickets(status ?? undefined) });
  const id = open?.ticketId ?? 0;
  const close = () => { setOpen(null); setText(''); };
  const reply = useAction(() => api.admin.replyTicket(id, text.trim()), { inline: true, refresh: ['tickets', 'queue'], done: 'Reply sent', onDone: close });
  const move = useAction((s: string) => api.admin.setTicketStatus(id, s), { inline: true, refresh: ['tickets', 'queue'], done: (_, s) => `Ticket ${words(s).toLowerCase()}`, onDone: close });
  const go = (to: () => void) => { close(); to(); };
  return (
    <Screen title="Support tickets" need={['SUPPORT_MANAGE']} onRefresh={list.refetch}>
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'lifebuoy', title: 'No tickets here', text: 'Questions from guests and owners show here.' }}>
        {(p) => p.items.map((t) => (
          <Card key={t.ticketId} label={`${t.subject}, open`} onPress={() => { reply.reset(); move.reset(); setOpen(t); }} style={{ gap: 6 }}>
            <Row top><T v="strong" style={{ flex: 1 }}>{t.subject}</T><Pill tone={ticketTone(t.status)} label={words(t.status)} /></Row><T v="small" c={color.slate}>{words(t.category)} · {dateTime(t.createdAt)}</T>
          </Card>
        ))}
      </Loaded>
      <Sheet open={!!open} title={open?.subject ?? 'Ticket'} onClose={close}>
        <Card><InfoRow label="Number" value={`#${id}`} /><InfoRow label="About" value={words(open?.category)} /><InfoRow label="Received" value={dateTime(open?.createdAt)} /></Card>
        <Row>
          {open?.bookingId && allowed('BOOKING_MANAGE') ? <Button grow small kind="secondary" icon="clipboard-text-outline" title="Booking" onPress={() => { const b = open.bookingId ?? 0; go(() => router.push({ pathname: '/booking/[id]', params: { id: b } })); }} /> : null}
          {open?.raisedById && allowed('USER_MANAGE') ? <Button grow small kind="secondary" icon="account-outline" title="Person" onPress={() => { const u = open.raisedById ?? 0; go(() => router.push({ pathname: '/user/[id]', params: { id: u } })); }} /> : null}
        </Row>
        <Field label="Your reply" value={text} onChange={setText} multiline maxLength={2000} />
        {reply.error ?? move.error ? <Notice tone="bad">{reply.error ?? move.error}</Notice> : null}
        <Button icon="send" title="Send reply" busy={reply.busy} disabled={!text.trim()} onPress={() => reply.run()} />
        <Section title="Or change the status"><Row>{open?.status !== 'RESOLVED' ? <Button grow small kind="secondary" title="Solved" busy={move.busy} onPress={() => move.run('RESOLVED')} /> : <Button grow small kind="secondary" title="Open again" busy={move.busy} onPress={() => move.run('OPEN')} />}{open?.status !== 'CLOSED' ? <Button grow small kind="secondary" title="Close" busy={move.busy} onPress={() => move.run('CLOSED')} /> : null}</Row></Section>
      </Sheet>
    </Screen>
  );
}
