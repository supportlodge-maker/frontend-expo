import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAction } from '@/core/hooks';
import { canSubmit, MIN_LODGE_PHOTOS, submitChecks } from '@/core/rules';
import { api } from '@/core/services';
import { LodgePage, lodgeStatus, lodgeTone, useCan, useLodges } from '@/features/partner/lodge';
import { LodgePicture } from '@/ui/brand';
import { Button, Card, Col, Icon, Menu, MenuRow, Meter, Notice, Pill, Row, Section, T, Toggle } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';
import { plural } from '@/core/format';

const PLACE: Record<string, string> = { VERIFIED: 'Pin verified', CORRECTED: 'Pin corrected by our team', PENDING_VERIFICATION: 'Pin waiting for verification', NOT_SET: 'Not set yet' };

export default function Lodge() {
  const router = useRouter();
  const { owner } = useCan();
  const { lodge } = useLodges();
  const [ask, setAsk] = useState<'offline' | 'submit' | null>(null);
  const online = useAction((on: boolean) => api.owner.setOnline(lodge?.id!, on), { refresh: ['lodges', 'lodge'], done: (r) => (r.status === 'LIVE' ? 'Your lodge is live again' : 'Your lodge is hidden from guests'), onDone: () => setAsk(null) });
  const submit = useAction(() => api.owner.submit(lodge?.id!), { refresh: ['lodges', 'lodge'], inline: true, done: 'Sent for approval. We will notify you.', onDone: () => setAsk(null) });
  return (
    <LodgePage title="My lodge">
      {(l, d) => {
        const checks = submitChecks({ photos: d.photos.length, locationStatus: l.locationStatus, address: d.address, roomTypes: d.roomTypes.length });
        const ready = checks.filter((c) => c.ok).length;
        return (
          <View style={{ gap: space.xl }}>
            <Card pad={0} style={{ overflow: 'hidden' }}>
              <LodgePicture url={(d.photos.find((p) => p.isCover) ?? d.photos[0])?.url} seed={l.id} height={170} />
              <View style={{ padding: 14, gap: 6 }}><Row><Col grow><T v="title">{d.name}</T><T c={color.slate}>{d.area}</T></Col><Pill tone={lodgeTone(l.status)} label={lodgeStatus(l.status)} /></Row>
                {['LIVE', 'OFFLINE'].includes(l.status) ? <Toggle label="Take bookings" hint={l.status === 'LIVE' ? 'Guests can find and book your lodge' : 'Hidden from guests. Existing bookings stay.'} value={l.status === 'LIVE'} disabled={online.busy} onChange={(on) => (on ? online.run(true) : setAsk('offline'))} /> : null}</View>
            </Card>
            {l.status === 'PENDING_APPROVAL' ? <Notice tone="info" icon="clock-outline">Our team is checking your lodge. You can still edit it.</Notice> : null}
            {canSubmit(l.status) ? (
              <Card style={{ gap: space.m }}>
                <T v="heading">Ready to go live: {ready} of {checks.length}</T><Meter value={ready / checks.length} tint={color.green} />
                {checks.map((c) => <Row key={c.label}><Icon name={c.ok ? 'check-circle' : 'circle-outline'} tint={c.ok ? color.green : '#A3A9BB'} /><T c={c.ok ? color.ink : color.slate}>{c.label}</T></Row>)}
                <Button title="Send for approval" disabled={ready < checks.length} onPress={() => { submit.reset(); setAsk('submit'); }} />
              </Card>
            ) : null}
            <Section title="What guests see">
              <Menu>
                <MenuRow icon="text-box-edit-outline" title="Name and description" text={d.description ? 'Written' : 'Add a description'} onPress={() => router.push('/lodge-details')} />
                <MenuRow icon="map-marker-outline" title="Location" text={PLACE[l.locationStatus] ?? l.locationStatus} onPress={() => router.push('/location')} />
                <MenuRow icon="image-multiple-outline" title="Photos" text={d.photos.length ? plural(d.photos.length, 'photo') : `Add at least ${MIN_LODGE_PHOTOS}`} onPress={() => router.push('/photos')} />
                <MenuRow icon="bed-outline" title="Room types and prices" text={d.roomTypes.length ? plural(d.roomTypes.length, 'room type') : 'None yet'} onPress={() => router.push('/rooms')} />
                <MenuRow icon="wifi" title="Amenities" text={d.amenities.length ? `${d.amenities.length} chosen` : 'None yet'} onPress={() => router.push('/amenities')} />
                <MenuRow icon="clipboard-list-outline" title="Times and house rules" text={`Check-in ${d.checkInTime}, check-out ${d.checkOutTime}`} onPress={() => router.push('/policies')} />
              </Menu>
            </Section>
            {owner ? <Section title="Earn more"><Menu><MenuRow icon="chart-line-variant" title="Weekend and season prices" onPress={() => router.push('/pricing')} /><MenuRow icon="tag-outline" title="Offers" text={d.offerPct ? `${d.offerPct}% off is running` : 'No offer is running'} onPress={() => router.push('/offers')} /></Menu></Section> : null}
            <ConfirmSheet open={ask === 'offline'} danger title="Stop taking bookings?" text="Guests will not find your lodge until you switch it on again. Bookings you already have stay." confirm="Hide my lodge" busy={online.busy} onClose={() => setAsk(null)} onConfirm={() => online.run(false)} />
            <ConfirmSheet open={ask === 'submit'} title="Send for approval?" text="Our team checks the photos, location and documents, then your lodge goes live." confirm="Send" busy={submit.busy} error={submit.error} onClose={() => setAsk(null)} onConfirm={() => submit.run()} />
          </View>
        );
      }}
    </LodgePage>
  );
}
