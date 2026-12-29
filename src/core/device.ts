import { File, Paths } from 'expo-file-system';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export interface Fix { lat: number; lng: number; accuracyM: number }

/** The phone's position, or a sentence that says what to do about it. */
export async function currentFix(precise = false): Promise<Fix> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Location is not allowed. Turn it on for this app in the phone settings.');
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Location is switched off on this phone. Turn it on and try again.');
  try {
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: precise ? Location.Accuracy.Highest : Location.Accuracy.Balanced });
    return { lat: coords.latitude, lng: coords.longitude, accuracyM: coords.accuracy ?? 0 };
  } catch {
    throw new Error('Could not find your position. Move near a window or outside and try again.');
  }
}

/** Saves a downloaded file and opens the share sheet, so it can be kept, printed or sent. */
export async function shareFile(name: string, mimeType: string, bytes: Uint8Array) {
  if (Platform.OS === 'web') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeType }));
    link.download = name;
    link.click();
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(bytes);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

const open = (url: string) => Linking.openURL(url).catch(() => undefined);
export const callPhone = (phone: string) => open(`tel:${phone.replace(/[^\d+]/g, '')}`);
export const sendMail = (address: string) => open(`mailto:${address}`);
export const openUrl = open;
export const directionsTo = (p: { latitude: number; longitude: number }) =>
  open(`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`);
