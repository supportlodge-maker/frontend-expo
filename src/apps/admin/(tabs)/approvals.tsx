import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { dateTime, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { BookingRow, KycPill, LodgeRow, useQueues } from '@/features/admin/pieces';
import { Button, Card, Chips, Col, Empty, Loaded, Notice, Page, Pill, Row, T, TopBar } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

type Tab = 'lodges' | 'bookings' | 'kyc';

export default function Approvals() {
  const router = useRouter();
  const allowed = useAllowed();
  const asked = useLocalSearchParams<{ tab?: Tab }>().tab;
  const queues = useQueues();
  const { counts } = queues;
  const tabs = ([
    { value: 'lodges', label: `Lodges (${counts.lodges})`, icon: 'home-city-outline', need: 'LODGE_MANAGE' },
    { value: 'bookings', label: `Pay at hotel (${counts.bookings})`, icon: 'cash-clock', need: 'BOOKING_MANAGE' },
    { value: 'kyc', label: `KYC (${counts.kyc})`, icon: 'shield-account-outline', need: 'KYC_MANAGE' },
  ] as const).filter((t) => allowed(t.need));
  const [picked, setPicked] = useState<{ tab: Tab; asked?: Tab } | null>(null);
  // A link from the overview wins until the person taps another tab here.
  const tab = (picked && picked.asked === asked ? picked.tab : asked) ?? tabs[0]?.value;
  const [forwarding, setForwarding] = useState<{ id: number; no: string; late: boolean } | null>(null);
  const forward = useAction((id: number) => api.admin.forwardBooking(id), { refresh: ['queue', 'bookings', 'booking'], done: 'Sent to the lodge', inline: true, onDone: () => setForwarding(null) });
  return (
    <Page header={<TopBar title="Approvals" />} onRefresh={queues.refresh}>
      {!tabs.length ? <Empty icon="lock-outline" title="Not part of your role" text="Ask a super admin if you need this section." /> : <Chips options={tabs.map(({ value, label, icon }) => ({ value: value as Tab, label, icon }))} value={tab ?? 'lodges'} onChange={(t) => setPicked({ tab: t, asked })} />}
      {tab === 'lodges' && allowed('LODGE_MANAGE') ? (
        <Loaded query={queues.lodges} empty={{ when: (p) => !p.items.length, icon: 'home-heart', title: 'No lodges waiting', text: 'Lodges that owners send for approval show here.' }}>
          {(p) => p.items.map((l) => (
            <LodgeRow key={l.id} l={l}>
              {l.submittedAt ? <T v="label" c={color.slate}>Sent {dateTime(l.submittedAt)}</T> : null}
              <Row wrap gap={6}><Pill tone={l.photos.length >= 3 ? 'good' : 'bad'} label={`${l.photos.length} photos`} /><KycPill status={l.owner?.kycStatus ?? 'PENDING'} />{l.duplicateSuspect ? <Pill tone="bad" label="Possible duplicate" /> : null}</Row>
            </LodgeRow>
          ))}
        </Loaded>
      ) : null}
      {tab === 'bookings' && allowed('BOOKING_MANAGE') ? (
        <>
          <T v="small" c={color.slate}>Guests who pay on arrival wait here. Call the guest if something looks wrong, then pass the booking to the lodge.</T>
          <Loaded query={queues.bookings} empty={{ when: (p) => !p.items.length, icon: 'cash-check', title: 'No bookings waiting', text: 'New pay at hotel bookings show here.' }}>
            {(p) => p.items.map((b) => {
              const late = b.checkIn < today();
              return (
                <BookingRow key={b.id} b={b}>
                  {late ? <Notice tone="bad" icon="calendar-alert">The arrival date has passed. Check with the guest first.</Notice> : null}
                  <Row style={{ marginTop: 6 }}><Button grow small kind="secondary" title="Open" onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })} /><Button grow small icon="send" title="Send to lodge" onPress={() => { forward.reset(); setForwarding({ id: b.id, no: b.bookingNo, late }); }} /></Row>
                </BookingRow>
              );
            })}
          </Loaded>
        </>
      ) : null}
      {tab === 'kyc' && allowed('KYC_MANAGE') ? (
        <Loaded query={queues.kyc} empty={{ when: (p) => !p.items.length, icon: 'shield-check-outline', title: 'No KYC waiting', text: 'Documents that owners send show here.' }}>
          {(p) => p.items.map((o) => (
            <Card key={o.ownerId} label={`${o.businessName ?? o.contactName}, review KYC`} onPress={() => router.push({ pathname: '/owner/[id]', params: { id: o.ownerId } })}>
              <Row gap={space.m}><Col grow><T v="strong">{o.businessName ?? o.contactName}</T><T v="small" c={color.slate}>{[o.contactName, o.mobile].filter(Boolean).join(' · ')}</T></Col><KycPill status={o.kycStatus} /></Row>
            </Card>
          ))}
        </Loaded>
      ) : null}
      <ConfirmSheet open={!!forwarding} title={`Send ${forwarding?.no ?? ''} to the lodge?`} text={forwarding?.late ? 'The arrival date of this booking has already passed. Send it only if the guest still comes.' : 'The owner sees the booking and gets it ready. The guest pays at the lodge.'} confirm="Send to lodge" busy={forward.busy} error={forward.error} onClose={() => setForwarding(null)} onConfirm={() => forwarding && forward.run(forwarding.id)} />
    </Page>
  );
}
