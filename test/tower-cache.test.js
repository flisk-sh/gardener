import { afterEach, beforeEach, expect, test } from 'bun:test';
import worker from '../src/index.js';

const wolf = { repo: 'octo/cat', svg: '<svg>wolf</svg>', source: 'wolf (inference)', filled: 3, dropped: [], note: '', at: '2026-12-25T10:00:00.000Z' };
const plain = { ...wolf, svg: '<svg>plain</svg>', source: 'facts-only' };

let kept;
let reads;
beforeEach(() => {
  kept = new Map();
  reads = 0;
  globalThis.caches = { default: {
    match: async (key) => kept.get(String(key))?.clone(),
    put: async (key, response) => void kept.set(String(key), response),
  } };
});
afterEach(() => { delete globalThis.caches; });

const get = async (entry, headers = {}) => {
  const waiting = [];
  const env = { KV: { get: async (key) => (key.startsWith('tower:') ? (reads++, entry) : null), put: async () => {} } };
  const response = await worker.fetch(new Request('https://gardener.flisk.si/Octo/Cat.svg', { headers }), env, { waitUntil: (p) => waiting.push(p) });
  await Promise.all(waiting);
  return response;
};

test('a second view of a grown tower reads nothing from KV', async () => {
  const first = await get(wolf);
  const second = await get(wolf);

  expect(await first.text()).toBe('<svg>wolf</svg>');
  expect(await second.text()).toBe('<svg>wolf</svg>');
  expect(second.headers.get('etag')).toBe(first.headers.get('etag'));
  expect(second.headers.get('access-control-allow-origin')).toBe('*');
  expect(reads).toBe(1);
});

test('a client that has the tower gets 304 without a body', async () => {
  const tag = (await get(wolf)).headers.get('etag');
  const again = await get(wolf, { 'if-none-match': `W/${tag}` });

  expect(again.status).toBe(304);
  expect(await again.text()).toBe('');
  expect((await get(wolf, { 'if-none-match': '"other"' })).status).toBe(200);
});

test('a plain tower is kept for five minutes only, so a better one can replace it', async () => {
  await get(plain);
  expect([...kept.values()][0].headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');
});

test('a placeholder is never kept', async () => {
  // The tower grows in the background. Without this the test asks the real GitHub, and fails when that is slow.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('', { status: 404 });
  try {
    const response = await get(null);
    expect(await response.text()).toContain('growing this tower');
    expect([...kept.keys()].filter((key) => key.includes('/svg/'))).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
  }
});
