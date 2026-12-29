import { useState } from 'react';
import { View } from 'react-native';

import type { City } from '@/api/types';
import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Col, Field, Icon, Loaded, Notice, Row, Sheet, T } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { ConfirmSheet, useCities } from '@/ui/shared';
import { color, radius, space } from '@/ui/theme';

const INDIA = { lat: 17.385, lng: 78.4867 };
export default function Cities() {
  const list = useCities();
  const [open, setOpen] = useState<City | 'new' | null>(null);
  const [stopping, setStopping] = useState<City | null>(null);
  const [name, setName] = useState('');
  const [state, setState] = useState('');
  const [km, setKm] = useState('25');
  const [pin, setPin] = useState(INDIA);
  const [at, setAt] = useState(INDIA);
  const start = (c: City | 'new') => {
    save.reset();
    const centre = c === 'new' ? INDIA : { lat: c.centerLat, lng: c.centerLng };
    setName(c === 'new' ? '' : c.name); setState(c === 'new' ? '' : c.state); setKm(c === 'new' ? '25' : String(c.serviceRadiusKm)); setPin(centre); setAt(centre); setOpen(c);
  };
  const save = useAction(() => (open === 'new' || !open
    ? api.admin.addCity({ name: name.trim(), state: state.trim(), centerLat: pin.lat, centerLng: pin.lng, serviceRadiusKm: Number(km) })
    : api.admin.updateCity(open.id, { name: name.trim(), serviceRadiusKm: Number(km) })), { inline: true, refresh: ['cities'], done: 'City saved', onDone: () => setOpen(null) });
  const stop = useAction((id: number) => api.admin.updateCity(id, { active: false }), { inline: true, refresh: ['cities'], done: 'City closed', onDone: () => setStopping(null) });
  const bad = name.trim().length < 2 || state.trim().length < 2 || !(Number(km) >= 1 && Number(km) <= 200);
  return (
    <Screen title="Cities" need={['MASTER_MANAGE']} onRefresh={list.refetch}>
      <Button icon="plus" title="Add a city" onPress={() => start('new')} />
      <Loaded query={list}>
        {(all) => all.map((c) => (
          <Card key={c.id} pad={14} label={`${c.name}, edit`} onPress={() => start(c)}><Row gap={space.m}><Icon name="map-marker-radius-outline" size={26} tint={color.saffron} /><Col grow><T v="strong">{c.name}</T><T v="small" c={color.slate}>{c.state} · within {c.serviceRadiusKm} km</T></Col><Icon name="pencil-outline" /></Row></Card>
        ))}
      </Loaded>
      <Sheet open={!!open} title={open === 'new' ? 'Add a city' : name || 'City'} onClose={() => setOpen(null)}>
        <Field label="Name" value={name} onChange={setName} maxLength={60} />
        {open === 'new' ? <Field label="State" value={state} onChange={setState} maxLength={60} /> : null}
        <Field label="Service area, km from the centre" value={km} onChange={(v) => setKm(digits(v, 3))} keyboardType="number-pad" hint="1 to 200. Lodges outside it get a warning." />
        <View style={{ height: 220, borderRadius: radius.l, overflow: 'hidden' }}><MapView key={open === 'new' ? 'new' : (open?.id ?? 0)} onMove={open === 'new' ? (lat, lng) => setPin({ lat, lng }) : undefined} state={{ center: at, zoom: open === 'new' ? 6 : 10, picking: open === 'new', pins: open && open !== 'new' ? [{ id: open.id, lat: open.centerLat, lng: open.centerLng, label: open.name }] : [], accuracyM: null }} /></View>
        {open === 'new' ? <T v="small" c={color.slate}>Move the map until the pin stands on the city centre.</T> : null}
        {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
        <Button title="Save city" busy={save.busy} disabled={bad} onPress={() => save.run()} />
        {open && open !== 'new' ? <Button kind="danger" title="Close this city" onPress={() => { stop.reset(); setStopping(open); setOpen(null); }} /> : null}
      </Sheet>
      <ConfirmSheet open={!!stopping} danger title={`Close ${stopping?.name ?? ''}?`} text="Guests can no longer choose this city, and it also leaves this list. Bookings already made stay as they are. Opening it again needs the technical team." confirm="Close city" busy={stop.busy} error={stop.error} onClose={() => setStopping(null)} onConfirm={() => stopping && stop.run(stopping.id)} />
    </Screen>
  );
}
