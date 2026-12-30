import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { LodgePicture } from './brand';
import { Sheet } from './kit';

/** A strip of small room photos. A tap shows them large. */
export function RoomPhotos({ name, seed, photos }: { name: string; seed: number; photos: { id: number; url: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {photos.map((p, i) => (
          <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={`${name}, photo ${i + 1} of ${photos.length}`} onPress={() => setOpen(true)} style={{ width: photos.length > 1 ? 132 : 220 }}>
            <LodgePicture url={p.url} seed={seed} height={92} round={10} />
          </Pressable>
        ))}
      </ScrollView>
      <Sheet open={open} title={name} onClose={() => setOpen(false)}>
        {photos.map((p) => <View key={p.id}><LodgePicture url={p.url} seed={seed} height={230} round={14} /></View>)}
      </Sheet>
    </>
  );
}
