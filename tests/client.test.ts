/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError, buildQuery, createClient, OFFLINE_MESSAGE, type Tokens } from '../src/core/client';

type Call = { url: string; headers: Record<string, string>; body: unknown };
const reply = (status: number, body: unknown) => new Response(status === 204 ? null : JSON.stringify(body), { status });
const ok = (data: unknown) => reply(200, { success: true, data });

function setup(answer: (call: Call, n: number) => Response | Promise<Response>, tokens: Tokens | null = { accessToken: 'old', refreshToken: 'r1' }) {
  const calls: Call[] = [];
  const state = { tokens, ended: 0 };
  let keys = 0;
  const client = createClient({
    baseUrl: 'https://api.test/v1',
    newKey: () => `key-${++keys}`,
    onSessionEnded: () => { state.ended++; },
    store: { read: async () => state.tokens, write: async (t) => { state.tokens = t; }, deviceId: async () => 'phone' },
    fetch: (async (url: string, init: RequestInit) => {
      const call = { url, headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
      calls.push(call);
      return answer(call, calls.length);
    }) as unknown as typeof fetch,
  });
  return { client, calls, state };
}

test('unwraps data and sends the token and device', async () => {
  const { client, calls } = setup(() => ok({ id: 1 }));
  assert.deepEqual(await client.get('me', { a: 1, b: undefined, c: '' }), { id: 1 });
  assert.equal(calls[0]?.url, 'https://api.test/v1/me?a=1');
  assert.equal(calls[0]?.headers.Authorization, 'Bearer old');
  assert.equal(calls[0]?.headers['X-Device-Id'], 'phone');
});

test('calls that expire together share one refresh', async () => {
  const { client, calls, state } = setup((c) => {
    if (c.url.endsWith('auth/token/refresh')) return ok({ accessToken: 'new', refreshToken: 'r2' });
    return c.headers.Authorization === 'Bearer new' ? ok('fine') : reply(401, { success: false });
  });
  assert.deepEqual(await Promise.all([client.get('a'), client.get('b'), client.get('c')]), ['fine', 'fine', 'fine']);
  assert.equal(calls.filter((c) => c.url.endsWith('refresh')).length, 1);
  assert.deepEqual(state.tokens, { accessToken: 'new', refreshToken: 'r2' });
});

test('a refused refresh signs out, a server fault does not', async () => {
  const refused = setup(() => reply(401, { success: false, error: { code: 'X', message: 'Sign in again' } }));
  await assert.rejects(refused.client.get('a'), /Sign in again/);
  assert.equal(refused.state.ended, 1);
  assert.equal(refused.state.tokens, null);

  const down = setup((c) => (c.url.endsWith('refresh') ? reply(503, null) : reply(401, { success: false })));
  await assert.rejects(down.client.get('a'), new RegExp(OFFLINE_MESSAGE));
  assert.equal(down.state.ended, 0);
  assert.ok(down.state.tokens);
});

test('a booking repeated after no answer keeps its key, a new one gets another', async () => {
  const { client, calls } = setup((_, n) => { if (n === 1) throw new Error('network'); return ok({}); });
  const book = () => client.post('bookings', { room: 1 }, { idempotent: true });
  await assert.rejects(book(), (e: ApiError) => e.noAnswer);
  await book();
  await book();
  assert.deepEqual(calls.map((c) => c.headers['Idempotency-Key']), ['key-1', 'key-1', 'key-2']);
});

test('a wrong code at sign-in is an answer, not an expired session', async () => {
  const { client, calls, state } = setup(() => reply(401, { success: false, error: { code: 'OTP_INVALID', message: 'Wrong code' } }));
  await assert.rejects(client.post('auth/otp/verify', {}, { anonymous: true }), /Wrong code/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.headers.Authorization, undefined);
  assert.equal(state.ended, 0);
});

test('buildQuery keeps false and zero', () => assert.equal(buildQuery({ a: false, b: 0, c: null, d: 'x y' }), '?a=false&b=0&d=x%20y'));
