import { QueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';

import { adminApi, authApi, commonApi, guestApi, ownerApi } from '../api/endpoints';
import { ApiError, createClient } from './client';
import { tokenStore } from './storage';

export type Variant = 'guest' | 'partner' | 'admin';
const extra = Constants.expoConfig?.extra as { apiUrl: string; variant: Variant };
export const variant = extra.variant;
export const appVersion = Constants.expoConfig?.version ?? '0.0.0';
export const appName = Constants.expoConfig?.name ?? 'Kailash';

let sessionEnded: () => void = () => {};
export const onSessionEnded = (handler: () => void) => {
  sessionEnded = handler;
};

const client = createClient({
  baseUrl: extra.apiUrl,
  store: tokenStore,
  fetch: (...args) => fetch(...args),
  newKey: () => Crypto.randomUUID(),
  onSessionEnded: () => sessionEnded(),
});

export const api = {
  auth: authApi(client),
  common: commonApi(client),
  guest: guestApi(client),
  owner: ownerApi(client),
  admin: adminApi(client),
};

export const queries = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count < 1 && error instanceof ApiError && error.noAnswer,
    },
  },
});
