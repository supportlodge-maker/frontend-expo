import { useQuery } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Booking } from '../../api/types';
import { bookingStatus } from '../../core/booking';
import { callPhone } from '../../core/device';
import { money, plural, stayDates, today } from '../../core/format';
import { useAction } from '../../core/hooks';
import { api } from '../../core/services';
import { discard, type Picked, upload } from '../../core/upload';
import { Button, Card, Check, Chip, Col, Icon, IconButton, Notice, Pill, Row, Sheet, T } from '../../ui/kit';
import { ConfirmSheet, ReasonSheet } from '../../ui/shared';
import { color, space } from '../../ui/theme';
import { useCan } from './lodge';

export const useOwnerBookings = () => useQuery({ queryKey: ['bookings'], queryFn: api.owner.bookings, refetchInterval: 60_000 });

const REFRESH = ['bookings', 'dashboard', 'calendar', 'earnings', 'occupancy'];
const ID_TYPES = [['AADHAAR', 'Aadhaar'], ['DRIVING_LICENCE', 'Driving licence'], ['PASSPORT', 'Passport'], ['VOTER_ID', 'Voter ID'], ['OTHER', 'Other photo ID']] as const;

/** The buttons a booking needs right now, with their sheets. Shared by the lists and the booking page. */
export function BookingActions({ b }: { b: Booking }) {
  const { can } = useCan();
  const [sheet, setSheet] = useState<'reject' | 'checkin' | 'noshow' | 'checkout' | null>(null);
  const close = () => setSheet(null);
  const accept = useAction(() => api.owner.accept(b.id), { done: 'Booking accepted', refresh: REFRESH });
  const reject = useAction((reason: string) => api.owner.reject(b.id, reason), { done: b.amountPaidOnlinePaise ? 'Rejected. The guest gets a full refund.' : 'Rejected. The guest is told.', refresh: REFRESH, inline: true, onDone: close });
  const noShow = useAction(() => api.owner.noShow(b.id), { done: 'Marked as no-show', refresh: REFRESH, inline: true, onDone: close });
  const checkOut = useAction(() => api.owner.checkOut(b.id), { done: 'Guest checked out', refresh: REFRESH, inline: true, onDone: close });
  if (!can('CHECK_IN')) return null;
  const arrived = b.status === 'CONFIRMED' && !b.needsAcceptance && b.checkIn <= today();
  return (
    <>
      {b.status === 'CONFIRMED' && b.needsAcceptance ? (
        <Row><Button grow small kind="danger" title="Reject" onPress={() => setSheet('reject')} /><Button grow small title="Accept" busy={accept.busy} onPress={() => accept.run()} /></Row>
      ) : null}
      {arrived ? <Row><Button grow small kind="secondary" title="No-show" onPress={() => setSheet('noshow')} /><Button grow small icon="login-variant" title="Check in" onPress={() => setSheet('checkin')} /></Row> : null}
      {b.status === 'CHECKED_IN' ? <Button small kind="dark" icon="logout-variant" title="Check out" onPress={() => setSheet('checkout')} /> : null}
      <ReasonSheet open={sheet === 'reject'} title="Reject this booking?" text={b.amountPaidOnlinePaise ? 'The guest gets a full refund and sees your reason.' : 'The guest has not paid yet, and sees your reason.'} confirm="Reject booking" busy={reject.busy} error={reject.error} onClose={close} onConfirm={reject.run} />
      <ConfirmSheet open={sheet === 'noshow'} danger title="Guest did not arrive?" text={`${b.guestName} will be marked as a no-show and the room becomes free. There is no refund for a no-show.`} confirm="Mark no-show" busy={noShow.busy} error={noShow.error} onClose={close} onConfirm={() => noShow.run()} />
      <ConfirmSheet open={sheet === 'checkout'} title="Check out?" text={`${b.guestName}, ${b.roomTypeName}. The stay is completed and counts towards your next payout.`} confirm="Check out" busy={checkOut.busy} error={checkOut.error} onClose={close} onConfirm={() => checkOut.run()} />
      {sheet === 'checkin' ? <CheckInSheet b={b} onClose={close} /> : null}
    </>
  );
}

