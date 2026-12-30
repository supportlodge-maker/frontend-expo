import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { currentFix } from '@/core/device';
import { digits, parseRupees } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isEmail, isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { type Picked, upload } from '@/core/upload';
import { Button, Card, Check, Field, Icon, Notice, Page, Row, Section, Stepper, T, Toggle, TopBar } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { PickerField, useCities } from '@/ui/shared';
import { color, space } from '@/ui/theme';

/** For owners who are not partners yet. The platform team reviews it and sends an invitation. */
export default function Apply() {
  const router = useRouter();
  const cities = useCities();
  const [v, setV] = useState({ name: '', mobile: '', email: '', cityId: 0, lodge: '', address: '', room: '', price: '' });
  const [pin, setPin] = useState<{ lat: number; lng: number; accuracyM: number } | null>(null);
  const [ac, setAc] = useState(false);
  const [rooms, setRooms] = useState(5);
  const [consent, setConsent] = useState(false);
  const [idFile, setIdFile] = useState<(Picked & { name: string }) | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const set = (next: Partial<typeof v>) => setV({ ...v, ...next });
  const city = cities.data?.find((c) => c.id === v.cityId);
  const gps = useAction(() => currentFix(true), { onDone: (f) => setPin({ ...f, accuracyM: Math.round(f.accuracyM) }) });
  const price = parseRupees(v.price);
  const problem = v.name.trim().length < 2 ? 'Enter your name' : !isMobile(v.mobile) ? 'Enter a 10-digit mobile number' : !isEmail(v.email) ? 'Enter your email. We send updates there.' : v.lodge.trim().length < 2 ? 'Enter the lodge name' : !city ? 'Choose the city'
    : v.address.trim().length < 5 ? 'Enter the full address' : !pin ? 'Place the pin on your lodge' : v.room && !price ? 'Enter the room price' : !idFile ? 'Add your photo ID' : !consent ? 'Please agree before you send' : null;
  const pickId = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'application/pdf'], copyToCacheDirectory: true });
    const file = result.canceled ? undefined : result.assets[0];
    if (file) setIdFile({ uri: file.uri, mimeType: file.mimeType ?? 'application/octet-stream', name: file.name });
  };
  const send = useAction(async () => {
    const doc = await upload('APPLICATION', idFile!);
    return api.auth.applyLodge({
    applicantName: v.name.trim(), mobile: v.mobile, email: v.email.trim(), cityId: v.cityId, lodgeName: v.lodge.trim(), address: v.address.trim(), latitude: pin?.lat!, longitude: pin?.lng!, accuracyM: pin?.accuracyM!,
    rooms: v.room.trim().length > 1 && price ? [{ name: v.room.trim(), ac, maxGuests: 2, totalRooms: rooms, basePricePaise: price }] : [], consent: { accepted: true },
    documents: [{ docType: 'ID_PROOF', storageKey: doc.fileKey, sha256: doc.sha256 }],
    });
  }, { inline: true, onDone: (r) => setReference(r.reference) });
  if (reference) {
    return (
      <Page header={<TopBar title="Application sent" onBack={() => router.back()} />}>
        <Card style={{ alignItems: 'center', gap: space.s }}><Icon name="check-decagram" size={56} tint={color.green} /><T v="title" center>Thank you, {v.name.trim()}</T><T center c={color.slate}>Your reference is</T><T v="hero">{reference}</T><T center>We check your lodge and write to {v.email.trim()}. When it is approved you get an invitation to sign in here.</T></Card>
        <Button title="Back to sign in" onPress={() => router.back()} />
      </Page>
    );
  }
  return (
    <Page header={<TopBar title="List your lodge" onBack={() => router.back()} />} gap={space.xl} footer={<Button title="Send application" busy={send.busy} disabled={!!problem} onPress={() => send.run()} />}>
      <Section title="About you"><Card style={{ gap: space.m }}>
        <Field label="Your name" value={v.name} onChange={(name) => set({ name })} maxLength={120} /><Field label="Mobile number" prefix="+91" value={v.mobile} onChange={(x) => set({ mobile: digits(x, 10) })} keyboardType="phone-pad" />
        <Field label="Email" value={v.email} onChange={(email) => set({ email })} keyboardType="email-address" autoCapitalize="none" /></Card></Section>
      <Section title="Your lodge"><Card style={{ gap: space.m }}>
        <Field label="Lodge name" value={v.lodge} onChange={(lodge) => set({ lodge })} maxLength={150} />
        <PickerField label="City" value={v.cityId || null} options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.state }))} onChange={(cityId) => set({ cityId })} />
        <Field label="Full address" value={v.address} onChange={(address) => set({ address })} multiline maxLength={300} />
        {city ? <View style={{ height: 240, borderRadius: 12, overflow: 'hidden' }}><MapView onMove={(lat, lng) => setPin({ lat, lng, accuracyM: 0 })} state={{ center: pin ?? { lat: city.centerLat, lng: city.centerLng }, zoom: pin ? 17 : 12, pins: [], picking: true }} /></View> : null}
        <Button small kind="secondary" icon="crosshairs-gps" title={pin ? 'Pin placed. Use my location instead' : 'I am at the lodge, use my location'} busy={gps.busy} onPress={() => gps.run()} /></Card></Section>
      <Section title="Your main room type (optional)"><Card style={{ gap: space.s }}>
        <Row top><Field grow label="Name" placeholder="Standard Double" value={v.room} onChange={(room) => set({ room })} /><Field grow label="Price a night" prefix="₹" value={v.price} onChange={(x) => set({ price: x })} keyboardType="decimal-pad" /></Row>
        <Stepper label="Rooms" value={rooms} onChange={setRooms} max={100} /><Toggle label="Air conditioned" value={ac} onChange={setAc} /></Card></Section>
      <Section title="Your photo ID"><Card style={{ gap: space.m }}>
        <T v="small" c={color.slate}>Aadhaar, passport or driving licence, as a photo or PDF. We use it only to check your application.</T>
        <Button small kind="secondary" icon={idFile ? 'check-circle-outline' : 'file-upload-outline'} title={idFile ? 'Choose another file' : 'Add photo ID'} onPress={() => void pickId()} />
        {idFile ? <T v="small" c={color.green}>{idFile.name}</T> : null}</Card></Section>
      <Check label="I own or manage this lodge, and agree that Kailash Stays stores these details to review my application" value={consent} onChange={setConsent} />
      {v.name && problem ? <Notice tone="neutral" icon="information-outline">{problem}</Notice> : null}
      {send.error ? <Notice tone="bad">{send.error}</Notice> : null}
    </Page>
  );
}
