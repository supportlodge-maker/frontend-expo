import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { AdminLodge } from '@/api/types';
import { callPhone, directionsTo } from '@/core/device';
import { clock12, dateTime, money, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { distanceM, MIN_LODGE_PHOTOS } from '@/core/rules';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { LodgePill, Screen, useCityName } from '@/features/admin/pieces';
import { LodgePicture } from '@/ui/brand';
import { Button, Card, Col, Divider, Field, Icon, InfoRow, Loaded, Notice, Pill, Row, Section, Sheet, T } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { ConfirmSheet, ReasonSheet, useCities } from '@/ui/shared';
import { color, radius, space } from '@/ui/theme';

const REFRESH = ['admin-lodge', 'lodges', 'queue', 'kpis'];

function Review({ l }: { l: AdminLodge }) {
  const router = useRouter();
  const allowed = useAllowed();
  const cityName = useCityName();
  const city = useCities().data?.find((c) => c.id === l.cityId);
  const [ask, setAsk] = useState<'approve' | 'reject' | 'suspend' | 'restore' | 'commission' | null>(null);
  const [pct, setPct] = useState(String(l.commissionPct));
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [fixing, setFixing] = useState(false);
  const close = () => setAsk(null);
  const approve = useAction(() => api.admin.approveLodge(l.id), { inline: true, refresh: REFRESH, done: `${l.name} is live`, onDone: close });
  const reject = useAction((reason: string) => api.admin.rejectLodge(l.id, reason), { inline: true, refresh: REFRESH, done: 'Sent back to the owner', onDone: close });
  const suspend = useAction((r: { on: boolean; reason: string }) => api.admin.suspendLodge(l.id, r.on, r.reason), { inline: true, refresh: REFRESH, done: (_, r) => (r.on ? 'Lodge suspended' : 'Lodge is live again'), onDone: close });
  const commission = useAction(() => api.admin.setCommission(l.id, Number(pct)), { inline: true, refresh: REFRESH, done: 'Commission saved', onDone: close });
  const move = useAction((p: { lat: number; lng: number }) => api.admin.correctLocation(l.id, p.lat, p.lng), { refresh: REFRESH, done: 'Location corrected', onDone: () => { setFixing(false); setPin(null); } });
  const placed = l.locationStatus !== 'NOT_SET' && !!l.latitude;
  const at = pin ?? (placed ? { lat: l.latitude, lng: l.longitude } : { lat: city?.centerLat ?? 17.385, lng: city?.centerLng ?? 78.4867 });
  const far = placed && !!city && distanceM({ lat: l.latitude, lng: l.longitude }, { lat: city.centerLat, lng: city.centerLng }) > city.serviceRadiusKm * 1000;
  const kyc = l.owner?.kycStatus === 'VERIFIED';
  const checks: [boolean, string][] = [
    [kyc, 'Owner KYC verified'],
    [!!l.owner?.bankVerified, 'Bank or UPI details verified'],
    [l.photos.length >= MIN_LODGE_PHOTOS, `${plural(l.photos.length, 'photo')}, at least ${MIN_LODGE_PHOTOS} needed`],
    [l.roomTypes.length > 0, `${plural(l.roomTypes.length, 'room type')} with prices`],
    [placed && !far, !placed ? 'Location not set' : far ? `Pin is outside the ${city?.name} area` : 'Location inside the city area'],
    [!l.duplicateSuspect, l.duplicateSuspect ? 'Looks like a lodge that already exists' : 'No duplicate found'],
  ];
  const pctOk = /^\d{1,2}(\.\d{1,2})?$/.test(pct) && Number(pct) <= 40;
  return (
    <>
      {l.photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.l, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: space.l, gap: space.m }}>
          {l.photos.map((p, i) => <View key={p.id} accessibilityLabel={`Photo ${i + 1}`} style={{ width: 250 }}><LodgePicture seed={l.id + i} url={p.url} height={170} round={radius.l} /></View>)}
        </ScrollView>
      ) : <LodgePicture seed={l.id} height={150} round={radius.l} />}
      <Col gap={6}>
        <Row wrap><LodgePill status={l.status} />{l.submittedAt && l.status === 'PENDING_APPROVAL' ? <T v="small" c={color.slate}>Sent {dateTime(l.submittedAt)}</T> : null}</Row>
        <T v="hero">{l.name}</T>
        <T c={color.slate}>{[l.address || l.area, cityName(l.cityId), l.pincode].filter(Boolean).join(', ')}</T>
      </Col>
      <Section title="Checks">
        <Card style={{ gap: space.m }}>{checks.map(([ok, text]) => <Row key={text} gap={space.m}><Icon name={ok ? 'check-circle' : 'alert-circle'} tint={ok ? color.green : color.red} /><T style={{ flex: 1 }}>{text}</T></Row>)}</Card>
      </Section>
      <Section title="Owner">
        <Card style={{ gap: space.m }}>
          <Row><Col grow><T v="strong">{l.owner?.businessName || `Owner ${l.ownerId}`}</T><T v="small" c={color.slate}>{[l.owner?.gstNo ? `GST ${l.owner.gstNo}` : '', l.ownerMobile ?? ''].filter(Boolean).join(' · ') || 'No contact shown'}</T></Col></Row>
          <Row>{l.phone ? <Button grow small kind="secondary" icon="phone-outline" title="Call lodge" onPress={() => callPhone(l.phone ?? '')} /> : null}{allowed('KYC_MANAGE') ? <Button grow small kind="secondary" icon="shield-account-outline" title="KYC and bank" onPress={() => router.push({ pathname: '/owner/[id]', params: { id: l.ownerId } })} /> : null}</Row>
        </Card>
      </Section>
      <Section title="Location">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <View style={{ height: 240, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, overflow: 'hidden' }}>
            <MapView key={fixing ? 'fix' : 'show'} onMove={fixing ? (lat, lng) => setPin({ lat, lng }) : undefined} state={{ center: at, zoom: placed || pin ? 16 : 11, picking: fixing, pins: fixing || !placed ? [] : [{ id: l.id, lat: l.latitude, lng: l.longitude, label: l.name }], accuracyM: null }} />
          </View>
          <Col gap={space.m} style={{ padding: 14 }}>
            {l.landmark ? <T v="small" c={color.slate}>Landmark: {l.landmark}</T> : null}
            {fixing ? (
              <><T v="small" c={color.slate}>Move the map until the pin stands on the entrance.</T><Row><Button grow small kind="secondary" title="Keep as it was" onPress={() => { setFixing(false); setPin(null); }} /><Button grow small title="Save pin" disabled={!pin} busy={move.busy} onPress={() => pin && move.run(pin)} /></Row></>
            ) : <Row><Button grow small kind="secondary" icon="map-marker-radius-outline" title="Correct pin" onPress={() => setFixing(true)} />{placed ? <Button grow small kind="secondary" icon="directions" title="Open in Maps" onPress={() => directionsTo(l)} /> : null}</Row>}
          </Col>
        </Card>
        {l.locationReports?.length ? <Notice tone="warn" icon="map-marker-alert-outline">{plural(l.locationReports.length, 'guest')} reported that this pin is wrong.</Notice> : null}
      </Section>
      <Section title="Rooms and rules">
        <Card>
          {l.roomTypes.length ? l.roomTypes.map((r) => <InfoRow key={r.id} label={`${r.name}, ${plural(r.totalRooms, 'room')}`} value={`${money(r.basePricePaise)} / ${money(r.weekendPricePaise)}`} />) : <T c={color.slate}>No rooms added.</T>}
          {l.roomTypes.length ? <T v="label" c={color.slate}>Weekday / weekend price</T> : null}
          <Divider />
          <InfoRow label="Check-in / check-out" value={`${clock12(l.checkInTime)} / ${clock12(l.checkOutTime)}`} />
          <InfoRow label="Pay at hotel" value={l.payAtLodge ? 'Yes' : 'No'} /><InfoRow label="Unmarried couples" value={l.coupleFriendly ? 'Welcome' : 'Not allowed'} /><InfoRow label="Confirmation" value={l.instantConfirm ? 'Instant' : 'Owner accepts'} />
          {l.amenities.length ? <><Divider /><T v="small" c={color.slate}>{l.amenities.map((a) => a.replace(/_/g, ' ').toLowerCase()).join(', ')}</T></> : null}
          {l.houseRules.length ? <><Divider />{l.houseRules.map((r) => <T key={r} v="small">• {r}</T>)}</> : null}
        </Card>
      </Section>
      <Section title="Commission">
        <Card><Row gap={space.m}><Col grow><T v="title">{l.commissionPct}%</T><T v="small" c={color.slate}>of every completed stay</T></Col>{allowed('FINANCE_MANAGE') ? <Button small kind="secondary" title="Change" onPress={() => { commission.reset(); setPct(String(l.commissionPct)); setAsk('commission'); }} /> : <Pill label="Finance only" />}</Row></Card>
      </Section>
      {l.status === 'PENDING_APPROVAL' ? (
        <>{kyc ? null : <Notice tone="warn" icon="shield-alert-outline" action="Open" onPress={() => router.push({ pathname: '/owner/[id]', params: { id: l.ownerId } })}>Verify the owner&apos;s KYC before you approve.</Notice>}
          <Row><Button grow kind="danger" title="Reject" onPress={() => { reject.reset(); setAsk('reject'); }} /><Button grow icon="check" title="Approve" disabled={!kyc} onPress={() => { approve.reset(); setAsk('approve'); }} /></Row></>
      ) : null}
      {['LIVE', 'OFFLINE'].includes(l.status) ? <Button kind="danger" icon="cancel" title="Suspend lodge" onPress={() => { suspend.reset(); setAsk('suspend'); }} /> : null}
      {l.status === 'SUSPENDED' ? <Button icon="restore" title="Put live again" onPress={() => { suspend.reset(); setAsk('restore'); }} /> : null}

      <ConfirmSheet open={ask === 'approve'} title="Put this lodge live?" text={checks.some(([ok]) => !ok) ? `Still open: ${checks.filter(([ok]) => !ok).map(([, t]) => t.toLowerCase()).join('; ')}. Guests can book as soon as you approve, and the location is marked as verified.` : 'Guests can find and book it straight away. The location is marked as verified.'} confirm="Approve" busy={approve.busy} error={approve.error} onClose={close} onConfirm={() => approve.run()} />
      <ReasonSheet open={ask === 'reject'} title="Send back to the owner" text="The owner can correct the lodge and send it again." label="What must change" confirm="Reject lodge" busy={reject.busy} error={reject.error} onClose={close} onConfirm={reject.run} />
      <ReasonSheet open={ask === 'suspend'} title={`Suspend ${l.name}?`} text="Guests can no longer find or book it. Bookings already made stay as they are." confirm="Suspend" busy={suspend.busy} error={suspend.error} onClose={close} onConfirm={(reason) => suspend.run({ on: true, reason })} />
      <ConfirmSheet open={ask === 'restore'} title="Put live again?" text="Guests can find and book this lodge again." confirm="Put live" busy={suspend.busy} error={suspend.error} onClose={close} onConfirm={() => suspend.run({ on: false, reason: 'Reactivated' })} />
      <Sheet open={ask === 'commission'} title="Commission" onClose={close}>
        <Field label="Commission, %" value={pct} onChange={setPct} keyboardType="decimal-pad" hint="0 to 40. Used for payouts made from now on." error={pctOk ? undefined : 'Enter a number from 0 to 40'} />
        {commission.error ? <Notice tone="bad">{commission.error}</Notice> : null}
        <Button title="Save commission" busy={commission.busy} disabled={!pctOk} onPress={() => commission.run()} />
      </Sheet>
    </>
  );
}
export default function LodgeReview() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const allowed = useAllowed()('LODGE_MANAGE');
  const lodge = useQuery({ queryKey: ['admin-lodge', id], queryFn: () => api.admin.lodge(id), enabled: allowed });
  return <Screen title="Lodge" subtitle={lodge.data?.name} need={['LODGE_MANAGE']} onRefresh={lodge.refetch}><Loaded query={lodge} picture>{(l) => <Review key={l.id} l={l} />}</Loaded></Screen>;
}
