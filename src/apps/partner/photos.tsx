import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';

import type { LodgeDetail, Photo } from '@/api/types';
import { useAction } from '@/core/hooks';
import { MAX_LODGE_PHOTOS, MIN_LODGE_PHOTOS } from '@/core/rules';
import { api } from '@/core/services';
import { upload } from '@/core/upload';
import { LodgePage } from '@/features/partner/lodge';
import { LodgePicture } from '@/ui/brand';
import { Button, Card, Empty, Notice, Pill, Row, T } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

function Gallery({ d }: { d: LodgeDetail }) {
  const [progress, setProgress] = useState<string | null>(null);
  const [gone, setGone] = useState<Photo | null>(null);
  const room = MAX_LODGE_PHOTOS - d.photos.length;
  const add = useAction(async (camera: boolean) => {
    if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error('The camera is not allowed. Turn it on for this app in the phone settings.');
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: Math.min(10, room) });
    const files = result.canceled ? [] : result.assets;
    let first = !d.photos.length;
    try {
      for (const [i, file] of files.entries()) {
        setProgress(`Uploading ${i + 1} of ${files.length}`);
        const { fileKey } = await upload('LODGE_PHOTO', { uri: file.uri, mimeType: file.mimeType ?? 'image/jpeg' });
        await api.owner.addPhoto(d.id, fileKey, first);
        first = false;
      }
    } finally {
      setProgress(null);
    }
    return files.length;
  }, { refresh: ['lodge'], inline: true, done: (n) => (n ? 'Photos added' : undefined) });
  const cover = useAction((p: Photo) => api.owner.orderPhotos(d.id, [p.id, ...d.photos.filter((x) => x.id !== p.id).map((x) => x.id)], p.id), { refresh: ['lodge'], done: 'Cover photo changed' });
  const remove = useAction((p: Photo) => api.owner.removePhoto(d.id, p.id), { refresh: ['lodge'], done: 'Photo removed', inline: true, onDone: () => setGone(null) });
  return (
    <View style={{ gap: space.l }}>
      <Notice tone="info" icon="camera-outline">Show the entrance, a room, the bathroom and the view. Clear daylight photos get more bookings. At least {MIN_LODGE_PHOTOS}, up to {MAX_LODGE_PHOTOS}.</Notice>
      <Row><Button grow title="Add photos" icon="image-plus" busy={add.busy} disabled={room < 1} onPress={() => add.run(false)} /><Button grow kind="secondary" title="Take one" icon="camera-outline" disabled={add.busy || room < 1} onPress={() => add.run(true)} /></Row>
      {progress ? <T c={color.slate}>{progress}</T> : null}
      {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
      {d.photos.length ? d.photos.map((p) => (
        <Card key={p.id} pad={0} style={{ overflow: 'hidden' }}>
          <LodgePicture url={p.url} seed={d.id} height={190} />
          <Row style={{ padding: 10 }}>{p.isCover ? <Pill tone="good" icon="check" label="Cover photo" /> : <Button small kind="secondary" title="Make cover" busy={cover.busy && cover.input === p} onPress={() => cover.run(p)} />}<View style={{ flex: 1 }} /><Button small kind="danger" title="Remove" onPress={() => { remove.reset(); setGone(p); }} /></Row>
        </Card>
      )) : <Empty icon="image-multiple-outline" title="No photos yet" text="The first photo becomes the cover." />}
      <ConfirmSheet open={!!gone} danger title="Remove this photo?" text="Guests will no longer see it." confirm="Remove" busy={remove.busy} error={remove.error} onClose={() => setGone(null)} onConfirm={() => gone && remove.run(gone)} />
    </View>
  );
}
export default function Photos() {
  return <LodgePage title="Photos">{(_, d) => <Gallery key={d.id} d={d} />}</LodgePage>;
}
