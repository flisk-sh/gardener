import { expect, test } from 'bun:test';
import worker from '../src/index.js';

const get = async (path) => worker.fetch(new Request('https://g.example' + path), {});
const body = async (path) => (await get(path)).text();

test('English home stays English with a language pill that lists exactly English and Dansk', async () => {
  const html = await body('/');
  expect(html).toContain('<html lang="en">');
  expect(html).toContain('Grow a dependency tower from any repo');
  const pill = html.match(/<details class="lang">.*?<\/details>/s)[0];
  expect(pill).toContain('aria-label="Language"');
  expect(pill).toContain('<span>EN</span>');
  expect(pill.match(/<a /g).length).toBe(2);
  expect(pill.indexOf('English')).toBeLessThan(pill.indexOf('Dansk'));
  expect(pill).toContain('href="/da/" hreflang="da" lang="da"');
  expect(pill).toContain('hreflang="en" lang="en" aria-current="true"');
});

test('Danish home is in Danish, marked machine translated, and links back to English', async () => {
  const res = await get('/da/');
  expect(res.status).toBe(200);
  const html = await res.text();
  expect(html).toContain('<html lang="da">');
  expect(html).toContain('Dyrk et afhængighedstårn fra ethvert repo');
  expect(html).toContain('maskinoversat');
  expect(html).toContain('action="/da/check"');
  expect(html).toContain('<span>DA</span>');
  expect(html).toContain('href="/" hreflang="en" lang="en"');
  expect(html).toContain('hreflang="da" lang="da" aria-current="true"');
  expect(html).toContain('<link rel="canonical" href="https://g.example/da/">');
  expect(html).not.toContain('Grow tower');
});

test('both home pages list every language and x-default as alternates', async () => {
  for (const path of ['/', '/da/']) {
    const html = await body(path);
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://g.example/">');
    expect(html).toContain('<link rel="alternate" hreflang="da" href="https://g.example/da/">');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://g.example/">');
  }
});

test('sitemap and robots serve the Danish home', async () => {
  const sitemap = await body('/sitemap.xml');
  expect(sitemap).toContain('<loc>https://gardener.flisk.si/da/</loc>');
  expect(sitemap.split('hreflang="da"').length - 1).toBe(2);
  expect(await body('/robots.txt')).toContain('Allow: /da/$');
});

test('the Danish check form redirects to the Danish repo page, and a bad repo shows a Danish error', async () => {
  const ok = await get('/da/check?repo=github.com/flisk-sh/flisk');
  expect(ok.status).toBe(302);
  expect(ok.headers.get('location')).toBe('/da/flisk-sh/flisk');
  const bad = await get('/da/check?repo=nope');
  expect(bad.status).toBe(400);
  expect(await bad.text()).toContain('Skriv et GitHub-repo');
});

test('the Danish repo page is Danish, not indexed, and its pill points at the same repo in English', async () => {
  const html = await body('/da/flisk-sh/flisk');
  expect(html).toContain('<html lang="da">');
  expect(html).toContain('Dyrker tårnet');
  expect(html).toContain('noindex,nofollow');
  expect(html).toContain('href="/flisk-sh/flisk" hreflang="en"');
  const en = await body('/flisk-sh/flisk');
  expect(en).toContain('Growing the tower');
  expect(en).toContain('href="/da/flisk-sh/flisk" hreflang="da"');
});

test('/da redirects to /da/ and nothing redirects by browser language', async () => {
  expect((await get('/da')).headers.get('location')).toBe('/da/');
  const res = await worker.fetch(new Request('https://g.example/', { headers: { 'accept-language': 'da-DK,da;q=0.9' } }), {});
  expect(res.status).toBe(200);
  expect(await res.text()).toContain('<html lang="en">');
});

test('the pill closes on Escape and on an outside click, and is keyboard reachable', async () => {
  const html = await body('/');
  expect(html).toContain("e.key==='Escape'");
  expect(html).toContain('d.contains(e.target)');
  expect(html).toContain('<summary aria-label="Language">');
});
