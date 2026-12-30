import { useState } from 'react';
import { View } from 'react-native';

import type { LodgeDetail, OwnerLodge } from '@/api/types';
import { currentFix } from '@/core/device';
import { digits } from '@/core/format';
import { addressAt, pincodeCentre } from '@/core/geocode';
import { useAction } from '@/core/hooks';
import { distanceM, isPincode } from '@/core/rules';
import { api } from '@/core/services';
import { LodgePage } from '@/features/partner/lodge';
import { Button, Card, Field, Notice, Pill, Row, T } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { useCities } from '@/ui/shared';
import { color, radius, space, type Tone } from '@/ui/theme';

const STATUS: Record<string, [string, Tone]> = { VERIFIED: ['Verified', 'good'], CORRECTED: ['Corrected by our team', 'good'], PENDING_VERIFICATION: ['Waiting for verification', 'warn'], NOT_SET: ['Not set yet', 'bad'] };

function Form({ lodge, d }: { lodge: OwnerLodge; d: LodgeDetail }) {
  const cities = useCities();
  const city = cities.data?.find((c) => c.id === d.cityId);
  const known = lodge.locationStatus !== 'NOT_SET' && !!d.latitude;
  const [pin, setPin] = useState<{ lat: number; lng: number; accuracyM: number } | null>(known ? { lat: d.latitude, lng: d.longitude, accuracyM: d.locationAccuracyM ?? 0 } : null);
  const [moved, setMoved] = useState(false);
  const [address, setAddress] = useState(d.address ?? '');
  const [landmark, setLandmark] = useState(d.landmark ?? '');
  const [pincode, setPincode] = useState(d.pincode ?? '');
  const centre = pin ?? (city ? { lat: city.centerLat, lng: city.centerLng } : { lat: 17.385, lng: 78.4867 });
  const place = (lat: number, lng: number, accuracyM: number) => { setPin({ lat, lng, accuracyM }); setMoved(true); };
  const gps = useAction(() => currentFix(true), { onDone: (f) => place(f.lat, f.lng, Math.min(5000, f.accuracyM)), done: (f) => `Found you to within ${Math.round(f.accuracyM)} m. Move the map if the pin is off.` });
  const fill = useAction(() => addressAt(pin?.lat!, pin?.lng!), {
    done: (r) => (r ? 'Address filled in. Check it before you save.' : 'No address found for this pin. Please type it.'),
    onDone: (r) => { if (r) { setAddress(r.address); if (r.pincode) setPincode(r.pincode); } },
  });
  const jump = useAction(() => pincodeCentre(pincode), { done: (r) => (r ? undefined : 'PIN code not found on the map.'), onDone: (r) => { if (r) place(r.lat, r.lng, 0); } });
  const far = pin && city && distanceM(pin, { lat: city.centerLat, lng: city.centerLng }) > city.serviceRadiusKm * 1000;
  const save = useAction(() => api.owner.saveLocation(d.id, { latitude: pin?.lat!, longitude: pin?.lng!, accuracyM: pin?.accuracyM!, address: address.trim(), landmark: landmark.trim(), pincode }), {
    done: 'Location saved. Our team verifies it.', refresh: ['lodge', 'lodges'], inline: true, onDone: () => setMoved(false),
  });
  const problem = !pin ? 'Place the pin on the lodge entrance' : address.trim().length < 5 ? 'Enter the full address' : !isPincode(pincode) ? 'Enter the 6-digit PIN code' : null;
  const [label, tone] = STATUS[lodge.locationStatus] ?? [lodge.locationStatus, 'neutral' as Tone];
  return (
    <View style={{ gap: space.l }}>
      <Row style={{ justifyContent: 'space-between' }}><Pill tone={tone} label={label} />{moved ? <Pill tone="info" label="Not saved yet" /> : null}</Row>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <View style={{ height: 300, borderTopLeftRadius: radius.l, overflow: 'hidden' }}><MapView onMove={(lat, lng) => place(lat, lng, 0)} state={{ center: centre, zoom: pin ? 17 : 12, pins: [], picking: true, accuracyM: pin?.accuracyM && pin.accuracyM > 10 ? pin.accuracyM : null }} /></View>
        <View style={{ padding: 14, gap: space.m }}>
          <T v="small" c={color.slate}>Move the map until the pin stands on the lodge entrance. If you are at the lodge, use your location.</T>
          <Row><Button grow small icon="crosshairs-gps" title="My location" busy={gps.busy} onPress={() => gps.run()} /><Button grow small kind="secondary" icon="auto-fix" title="Fill address" disabled={!pin} busy={fill.busy} onPress={() => fill.run()} /></Row>
        </View>
      </Card>
      {far ? <Notice tone="warn" icon="map-marker-alert-outline">This pin is outside the {city?.name!} service area. Check that it is in the right place.</Notice> : null}
      <Card style={{ gap: space.m }}>
        <Field label="Full address" value={address} onChange={setAddress} multiline maxLength={300} />
        <Field label="Landmark" placeholder="Opposite the bus stand" value={landmark} onChange={setLandmark} maxLength={150} />
        <Row style={{ alignItems: 'flex-end' }}><Field grow label="PIN code" value={pincode} onChange={(v) => setPincode(digits(v, 6))} keyboardType="number-pad" /><Button kind="secondary" title="Find" busy={jump.busy} disabled={!isPincode(pincode)} onPress={() => jump.run()} /></Row>
      </Card>
      {problem ?? save.error ? <Notice tone={save.error ? 'bad' : 'neutral'}>{problem ?? save.error}</Notice> : null}
      <Button title="Save location" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />
      <T v="small" c={color.slate}>A new location goes to our team to verify again.</T>
    </View>
  );
}
export default function Location() {
  return <LodgePage title="Location">{(l, d) => <Form key={l.id} lodge={l} d={d} />}</LodgePage>;
}
