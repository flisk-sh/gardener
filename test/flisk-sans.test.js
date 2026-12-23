import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { notFoundPage, page, resultPage } from '../src/page';
import { withSecurityHeaders } from '../src/security-headers';

const LINK = '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1">';

test('every page links the Flisk Sans stylesheet and sets it as the text font', () => {
  for (const html of [page('https://gardener.flisk.si'), notFoundPage('https://gardener.flisk.si', '/nope'), resultPage('https://gardener.flisk.si', 'owner/repo')]) {
    expect(html).toContain(LINK);
    expect(html).toContain('"Flisk Sans"');
  }
});

test('the privacy page links Flisk Sans and says GitHub receives the visitor IP address', () => {
  const html = readFileSync(new URL('../public/privacy/index.html', import.meta.url), 'utf8');
  expect(html).toContain(LINK);
  expect(html).toContain('raw.githubusercontent.com');
  expect(readFileSync(new URL('../PRIVACY.md', import.meta.url), 'utf8')).toContain('GitHub receives your IP address');
});

test('the default policy allows the stylesheet host and the font host', () => {
  const csp = withSecurityHeaders(new Response('x')).headers.get('content-security-policy');
  expect(csp).toContain('style-src \'self\' \'unsafe-inline\' https://flisk.si');
  expect(csp).toContain('font-src \'self\' data: https://raw.githubusercontent.com');
});
