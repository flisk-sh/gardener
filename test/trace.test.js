// A problem of Gardener reaches Flisk Traces, also one of a page in the visitor's browser (flisk-sh/gel ADR 0098). src/trace.js is GEL's
// shared reporter and is tested there; this holds how Gardener uses it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';

test('a page loads the reporter, and a report becomes one row without the words of the message', async () => {
  assert.match(readFileSync(new URL('../src/page.js', import.meta.url), 'utf8'), /<script src="\/api\/trace\.js" defer><\/script>/);
  const rows = [], work = [];
  const env = { TRACES: { report: async (row) => (rows.push(row), { ok: true }) } };
  const ctx = { waitUntil: (p) => work.push(p) };
  const script = await worker.fetch(new Request('https://gardener.flisk.si/api/trace.js'), env, ctx);
  assert.match(await script.text(), /sendBeacon\('\/api\/trace'/);
  assert.equal(script.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(script.headers.get('strict-transport-security'));
  const body = JSON.stringify({ name: 'TypeError', message: 'privateDraft42 is not a function', file: 'https://gardener.flisk.si/app.js', line: 1, col: 2, page: '/' });
  const res = await worker.fetch(new Request('https://gardener.flisk.si/api/trace', { method: 'POST', headers: { origin: 'https://gardener.flisk.si', 'content-length': String(body.length) }, body }), env, ctx);
  await Promise.all(work);
  assert.equal(res.status, 204);
  assert.deepEqual(rows.map((r) => r.why), ['browser: TypeError: is not a function']);
});
