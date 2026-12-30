import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Ticket } from '../api/types';
import { callPhone, sendMail } from '../core/device';
import { dateTime, words } from '../core/format';
import { useAction } from '../core/hooks';
import { api } from '../core/services';
import { useSession } from '../core/session';
import { Button, Card, Chips, Col, Empty, Field, Icon, type IconName, Loaded, Menu, MenuRow, Notice, Page, Pill, Row, Section, Sheet, T, TopBar } from './kit';
import { color, space, type Tone } from './theme';

export const useCities = () => useQuery({ queryKey: ['cities'], queryFn: api.common.cities, staleTime: 3_600_000 });
export const useConfig = () => useQuery({ queryKey: ['config'], queryFn: api.common.config, staleTime: 3_600_000 });
export const useNotices = () => useInfiniteQuery({
  enabled: useSession().phase === 'signedIn', queryKey: ['notifications'], queryFn: ({ pageParam }) => api.common.notifications(pageParam), initialPageParam: 1,
  getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
});

const NOTICE_ICONS: Record<string, IconName> = { OFFER: 'tag-outline', BOOKING: 'calendar-check-outline', PAYMENT: 'credit-card-outline', REFUND: 'cash-refund', KYC: 'shield-check-outline', PAYOUT: 'bank-outline' };

export function NotificationsScreen() {
  const router = useRouter();
  const list = useNotices();
  const read = useAction((id: number) => api.common.readNotification(id), { refresh: ['notifications'] });
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = items.filter((n) => !n.isRead);
  const readAll = useAction(() => Promise.all(unread.map((n) => api.common.readNotification(n.id))), { refresh: ['notifications'], done: 'All marked as read' });
  return (
    <Page header={<TopBar title="Notifications" subtitle={unread.length ? `${unread.length} unread` : undefined} onBack={() => router.back()} />} onRefresh={list.refetch} gap={space.m}>
      {unread.length > 1 ? <Button small kind="secondary" title="Mark all as read" busy={readAll.busy} onPress={() => readAll.run()} /> : null}
      <Loaded query={list} empty={{ when: () => !items.length, icon: 'bell-outline', title: 'Nothing new', text: 'Booking updates and offers appear here.' }}>
        {() => items.map((n) => (
          <Card key={n.id} pad={14} onPress={n.isRead ? undefined : () => read.run(n.id)}>
            <Row top gap={space.m}>
              <Icon name={NOTICE_ICONS[n.type] ?? 'bell-outline'} tint={n.isRead ? color.slate : color.royal} />
              <Col grow gap={2}>
                <T v="strong">{n.title}</T>
                <T v="small" c={color.slate}>{n.body}</T>
                <T v="label" c={color.slate}>{dateTime(n.createdAt)}</T>
              </Col>
              {n.isRead ? null : <View accessibilityLabel="Unread" style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color.saffron, marginTop: 6 }} />}
            </Row>
          </Card>
        ))}
      </Loaded>
      {list.hasNextPage ? <Button kind="secondary" title="Show older" busy={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} /> : null}
    </Page>
  );
}

const CATEGORIES = ['BOOKING', 'PAYMENT', 'REFUND', 'LODGE', 'ACCOUNT', 'OTHER'];
export const ticketTone = (status: string): Tone => (['RESOLVED', 'CLOSED'].includes(status) ? 'good' : status === 'OPEN' ? 'warn' : 'info');

