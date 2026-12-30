import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAction } from '../core/hooks';
import { api } from '../core/services';
import { useSession } from '../core/session';
import { upload } from '../core/upload';
import { Button, Icon, Notice, Sheet, T } from './kit';
import { color } from './theme';

/** The signed-in person's photo, or the first letter of the name. A tap opens the choices. */
export function ProfilePhoto({ size = 64 }: { size?: number }) {
  const { me, setMe } = useSession();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const change = useAction(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    const file = result.canceled ? null : result.assets[0];
    if (!file) return null;
    const { fileKey } = await upload('PROFILE_PHOTO', { uri: file.uri, mimeType: file.mimeType ?? 'image/jpeg' });
    await api.common.setPhoto(fileKey);
    return api.common.me();
  }, { inline: true, done: (next) => (next ? 'Photo saved' : undefined), onDone: (next) => { if (next) { setMe(next); close(); } } });
  const remove = useAction(async () => { await api.common.removePhoto(); return api.common.me(); }, { inline: true, done: 'Photo removed', onDone: (next) => { setMe(next); close(); } });
  const error = change.error ?? remove.error;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={() => { change.reset(); remove.reset(); setOpen(true); }} style={{ width: size, height: size }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color.indigoTint, alignItems: 'center', justifyContent: 'center' }}>
          <T v="title" c={color.indigo}>{(me?.name?.trim()[0] ?? 'K').toUpperCase()}</T>
          {me?.photoUrl ? <Image source={{ uri: me.photoUrl }} style={{ position: 'absolute', width: size, height: size }} contentFit="cover" transition={150} /> : null}
        </View>
        <View style={{ position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: color.saffron, borderWidth: 2, borderColor: color.white, alignItems: 'center', justifyContent: 'center' }}><Icon name="camera" size={12} tint={color.white} /></View>
      </Pressable>
      <Sheet open={open} title="Profile photo" onClose={close}>
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <Button title="Choose a photo" icon="image-plus" busy={change.busy} disabled={remove.busy} onPress={() => change.run()} />
        {me?.photoUrl ? <Button kind="danger" title="Remove photo" busy={remove.busy} disabled={change.busy} onPress={() => remove.run()} /> : null}
      </Sheet>
    </>
  );
}
