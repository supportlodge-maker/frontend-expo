import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Tokens, TokenStore } from './client';

/** Tokens live in the phone's keystore. The browser build, used for development, falls back to localStorage. */
const kv = {
  get: async (key: string) => (Platform.OS === 'web' ? localStorage.getItem(key) : SecureStore.getItemAsync(key)),
  set: async (key: string, value: string) => (Platform.OS === 'web' ? localStorage.setItem(key, value) : SecureStore.setItemAsync(key, value)),
  remove: async (key: string) => (Platform.OS === 'web' ? localStorage.removeItem(key) : SecureStore.deleteItemAsync(key)),
};

/** Small lists kept on this phone, such as recently viewed lodges. */
export const phoneList = {
  async read<T>(name: string): Promise<T[]> {
    try {
      const list: unknown = JSON.parse((await kv.get(`kailash.${name}`)) ?? '[]');
      return Array.isArray(list) ? (list as T[]) : [];
    } catch {
      return [];
    }
  },
  write: (name: string, list: unknown[]) => kv.set(`kailash.${name}`, JSON.stringify(list)),
  clear: (name: string) => kv.remove(`kailash.${name}`),
};

let tokens: Tokens | null | undefined;
let device: string | undefined;

export const tokenStore: TokenStore = {
  async read() {
    if (tokens !== undefined) return tokens;
    const [accessToken, refreshToken] = await Promise.all([kv.get('kailash.access'), kv.get('kailash.refresh')]);
    tokens = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    return tokens;
  },
  async write(next) {
    tokens = next;
    if (next) await Promise.all([kv.set('kailash.access', next.accessToken), kv.set('kailash.refresh', next.refreshToken)]);
    else await Promise.all([kv.remove('kailash.access'), kv.remove('kailash.refresh')]);
  },
  async deviceId() {
    device ??= (await kv.get('kailash.device')) ?? undefined;
    if (!device) {
      device = Crypto.randomUUID();
      await kv.set('kailash.device', device);
    }
    return device;
  },
};
