import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';

import type { RoomType, RoomTypeInput } from '@/api/types';
import { digits, money, parseRupees, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { MAX_ROOM_PHOTOS } from '@/core/rules';
import { api } from '@/core/services';
import { upload } from '@/core/upload';
import { LodgePage, useRoomTypes } from '@/features/partner/lodge';
import { LodgePicture } from '@/ui/brand';
import { RoomPhotos } from '@/ui/RoomPhotos';
import { Button, Card, Chip, Col, Empty, Field, IconButton, InfoRow, Loaded, Notice, Row, Sheet, Stepper, T, Toggle } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const BEDS = ['Single', 'Double', 'Queen', 'King', 'Twin', 'Double + extra bed', 'Single + extra bed', 'Dormitory'];
const rupees = (paise: number) => (paise ? String(paise / 100) : '');

function RoomSheet({ lodgeId, room, onClose }: { lodgeId: number; room: RoomType | null; onClose: () => void }) {
  const [name, setName] = useState(room?.name ?? '');
  const [total, setTotal] = useState(String(room?.totalRooms ?? ''));
  const [guests, setGuests] = useState(room?.maxGuests ?? 2);
  const [price, setPrice] = useState(rupees(room?.basePricePaise ?? 0));
  const [weekend, setWeekend] = useState(room && room.weekendPricePaise !== room.basePricePaise ? rupees(room.weekendPricePaise) : '');
  const [ac, setAc] = useState(room?.ac ?? false);
  const [bed, setBed] = useState(room?.bedType || 'Double');
  const [size, setSize] = useState(room?.sizeSqft ? String(room.sizeSqft) : '');
  const base = parseRupees(price);
  const special = weekend.trim() ? parseRupees(weekend) : base;
  const inRange = (p: number | null): p is number => p !== null && p >= 10_000 && p <= 10_000_000;
  const problem = name.trim().length < 2 ? 'Name the room type' : !(Number(total) >= 1 && Number(total) <= 500) ? 'Enter how many rooms you have (1 to 500)' : !inRange(base) ? 'The price must be ₹100 to ₹1,00,000' : !inRange(special) ? 'The weekend price must be ₹100 to ₹1,00,000' : null;
  const body = (): RoomTypeInput => ({ name: name.trim(), totalRooms: Number(total), basePricePaise: base!, weekendPricePaise: special!, maxGuests: guests, ac, bedType: bed, sizeSqft: Number(size || 0) });
  const save = useAction(() => (room ? api.owner.updateRoomType(room.id, body()) : api.owner.addRoomType(lodgeId, body())), { inline: true, done: 'Room type saved', refresh: ['room-types', 'lodge', 'lodges', 'calendar'], onDone: onClose });
  return (
    <Sheet open title={room ? 'Edit room type' : 'Add a room type'} onClose={onClose} footer={<Button title="Save" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />}>
      <Field label="Name" placeholder="Deluxe AC Double" value={name} onChange={setName} maxLength={80} />
      <Row top><Field grow label="Price a night" prefix="₹" value={price} onChange={setPrice} keyboardType="decimal-pad" /><Field grow label="Weekend price" prefix="₹" placeholder="Same" value={weekend} onChange={setWeekend} keyboardType="decimal-pad" /></Row>
      <Row top><Field grow label="Number of rooms" value={total} onChange={(v) => setTotal(digits(v, 3))} keyboardType="number-pad" /><Field grow label="Size, sq ft" placeholder="Optional" value={size} onChange={(v) => setSize(digits(v, 4))} keyboardType="number-pad" /></Row>
      <Stepper label="Guests in a room" value={guests} onChange={setGuests} max={12} />
      <Toggle label="Air conditioned" value={ac} onChange={setAc} />
      <T v="label" c={color.slate}>Beds</T><Row wrap>{BEDS.map((b) => <Chip key={b} label={b} on={bed === b} onPress={() => setBed(b)} />)}</Row>
      {room && Number(total) !== room.totalRooms ? <Notice tone="warn">The new number of rooms applies to every night of the next year.</Notice> : null}
      {(problem && name) || save.error ? <Notice tone={save.error ? 'bad' : 'neutral'}>{save.error ?? problem}</Notice> : null}
    </Sheet>
  );
}

function RoomGallery({ room, onClose }: { room: RoomType; onClose: () => void }) {
  const photos = room.photos ?? [];
  const left = MAX_ROOM_PHOTOS - photos.length;
  const [progress, setProgress] = useState<string | null>(null);
  const add = useAction(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: left });
    const files = result.canceled ? [] : result.assets.slice(0, left);
    try {
      for (const [i, file] of files.entries()) {
        setProgress(`Uploading ${i + 1} of ${files.length}`);
        const { fileKey } = await upload('ROOM_PHOTO', { uri: file.uri, mimeType: file.mimeType ?? 'image/jpeg' });
        await api.owner.addRoomPhoto(room.id, fileKey);
      }
    } finally {
      setProgress(null);
    }
    return files.length;
  }, { inline: true, refresh: ['room-types'], done: (n) => (n ? 'Photos added' : undefined) });
  const remove = useAction((id: number) => api.owner.removeRoomPhoto(room.id, id), { inline: true, refresh: ['room-types'], done: 'Photo removed' });
  const error = add.error ?? remove.error;
  return (
    <Sheet open title={`Photos of ${room.name}`} onClose={onClose} footer={<Button title="Add photos" icon="image-plus" busy={add.busy} disabled={left < 1} onPress={() => add.run()} />}>
      <T c={color.slate}>Show the bed, the bathroom and the view. Up to {MAX_ROOM_PHOTOS} photos.</T>
      {progress ? <T c={color.slate}>{progress}</T> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {photos.map((p, i) => (
        <View key={p.id}>
          <LodgePicture url={p.url} seed={room.id} height={170} round={14} />
          <View style={{ position: 'absolute', right: 10, bottom: 10 }}><Button small kind="danger" title={`Remove photo ${i + 1}`} busy={remove.busy && remove.input === p.id} onPress={() => remove.run(p.id)} /></View>
        </View>
      ))}
      {photos.length ? null : <Empty icon="image-multiple-outline" title="No photos yet" text="Guests choose faster when they can see the room." />}
    </Sheet>
  );
}