function CheckInSheet({ b, onClose }: { b: Booking; onClose: () => void }) {
  const [idType, setIdType] = useState<string>('AADHAAR');
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [collected, setCollected] = useState(false);
  const due = b.amountDueAtHotelPaise > 0;
  const checkIn = useAction(async () => {
    const { fileKey } = await upload('ID_PROOF', photo!);
    return api.owner.checkIn(b.id, { idProofType: idType, idProofKey: fileKey, paymentCollected: collected });
  }, { done: `${b.guestName} is checked in`, refresh: REFRESH, inline: true, onDone: () => { if (photo) discard(photo.uri); onClose(); } });
  const take = async (camera: boolean) => {
    setProblem(null);
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setProblem('The camera is not allowed. Turn it on for this app in the phone settings.');
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, exif: false };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const file = result.canceled ? undefined : result.assets[0];
    if (file) setPhoto({ uri: file.uri, mimeType: file.mimeType ?? 'image/jpeg' });
  };
  return (
    <Sheet open title={`Check in ${b.guestName}`} onClose={onClose} footer={<Button title="Complete check-in" busy={checkIn.busy} disabled={!photo || (due && !collected)} onPress={() => checkIn.run()} />}>
      <Row wrap>{ID_TYPES.map(([value, label]) => <Chip key={value} label={label} on={idType === value} onPress={() => setIdType(value)} />)}</Row>
      {photo ? <Notice tone="good" icon="check-circle-outline" action="Retake" onPress={() => void take(true)}>ID photo is ready</Notice> : (
        <Row><Button grow kind="secondary" icon="camera-outline" title="Photo of the ID" onPress={() => void take(true)} /><IconButton name="image-outline" label="Choose from the gallery" tint={color.royal} onPress={() => void take(false)} /></Row>
      )}
      <T v="small" c={color.slate}>The photo goes to secure storage and is removed from this phone.</T>
      {due ? <Card pad={14}><Row><T style={{ flex: 1 }}>To collect now</T><T v="heading" c={color.saffron}>{money(b.amountDueAtHotelPaise)}</T></Row><Check label="I have collected this amount" value={collected} onChange={setCollected} /></Card> : null}
      {problem ?? checkIn.error ? <Notice tone="bad">{problem ?? checkIn.error}</Notice> : null}
    </Sheet>
  );
}

export function OwnerBookingCard({ b, actions = true }: { b: Booking; actions?: boolean }) {
  const router = useRouter();
  const s = bookingStatus(b);
  return (
    <Card pad={14} style={{ gap: space.m }}>
      <Row gap={space.m} top>
        <Pressable accessibilityRole="button" accessibilityLabel={`${b.guestName}, ${s.label}`} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })} style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: space.m }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color.indigoTint, alignItems: 'center', justifyContent: 'center' }}><T v="strong" c={color.indigo}>{(b.guestName[0] ?? 'G').toUpperCase()}</T></View>
          <Col grow gap={2}>
            <T v="strong" lines={1}>{b.guestName}</T>
            <T v="small" c={color.slate} lines={1}>{b.roomTypeName} · {plural(b.rooms, 'room')}</T>
            <T v="small" c={color.slate}>{stayDates(b.checkIn, b.checkOut)}</T>
            <Row wrap gap={6} style={{ marginTop: 4 }}>
              <Pill label={s.label} tone={s.tone} />
              {b.source === 'WALK_IN' ? <Pill label="Walk-in" /> : null}
              {b.amountDueAtHotelPaise > 0 && ['CONFIRMED', 'CHECKED_IN'].includes(b.status) ? <Pill tone="warn" label={`Collect ${money(b.amountDueAtHotelPaise)}`} /> : null}
            </Row>
          </Col>
        </Pressable>
        <Col style={{ alignItems: 'flex-end' }}><T v="strong">{money(b.totalPaise)}</T>
          {/^\+?\d{10,}$/.test(b.guestPhone) && ['CONFIRMED', 'CHECKED_IN'].includes(b.status) ? <IconButton name="phone-outline" label={`Call ${b.guestName}`} tint={color.royal} onPress={() => callPhone(b.guestPhone)} /> : <View style={{ padding: 10 }}><Icon name="chevron-right" /></View>}</Col>
      </Row>
      {actions ? <BookingActions b={b} /> : null}
    </Card>
  );
}
