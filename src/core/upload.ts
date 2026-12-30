import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Presigned } from '../api/types';
import { ApiError } from './client';
import { api } from './services';

const MAX_BYTES = 10 * 1024 * 1024;
export type Purpose = 'LODGE_PHOTO' | 'ROOM_PHOTO' | 'PROFILE_PHOTO' | 'KYC_DOC' | 'ID_PROOF' | 'APPLICATION';
export interface Picked { uri: string; mimeType: string }

async function readBytes(uri: string): Promise<Uint8Array<ArrayBuffer>> {
  if (Platform.OS === 'web') return new Uint8Array(await (await fetch(uri)).arrayBuffer());
  return new Uint8Array(await new File(uri).bytes());
}

/** Files go straight to storage with a one-time link. The backend only learns the key. */
export async function upload(purpose: Purpose, file: Picked): Promise<{ fileKey: string; sha256: string }> {
  const picture = purpose.endsWith('_PHOTO');
  const allowed = picture ? ['image/jpeg', 'image/png', 'image/webp'] : ['image/jpeg', 'image/png', 'application/pdf', ...(purpose === 'APPLICATION' ? [] : ['image/webp'])];
  if (!allowed.includes(file.mimeType)) {
    throw new Error(picture ? 'Choose a JPG, PNG or WebP photo' : 'Choose a JPG, PNG or PDF file');
  }
  const bytes = await readBytes(file.uri);
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error('The file must be under 10 MB');

  const slot: Presigned = purpose === 'APPLICATION'
    ? await api.auth.presignRequest(file.mimeType).then((s) => ({ ...s, fileKey: s.storageKey }))
    : await (purpose === 'PROFILE_PHOTO' ? api.common : api.owner).presign({ purpose, contentType: file.mimeType, sizeBytes: bytes.length });
  let response: Response;
  try {
    response = await fetch(slot.uploadUrl, { method: slot.method, headers: slot.headers, body: bytes });
  } catch {
    throw new ApiError('UPLOAD_FAILED', 'The file could not be uploaded. Check your connection and try again.', 0);
  }
  if (!response.ok) throw new ApiError('UPLOAD_FAILED', 'The file could not be uploaded. Please try again.', response.status);

  const hash = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes));
  return { fileKey: slot.fileKey, sha256: Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') };
}

/** ID photos must not stay on the reception phone. */
export function discard(uri: string) {
  if (Platform.OS === 'web') return;
  try {
    new File(uri).delete();
  } catch {
    // The system clears the cache folder on its own.
  }
}
