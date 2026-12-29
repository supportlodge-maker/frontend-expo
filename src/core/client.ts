/** Talks to the Kailash backend: envelope, sign-in tokens, retries. No React Native imports, so tests can run it. */

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  /** True when no answer came back, so the server may or may not have done the work. */
  get noAnswer() {
    return this.status === 0 || this.status >= 500;
  }
}

export const OFFLINE_MESSAGE = 'Could not reach the server. Check your connection and try again.';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStore {
  read(): Promise<Tokens | null>;
  write(tokens: Tokens | null): Promise<void>;
  deviceId(): Promise<string>;
}

type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  /** Bookings must never be made twice: a repeat of the same request after no answer reuses its key. */
  idempotent?: boolean;
  /** Sign-in calls go out without a token, and a 401 on them is an answer, not an expired session. */
  anonymous?: boolean;
  timeoutMs?: number;
}

export interface ClientConfig {
  baseUrl: string;
  store: TokenStore;
  fetch: typeof fetch;
  newKey: () => string;
  onSessionEnded: () => void;
}

export function buildQuery(query?: Query): string {
  const parts = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export function createClient(config: ClientConfig) {
  const base = config.baseUrl.endsWith('/') ? config.baseUrl : `${config.baseUrl}/`;
  const pendingKeys = new Map<string, string>();
  let refreshing: Promise<Tokens | null> | null = null;

  async function send(method: string, path: string, options: RequestOptions, token: string | null, key?: string) {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Device-Id': await config.store.deviceId(),
    };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (key) headers['Idempotency-Key'] = key;

    const abort = new AbortController();
    // The free server sleeps when idle and can take most of a minute to wake up.
    const timer = setTimeout(() => abort.abort(), options.timeoutMs ?? 70_000);
    try {
      return await config.fetch(base + path + buildQuery(options.query), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: abort.signal,
      });
    } catch {
      throw new ApiError('OFFLINE', OFFLINE_MESSAGE, 0);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The server replaces both tokens on each refresh, so calls that expire together share one refresh. */
  function refresh(): Promise<Tokens | null> {
    refreshing ??= (async () => {
      const current = await config.store.read();
      if (!current) return null;
      const response = await send('POST', 'auth/token/refresh', { body: { refreshToken: current.refreshToken } }, null);
      if (response.status >= 500 || response.status === 429) {
        throw new ApiError('OFFLINE', OFFLINE_MESSAGE, 0);
      }
      const payload = await readJson(response);
      const data = payload?.data as Tokens | undefined;
      if (!response.ok || !data?.accessToken) {
        await config.store.write(null);
        config.onSessionEnded();
        return null;
      }
      const next = { accessToken: data.accessToken, refreshToken: data.refreshToken };
      await config.store.write(next);
      return next;
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function exchange(method: string, path: string, options: RequestOptions): Promise<Response> {
    const signature = `${method} ${path} ${JSON.stringify(options.body ?? null)}`;
    let key: string | undefined;
    if (options.idempotent) {
      key = pendingKeys.get(signature) ?? config.newKey();
      pendingKeys.set(signature, key);
    }
    const tokens = options.anonymous ? null : await config.store.read();
    let response = await send(method, path, options, tokens?.accessToken ?? null, key);
    if (response.status === 401 && tokens) {
      const latest = await config.store.read();
      const next = latest && latest.accessToken !== tokens.accessToken ? latest : await refresh();
      if (next) response = await send(method, path, options, next.accessToken, key);
    }
    if (response.status < 500) pendingKeys.delete(signature);
    return response;
  }

  async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const response = await exchange(method, path, options);
    if (response.status === 204) return undefined as T;
    const payload = await readJson(response);
    if (response.ok && payload?.success !== false) return payload?.data as T;
    throw toError(response, payload);
  }

  return {
    get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, { ...options, body }),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PUT', path, { ...options, body }),
    del: <T = void>(path: string) => request<T>('DELETE', path),
    /** Files such as invoices and CSV exports. */
    async download(path: string, query?: Query): Promise<Uint8Array> {
      const response = await exchange('GET', path, { query });
      if (!response.ok) throw toError(response, await readJson(response));
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}

export type Client = ReturnType<typeof createClient>;

interface Envelope {
  success?: boolean;
  data?: unknown;
  error?: { code?: string; message?: string; details?: unknown } | null;
}

async function readJson(response: Response): Promise<Envelope | null> {
  try {
    return (await response.json()) as Envelope;
  } catch {
    return null;
  }
}

function toError(response: Response, payload: Envelope | null): ApiError {
  const code = payload?.error?.code ?? `HTTP_${response.status}`;
  const message =
    payload?.error?.message ||
    (response.status >= 500
      ? 'The server had a problem. Please try again in a moment.'
      : 'That did not work. Please try again.');
  return new ApiError(code, message, response.status);
}

export function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}