function Rooms({ lodgeId }: { lodgeId: number }) {
  const list = useRoomTypes(lodgeId);
  const [edit, setEdit] = useState<RoomType | 'new' | null>(null);
  const [gone, setGone] = useState<RoomType | null>(null);
  const [gallery, setGallery] = useState<number | null>(null);
  const shown = list.data?.find((r) => r.id === gallery);
  const remove = useAction((r: RoomType) => api.owner.removeRoomType(r.id), { inline: true, done: 'Room type removed', refresh: ['room-types', 'lodge', 'lodges'], onDone: () => setGone(null) });
  return (
    <View style={{ gap: space.m }}>
      <Button title="Add a room type" icon="plus" onPress={() => setEdit('new')} />
      <Loaded query={list}>
        {(rooms) => rooms.length ? rooms.map((r) => (
          <Card key={r.id}>
            <Row top><Col grow><T v="heading">{r.name}</T><T v="small" c={color.slate}>{[r.ac ? 'AC' : 'Non-AC', r.bedType, r.sizeSqft ? `${r.sizeSqft} sq ft` : '', `up to ${plural(r.maxGuests, 'guest')}`].filter(Boolean).join(' · ')}</T></Col>
              <IconButton name="pencil-outline" label={`Edit ${r.name}`} tint={color.royal} onPress={() => setEdit(r)} /><IconButton name="trash-can-outline" label={`Remove ${r.name}`} tint={color.red} onPress={() => { remove.reset(); setGone(r); }} /></Row>
            <InfoRow label="Rooms" value={String(r.totalRooms)} /><InfoRow label="Price a night, before GST" value={money(r.basePricePaise)} />
            {r.weekendPricePaise && r.weekendPricePaise !== r.basePricePaise ? <InfoRow label="Weekend price" value={money(r.weekendPricePaise)} /> : null}
            {r.photos?.length ? <View style={{ marginTop: 10 }}><RoomPhotos name={r.name} seed={r.id} photos={r.photos} /></View> : null}
            <View style={{ marginTop: 10 }}><Button small kind="secondary" icon="image-multiple-outline" title={r.photos?.length ? `Photos (${r.photos.length})` : 'Add photos'} onPress={() => setGallery(r.id)} /></View>
          </Card>
        )) : <Empty icon="bed-outline" title="No room types yet" text="Add each kind of room you rent, with its price." />}
      </Loaded>
      {edit ? <RoomSheet lodgeId={lodgeId} room={edit === 'new' ? null : edit} onClose={() => setEdit(null)} /> : null}
      {shown ? <RoomGallery room={shown} onClose={() => setGallery(null)} /> : null}
      <ConfirmSheet open={!!gone} danger title={`Remove ${gone?.name ?? ''}?`} text="Guests can no longer book it. A room type with coming bookings cannot be removed." confirm="Remove" busy={remove.busy} error={remove.error} onClose={() => setGone(null)} onConfirm={() => gone && remove.run(gone)} />
    </View>
  );
}
export default function RoomsPage() {
  return <LodgePage title="Room types">{(l) => <Rooms key={l.id} lodgeId={l.id} />}</LodgePage>;
}