/** Help for guests: contact details, new questions and the replies to earlier ones. */
export function SupportScreen({ bookingId }: { bookingId?: number }) {
  const router = useRouter();
  const config = useConfig();
  const tickets = useQuery({ queryKey: ['tickets'], queryFn: api.common.tickets });
  const [open, setOpen] = useState<Ticket | null>(null);
  const [creating, setCreating] = useState(bookingId !== undefined);
  const [category, setCategory] = useState(bookingId ? 'BOOKING' : 'OTHER');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const thread = useQuery({ queryKey: ['ticket', open?.ticketId], queryFn: () => api.common.ticket(open?.ticketId!), enabled: !!open });
  const create = useAction(() => api.common.createTicket({ subject: subject.trim(), category, message: message.trim(), bookingId }), {
    done: 'Sent. We will reply here.', refresh: ['tickets'], inline: true,
    onDone: () => { setCreating(false); setSubject(''); setMessage(''); },
  });
  const answer = useAction(() => api.common.replyTicket(open?.ticketId!, reply.trim()), { refresh: ['ticket', 'tickets'], inline: true, onDone: () => setReply('') });
  return (
    <Page header={<TopBar title="Help & support" onBack={() => router.back()} />} onRefresh={tickets.refetch}>
      <Menu>
        <MenuRow icon="message-text-outline" title="Ask a question" text="Bookings, payments, refunds or anything else" onPress={() => setCreating(true)} />
        {config.data?.supportPhone ? <MenuRow icon="phone-outline" title="Call us" text={config.data.supportPhone} onPress={() => callPhone(config.data?.supportPhone!)} /> : null}
        {config.data?.supportEmail ? <MenuRow icon="email-outline" title="Email us" text={config.data.supportEmail} onPress={() => sendMail(config.data?.supportEmail!)} /> : null}
      </Menu>
      <Section title="Your questions">
        <Loaded query={tickets} empty={{ when: (d) => !d.items.length, icon: 'message-outline', title: 'No questions yet', text: 'When you ask us something, the answer appears here.' }}>
          {(data) => data.items.map((t) => (
            <Card key={t.ticketId} pad={14} onPress={() => setOpen(t)}>
              <Row><Col grow><T v="strong" lines={2}>{t.subject}</T><T v="small" c={color.slate}>#{t.ticketId} · {words(t.category)}</T></Col><Pill label={words(t.status)} tone={ticketTone(t.status)} /></Row>
            </Card>
          ))}
        </Loaded>
      </Section>
      <Sheet open={creating} title="Ask a question" onClose={() => setCreating(false)}>
        <Chips options={CATEGORIES.map((c) => ({ value: c, label: words(c) }))} value={category} onChange={setCategory} />
        <Field label="Subject" value={subject} onChange={setSubject} maxLength={120} />
        <Field label="What happened?" value={message} onChange={setMessage} multiline maxLength={2000} />
        {create.error ? <Notice tone="bad">{create.error}</Notice> : null}
        <Button title="Send" busy={create.busy} disabled={subject.trim().length < 3 || message.trim().length < 2} onPress={() => create.run()} />
      </Sheet>
      <Sheet open={!!open} title={open?.subject ?? ''} onClose={() => { setOpen(null); setReply(''); }}>
        <Loaded query={thread}>
          {(t) => (
            <View style={{ gap: space.s }}>
              {t.messages.map((m, i) => {
                const mine = m.senderSide === 'GUEST';
                return (
                  <View key={i} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '86%', borderRadius: 14, padding: 12, backgroundColor: mine ? color.indigoTint : color.white }}>
                    <T>{m.message}</T>
                    <T v="label" c={color.slate}>{mine ? 'You' : 'Kailash support'} · {dateTime(m.createdAt)}</T>
                  </View>
                );
              })}
            </View>
          )}
        </Loaded>
        {open && !['CLOSED'].includes(open.status) ? (
          <>
            <Field label="Your reply" value={reply} onChange={setReply} multiline maxLength={2000} />
            {answer.error ? <Notice tone="bad">{answer.error}</Notice> : null}
            <Button title="Send reply" busy={answer.busy} disabled={!reply.trim()} onPress={() => answer.run()} />
          </>
        ) : null}
      </Sheet>
    </Page>
  );
}

