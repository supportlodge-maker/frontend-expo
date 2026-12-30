import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { callPhone, sendMail } from '@/core/device';
import { money, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { BookingRow, Screen } from '@/features/admin/pieces';
import { Button, Card, Col, Empty, Kpi, Loaded, Pill, Row, Section, T } from '@/ui/kit';
import { ConfirmSheet, ReasonSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function UserDetail() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const allowed = useAllowed();
  const user = useQuery({ queryKey: ['user', id], queryFn: () => api.admin.user(id), enabled: allowed('USER_MANAGE') });
  const [ask, setAsk] = useState<'block' | 'unblock' | null>(null);
  const done = () => setAsk(null);
  const block = useAction((reason: string) => api.admin.blockUser(id, reason), { inline: true, refresh: ['user', 'users'], done: 'User blocked and signed out', onDone: done });
  const unblock = useAction(() => api.admin.unblockUser(id), { inline: true, refresh: ['user', 'users'], done: 'User can sign in again', onDone: done });
  return (
    <Screen title="User" subtitle={user.data?.name ?? undefined} need={['USER_MANAGE']} onRefresh={user.refetch}>
      <Loaded query={user}>
        {(u) => {
          const kept = u.bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(b.status));
          return (
            <>
              <Card style={{ gap: space.m }}>
                <Row gap={space.m}><Col grow><T v="title">{u.name || 'No name yet'}</T><T c={color.slate}>{[u.mobile && `+91 ${u.mobile}`, u.email].filter(Boolean).join(' · ') || 'No contact'}</T></Col><Pill tone={u.status === 'ACTIVE' ? 'good' : 'bad'} label={u.status === 'ACTIVE' ? 'Active' : 'Blocked'} /></Row>
                <Row>{u.mobile ? <Button grow small kind="secondary" icon="phone-outline" title="Call" onPress={() => callPhone(`+91${u.mobile}`)} /> : null}{u.email ? <Button grow small kind="secondary" icon="email-outline" title="Email" onPress={() => sendMail(u.email ?? '')} /> : null}</Row>
              </Card>
              <Row gap={space.m}><Kpi icon="calendar-check-outline" label="Bookings" value={String(u.bookings.length)} note={plural(u.bookings.filter((b) => b.status === 'CANCELLED').length, 'cancellation')} /><Kpi icon="cash-multiple" tint={color.gold} label="Booking value" value={money(kept.reduce((n, b) => n + b.totalPaise, 0))} /></Row>
              <Section title="Bookings">{u.bookings.length ? u.bookings.map((b) => <BookingRow key={b.id} b={b} />) : <Empty icon="calendar-blank-outline" title="No bookings yet" text="This person has not booked." />}</Section>
              {u.status === 'ACTIVE' ? <Button kind="danger" icon="account-cancel-outline" title="Block user" onPress={() => { block.reset(); setAsk('block'); }} /> : <Button icon="account-check-outline" title="Unblock user" onPress={() => { unblock.reset(); setAsk('unblock'); }} />}
            </>
          );
        }}
      </Loaded>
      <ReasonSheet open={ask === 'block'} title="Block this user?" text="The person is signed out everywhere and cannot sign in or book." confirm="Block" busy={block.busy} error={block.error} onClose={done} onConfirm={block.run} />
      <ConfirmSheet open={ask === 'unblock'} title="Unblock this user?" text="The person can sign in and book again." confirm="Unblock" busy={unblock.busy} error={unblock.error} onClose={done} onConfirm={() => unblock.run()} />
    </Screen>
  );
}
