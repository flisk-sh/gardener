import { expect, test } from 'bun:test';
import worker from '../src/index.js';

const request = (path) => worker.fetch(new Request('https://gardener.flisk.si' + path, { redirect: 'manual' }), {});

for (const path of [
  '/github.com/acme/tool',
  '/https://github.com/acme/tool',
  '/http://github.com/acme/tool',
  '/https:/github.com/acme/tool',
  '/www.github.com/acme/tool',
  '/https://www.github.com/acme/tool',
  '/GitHub.com/acme/tool',
  '/github.com/acme/tool.git',
  '/github.com/acme/tool/',
  '/github.com/acme/tool/tree/main',
  '/https://github.com/acme/tool.git/',
  '/github.com/acme/tool?x=1#frag',
]) {
  test(`${path} redirects to /acme/tool`, async () => {
    const response = await request(path);
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toMatch(/^\/acme\/tool(\?x=1)?$/);
  });
}

test('the image and json forms keep their extension and the query', async () => {
  expect((await request('/github.com/acme/tool.svg?wait=1')).headers.get('location')).toBe('/acme/tool.svg?wait=1');
  expect((await request('/https://github.com/acme/tool.json')).headers.get('location')).toBe('/acme/tool.json');
});

test('a non-GitHub host or an incomplete address is a 404, not a crash', async () => {
  for (const path of ['/gitlab.com/acme/tool', '/https://gitlab.com/acme/tool', '/github.com/acme', '/github.com/', '/github.com/../x']) {
    const response = await request(path);
    expect(response.status).toBe(404);
  }
});

test('plain owner/repo and other routes are unchanged', async () => {
  expect((await request('/acme/tool')).status).toBe(200);
  expect((await request('/sample.svg')).status).toBe(200);
  expect((await request('/ready')).status).toBe(200);
});
