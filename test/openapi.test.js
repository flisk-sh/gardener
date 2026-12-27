// public/openapi.json is a file, so Cloudflare serves it without running the Worker. These tests keep it true.
import { expect, test } from 'bun:test';
import worker from '../src/index.js';
import { differs, doc } from './described.js';

const O = 'https://gardener.flisk.si';
const entry = { repo: 'o/r', svg: '<svg/>', source: 'facts-only', filled: 0, dropped: [], note: '', tower: { title: 'O/R', insets: [] }, at: '2026-12-25T10:00:00.000Z' };
const ask = (path, { kept = null, ...init } = {}) => worker.fetch(new Request(O + path, init), { KV: { get: async (key) => (key.startsWith('tower:') ? kept : null), put: async () => {} } }, { waitUntil() {} });

async function expectSaid(path, template, status, init = {}) {
  const res = await ask(path, init);
  const said = doc.paths[template][(init.method ?? 'GET').toLowerCase()].responses[status];
  expect([path, res.status, Object.keys(said?.content ?? {})]).toEqual([path, status, [res.headers.get('content-type').split(';')[0]]]);
  return res;
}

test('every answer is described', async () => {
  const svg = '/{owner}/{repo}.svg';
  const json = '/{owner}/{repo}.json';
  expect(Object.keys(doc.paths)).toEqual([svg, json, '/render']);
  await expectSaid('/o/r.svg', svg, 200, { kept: entry });
  await expectSaid('/o%20o/r.svg', svg, 400);
  const words = await (await expectSaid('/o/r.json', json, 200, { kept: entry })).json();
  expect(differs(words, doc.paths[json].get.responses[200].content['application/json'].schema)).toEqual([]);
  await expectSaid('/o/r.json', json, 404);
  await expectSaid('/render', '/render', 200, { method: 'POST', body: '{"title":"A"}' });
  await expectSaid('/render', '/render', 400, { method: 'POST', body: 'no' });
  await expectSaid('/render', '/render', 413, { method: 'POST', body: 'x'.repeat(20_001) });
});

test('a program gets 404 for an unknown /v1 address, and a person still gets the page', async () => {
  for (const [path, method] of [['/v1', 'GET'], ['/v1/nothing', 'GET'], ['/v1/a/b', 'GET'], ['/v1/nothing', 'POST']]) {
    const res = await ask(path, { method, headers: { accept: '*/*' } });
    expect([path, method, res.status, res.headers.get('content-type')]).toEqual([path, method, 404, 'application/json; charset=utf-8']);
  }
  expect((await ask('/v1/nothing', { headers: { accept: 'text/html' } })).status).toBe(200);
  expect(await (await ask('/llms.txt')).text()).toContain(`${O}/openapi.json`);
});
