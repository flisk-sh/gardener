// A visitor can type as soon as the page opens. One input a page, or the page would jump.
import { expect, test } from 'bun:test';
import { page } from '../src/page';

const focused = (html) => html.match(/<[^>]*\sautofocus[\s>]/g) ?? [];

test('the repository box has the cursor when the page opens, in both languages', () => {
  for (const lang of ['en', 'da']) {
    const html = page('https://gardener.flisk.si', { lang });
    expect(focused(html)).toHaveLength(1);
    expect(html).toMatch(/<input type="text" name="repo"[^>]* autofocus>/);
  }
});

test('a box that is filled already is left alone', () => {
  expect(focused(page('https://gardener.flisk.si', { value: 'a/b', error: 'no' }))).toHaveLength(0);
});