/** Asks for a reason before something that cannot be taken back quietly. */
export function ReasonSheet({ open, title, text, label = 'Reason', confirm, min = 3, danger = true, busy, error, onClose, onConfirm }: {
  open: boolean; title: string; text?: string; label?: string; confirm: string; min?: number; danger?: boolean; busy: boolean; error: string | null; onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const close = () => { setReason(''); onClose(); };
  return (
    <Sheet open={open} title={title} onClose={close}>
      {text ? <T>{text}</T> : null}
      <Field label={label} value={reason} onChange={setReason} multiline maxLength={300} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button kind={danger ? 'danger' : 'primary'} title={confirm} busy={busy} disabled={reason.trim().length < min} onPress={() => onConfirm(reason.trim())} />
    </Sheet>
  );
}

export function ConfirmSheet({ open, title, text, confirm, danger, busy, error, onClose, onConfirm }: {
  open: boolean; title: string; text: string; confirm: string; danger?: boolean; busy?: boolean; error?: string | null; onClose: () => void; onConfirm: () => void;
}) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <T>{text}</T>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Row>
        <Button grow kind="secondary" title="Go back" onPress={onClose} />
        <Button grow kind={danger ? 'danger' : 'primary'} title={confirm} busy={busy} onPress={onConfirm} />
      </Row>
    </Sheet>
  );
}

/** Pick one from a longer list, such as a city or an owner. */
export function PickerField<V extends string | number>({ label, value, options, onChange, placeholder = 'Choose' }: {
  label: string; value: V | null; options: { value: V; label: string; hint?: string }[]; onChange: (v: V) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const chosen = options.find((o) => o.value === value);
  const shown = options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(filter.trim().toLowerCase()));
  return (
    <View style={{ gap: 6 }}>
      <T v="label" c={color.slate}>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${chosen?.label ?? placeholder}`} onPress={() => { setFilter(''); setOpen(true); }}
        style={{ minHeight: 50, borderWidth: 1.5, borderColor: color.line, borderRadius: 12, backgroundColor: color.white, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }}>
        <T lines={1} c={chosen ? color.ink : '#8A90A2'} style={{ flex: 1 }}>{chosen?.label ?? placeholder}</T><Icon name="chevron-down" />
      </Pressable>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        {options.length > 8 ? <Field label="Search" icon="magnify" value={filter} onChange={setFilter} /> : null}
        {shown.length ? <Menu>{shown.map((o) => <MenuRow key={String(o.value)} icon={o.value === value ? 'check' : 'circle-small'} title={o.label} text={o.hint} onPress={() => { onChange(o.value); setOpen(false); }} />)}</Menu>
          : <Empty icon="magnify" title="No match" text="Try another word." />}
      </Sheet>
    </View>
  );
}

/** Every phone and browser where this account is open. */
export function DevicesScreen() {
  const router = useRouter();
  const list = useQuery({ queryKey: ['devices'], queryFn: api.common.devices });
  const out = useAction((id: string) => api.common.signOutDevice(id), { refresh: ['devices'], done: 'Signed out there' });
  return (
    <Page header={<TopBar title="Signed-in devices" onBack={() => router.back()} />} onRefresh={list.refetch} gap={space.m}>
      <T v="small" c={color.slate}>If you do not recognise one, sign it out.</T>
      <Loaded query={list}>
        {(items) => [...items].sort((a, b) => Number(b.current) - Number(a.current) || b.lastSeenAt.localeCompare(a.lastSeenAt)).map((d) => (
          <Card key={d.id} pad={14}>
            <Row gap={space.m}>
              <Icon name="cellphone" size={26} tint={color.royal} />
              <Col grow><T v="strong">{d.device || 'Phone or browser'}</T><T v="small" c={color.slate}>Last used {dateTime(d.lastSeenAt)}</T></Col>
              {d.current ? <Pill tone="good" label="This device" /> : <Button small kind="secondary" title="Sign out" busy={out.busy && out.input === d.id} onPress={() => out.run(d.id)} />}
            </Row>
          </Card>
        ))}
      </Loaded>
    </Page>
  );
}
