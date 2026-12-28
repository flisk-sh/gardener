import { traced } from './trace.js';
import { loadFacts, validRepo } from './github.js';
import { askWolf, buildMessages, fallbackTower, mergeTower, parseTower } from './wolf.js';
import { renderTower } from './tower.js';
import { parseRepoInput } from './repo-input.js';
import { copy, notFoundPage, page, resultPage } from './page.js';
import SAMPLE from './sample.js';
import { withSecurityHeaders } from './security-headers.js';
import { OG_PNG } from './og.js';
import { ICON_SVG, TOUCH_PNG_BASE64 } from './icon.js';

const appleTouchIcon = Uint8Array.from(atob(TOUCH_PNG_BASE64), (c) => c.charCodeAt(0));

// Bump when the prompt or the drawing changes: it is part of the cache key, so old towers are not served for a week.
export const VERSION = 'v15';
const SVG = { 'content-type': 'image/svg+xml; charset=utf-8', 'access-control-allow-origin': '*' };
const TTL_WOLF = 7 * 86400;
const TTL_PLAIN = 3600;

// facts (code) -> labels (Wolf) -> checked and merged with plain facts (code). No drawing here.
export async function buildTower(owner, repo, env = {}, { fetchImpl = fetch } = {}) {
  const facts = await loadFacts(owner, repo, { fetchImpl, token: env.GITHUB_TOKEN });
  if (facts.error) return { error: facts.error, status: facts.status };
  const plain = fallbackTower(facts);
  let source = 'facts-only';
  let model = null;
  let note = '';
  try {
    const answer = await askWolf(buildMessages(facts), env, fetchImpl);
    if (answer.text) {
      model = parseTower(answer.text, facts);
      source = model ? `wolf (${answer.via})` : 'facts-only';
      if (!model) note = 'the model did not return usable JSON';
    } else {
      note = answer.error === 'no-model' ? '' : answer.error || '';
    }
  } catch (e) {
    note = `model call failed: ${String(e?.message || e).slice(0, 120)}`;
  }
  const { tower, filled } = mergeTower(model, plain);
  return { facts, tower, source, filled, dropped: tower.dropped || [], note };
}

// KV on the free plan stops at 1,000 writes a day. When it does, the site keeps working: no cache, no counters, no background growth.
const safe = async (fn, fallback = null) => {
  try {
    return await fn();
  } catch {
    return fallback;
  }
};

// ---- per-data-center scratch values in the Cache API: free and unmetered, unlike KV (1,000 writes a day for the whole account).
// A value lives in one Cloudflare location only, so it suits what may be approximate: one visitor's hourly count (a visitor stays on
// one location) and the "growing" marker. The global daily caps stay in KV, where they must be exact.
const localMemory = new Map();
export const _clearLocal = () => localMemory.clear();
const localUrl = (key) => `https://gardener.local/${encodeURIComponent(key)}`;
async function localGet(key) {
  const cache = globalThis.caches?.default;
  if (!cache) return localMemory.get(key) ?? null;
  return safe(async () => { const r = await cache.match(localUrl(key)); return r ? r.text() : null; }, null);
}
async function localPut(key, value, ttl) {
  const cache = globalThis.caches?.default;
  if (!cache) return void localMemory.set(key, value);
  await safe(() => cache.put(localUrl(key), new Response(value, { headers: { 'cache-control': `max-age=${ttl}` } })));
}

// ---- limits: the model is the expensive part, so it is capped per day and per visitor. Over a cap the tower is still drawn, from facts only.
async function allowModel(env, ip) {
  if (!env.KV) return true;
  const now = new Date().toISOString();
  const dailyKey = `cap:${now.slice(0, 10)}`;
  const ipKey = `ip:${ip}:${now.slice(0, 13)}`;
  const [d, i] = await Promise.all([safe(() => env.KV.get(dailyKey)), localGet(ipKey)]);
  if (Number(d || 0) >= Number(env.DAILY_MODEL_CAP ?? 6) || Number(i || 0) >= Number(env.IP_HOURLY ?? 3)) return false;
  await Promise.all([safe(() => env.KV.put(dailyKey, String(Number(d || 0) + 1), { expirationTtl: 172800 })), localPut(ipKey, String(Number(i || 0) + 1), 3600)]);
  return true;
}

// Growing a tower costs GitHub calls and CPU even without the model, and one flood must not use up the account's 100,000 requests a day
// (every Worker on the account stops with it). So growing itself has a daily cap too; over it the answer is cheap.
async function allowGrow(env) {
  if (!env.KV) return true;
  const key = `gen:${new Date().toISOString().slice(0, 10)}`;
  const n = Number((await safe(() => env.KV.get(key))) || 0);
  if (n >= Number(env.GENERATE_DAILY_CAP ?? 100)) return false;
  await safe(() => env.KV.put(key, String(n + 1), { expirationTtl: 172800 }));
  return true;
}

// ---- cache: one entry per repo (KV in production, memory in dev and tests)
const memory = new Map();
const cacheKey = (repo) => `tower:${VERSION}:${repo.toLowerCase()}`;
async function getEntry(env, repo) {
  if (env.KV) return safe(() => env.KV.get(cacheKey(repo), { type: 'json' }));
  return memory.get(cacheKey(repo)) || null;
}
async function putEntry(env, repo, entry) {
  const ttl = entry.source.startsWith('wolf') ? TTL_WOLF : TTL_PLAIN;
  if (env.KV) await safe(() => env.KV.put(cacheKey(repo), JSON.stringify(entry), { expirationTtl: ttl }));
  else memory.set(cacheKey(repo), entry);
}
export const _clearMemory = () => memory.clear();

export async function grow(owner, repo, env, { ip = 'unknown', fetchImpl = fetch } = {}) {
  if (!(await allowGrow(env))) return { error: 'resting', status: 503 };
  const useModel = await allowModel(env, ip);
  const built = await buildTower(owner, repo, useModel ? env : { GITHUB_TOKEN: env.GITHUB_TOKEN }, { fetchImpl });
  if (built.error) return built;
  const entry = {
    repo: `${owner}/${repo}`,
    svg: renderTower(built.tower, { seed: `${owner}/${repo}` }),
    source: built.source,
    filled: built.filled,
    dropped: built.dropped,
    note: [useModel ? built.note : 'the model has no free allowance left for now', built.facts.source === 'jsdelivr' ? 'file list via jsDelivr (GitHub limits this server): no stars or description' : ''].filter(Boolean).join(' · '),
    tower: built.tower,
    at: new Date().toISOString(),
  };
  await putEntry(env, `${owner}/${repo}`, entry);
  return { entry };
}

const placeholder = (repo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 260" width="900" height="260" role="img" aria-label="Gardener is growing the tower of ${repo.replace(/[^\w./-]/g, '')}"><rect width="900" height="260" fill="#fbfaf7"/><g font-family="Chalkboard SE, Marker Felt, Comic Sans MS, sans-serif" text-anchor="middle" fill="#222"><text x="450" y="110" font-size="34">Gardener is growing this tower</text><text x="450" y="160" font-size="22">${repo.replace(/[^\w./-]/g, '')}</text><text x="450" y="205" font-size="18" fill="#66635c">reload in about a minute</text></g></svg>`;

// A tower the model wrote is kept for a day. A plain-facts one is replaced by a better one as soon as the model has allowance again, so browsers and
// image proxies must not keep it for long (an hour of max-age is why a visitor kept seeing the blank tower after a better one existed).
const svgResponse = (entry) => new Response(entry.svg, { headers: { ...SVG, 'cache-control': entry.source.startsWith('wolf') ? 'public, max-age=3600, s-maxage=86400' : 'public, max-age=300, s-maxage=300', 'x-gardener-source': entry.source, 'x-gardener-fields-from-model': String(entry.filled) } });
// The same tower always has the same tag, so a browser or image proxy that still has it is told so (304) instead of getting 95 KB again.
const towerTag = (entry) => `"${VERSION}-${Date.parse(entry.at).toString(36)}"`;
const hasTag = (request, tag) => (request.headers.get('if-none-match') ?? '').split(',').some((value) => value.trim() === '*' || value.trim().replace(/^W\//, '') === tag);

// A grown tower is kept in this location's edge cache for as long as its cache-control says, so repeat views read nothing from KV.
const edgeKey = (repo) => `https://gardener.local/svg/${VERSION}/${encodeURIComponent(repo.toLowerCase())}`;
async function towerResponse(request, repo, load, ctx) {
  const cache = globalThis.caches?.default;
  let response = cache && await safe(() => cache.match(edgeKey(repo)));
  if (!response) {
    const entry = await load();
    if (!entry) return null;
    response = svgResponse(entry);
    response.headers.set('etag', towerTag(entry));
    if (cache) ctx.waitUntil(safe(() => cache.put(edgeKey(repo), response.clone())));
  }
  if (hasTag(request, response.headers.get('etag'))) return new Response(null, { status: 304, headers: response.headers });
  return response;
}
const text = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

async function cachedHome(request, body) {
  const bytes = new TextEncoder().encode(body);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const tag = '"' + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('') + '"';
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', etag: tag };
  if (hasTag(request, tag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : bytes, { headers });
}

// RFC 9116. A test fails a month before Expires, so the date gets renewed.
export const SECURITY_TXT = `Contact: https://github.com/flisk-sh/gardener/security/advisories/new
Expires: 2027-12-01T00:00:00.000Z
Preferred-Languages: en
Canonical: https://gardener.flisk.si/.well-known/security.txt
Policy: https://github.com/flisk-sh/gardener/blob/main/SECURITY.md
`;

// Every /<owner>/<repo> is a valid URL, so the space is endless: crawlers get the home page only (the same lesson as tools.flisk.si, where GPTBot
// followed endless filter links and used up the account's Workers Free limit).
export const ROBOTS = 'User-agent: *\nAllow: /$\nAllow: /da/$\nDisallow: /\n\nSitemap: https://gardener.flisk.si/sitemap.xml\n';
export const SITEMAP = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + ['/', '/da/'].map((p) => `<url><loc>https://gardener.flisk.si${p}</loc><xhtml:link rel="alternate" hreflang="en" href="https://gardener.flisk.si/"/><xhtml:link rel="alternate" hreflang="da" href="https://gardener.flisk.si/da/"/><xhtml:link rel="alternate" hreflang="x-default" href="https://gardener.flisk.si/"/></url>`).join('') + '</urlset>\n';

const app = {
  async fetch(request, env = {}, ctx = { waitUntil() {} }) {
    const url = new URL(request.url);
    const origin = env.PUBLIC_ORIGIN || url.origin;
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const get = request.method === 'GET' || request.method === 'HEAD';

    if (url.pathname === '/ready') return text('ok');
    if (url.pathname === '/' && get) return cachedHome(request, page(origin));
    if (url.pathname === '/da' && get) return new Response(null, { status: 301, headers: { location: '/da/' } });
    if (url.pathname === '/da/' && get) return cachedHome(request, page(origin, { lang: 'da' }));
    if (url.pathname === '/llms.txt') return new Response('# Gardener\n\n> Render a GitHub repository as a visual tower.\n\n## API\n- [Description of the API](https://gardener.flisk.si/openapi.json): OpenAPI 3.1, every call with its answers\n- The drawing of a repository: https://gardener.flisk.si/<owner>/<repo>.svg?wait=1\n\n## Links\n- [Gardener](https://gardener.flisk.si/)\n- [Source](https://github.com/flisk-sh/gardener)\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/.well-known/security.txt' && get) return new Response(SECURITY_TXT, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/robots.txt') return new Response(ROBOTS, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/sitemap.xml') return new Response(SITEMAP, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
    if (url.pathname === '/icon.svg') return new Response(ICON_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 308, headers: { location: '/icon.svg', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/og.png') return new Response(OG_PNG, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/apple-touch-icon.png') return new Response(appleTouchIcon, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/sample.svg') return new Response(SAMPLE, { headers: { ...SVG, 'cache-control': 'public, max-age=86400' } });

    if ((url.pathname === '/check' || url.pathname === '/da/check') && get) {
      const lang = url.pathname.startsWith('/da/') ? 'da' : 'en';
      const raw = url.searchParams.get('repo') || '';
      const repo = parseRepoInput(raw);
      if (!repo) return html(page(origin, { error: copy(lang).badRepo, value: raw.slice(0, 200), lang }), 400);
      return new Response(null, { status: 302, headers: { location: `${lang === 'da' ? '/da' : ''}/${repo}`, 'cache-control': 'no-store' } });
    }

    // /da/<owner>/<repo> is the Danish repo page. The tower itself (.svg, .json) is the same for every language, so only the page differs.
    const dm = url.pathname.match(/^\/da\/([^/]+)\/([^/.]+(?:\.[^/.]+)*?)$/);
    if (dm && get && !/\.(svg|json)$/.test(dm[2])) {
      if (!validRepo(dm[1], dm[2])) return text('not a GitHub repo name', 400);
      return html(resultPage(origin, `${dm[1]}/${dm[2]}`, VERSION, 'da'));
    }

    if (url.pathname === '/render' && request.method === 'POST') {
      const body = await request.text();
      if (body.length > 20_000) return text('too large', 413);
      const tower = parseTower(body, {}, { grounded: false });
      if (!tower) return text('send a tower as JSON', 400);
      return new Response(renderTower(tower), { headers: SVG });
    }

    // gardener.flisk.si/<any GitHub address> (github.com/o/r, https://www.github.com/o/r.git/tree/main, ...) -> 301 to /o/r (keeps .svg/.json).
    const addr = get && url.pathname.match(/^\/(?:https?:\/{1,2})?(?:www\.)?github\.com\/(.+)$/i);
    if (addr) {
      const ext = addr[1].match(/^[^/]+\/[^/]+?\.(svg|json)(?:\/|$)/)?.[1];
      const repo = parseRepoInput(ext ? addr[1].replace(new RegExp(`\\.${ext}(?=/|$)`), '') : addr[1]);
      if (repo) return new Response(null, { status: 301, headers: { location: `/${repo}${ext ? '.' + ext : ''}${url.search}`, 'cache-control': 'public, max-age=86400' } });
      return text('not a GitHub repo address: use github.com/owner/repo', 404);
    }

    const m = url.pathname.match(/^\/([^/]+)\/([^/]+?)(?:\.(svg|json))?$/);
    // Programs look for an API under /v1, and a page with 200 would look like one (flisk-sh/platform ADR 0022). A person still gets the page.
    const wantsPage = get && (request.headers.get('accept') ?? '').includes('text/html');
    if (/^\/v1(\/|$)/i.test(url.pathname) && !wantsPage && !m?.[3]) {
      return new Response(JSON.stringify({ error: `Not found. The API is described at ${origin}/openapi.json` }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', vary: 'Accept' } });
    }
    if (!m || !get || url.pathname.startsWith('/.well-known/')) {
      const accept = request.headers.get('accept') || '';
      const acceptsHtml = accept.split(',').some((range) => {
        const [type, ...params] = range.toLowerCase().split(';').map((part) => part.trim());
        return type === 'text/html' && !params.some((param) => /^q\s*=\s*0(?:\.0*)?$/.test(param));
      });
      const head = request.method === 'HEAD';
      const response = get && acceptsHtml
        ? html(head ? null : notFoundPage(origin, url.pathname), 404)
        : text(head ? null : 'not found', 404);
      response.headers.set('vary', 'Accept');
      return response;
    }
    const [, owner, repo, ext] = m;
    if (!validRepo(owner, repo)) return text('not a GitHub repo name', 400);
    const full = `${owner}/${repo}`;

    if (!ext) return html(resultPage(origin, full, VERSION));

    if (ext === 'json') {
      const entry = await getEntry(env, full);
      if (!entry) return text('not grown yet: open the repo page first', 404);
      const { svg, ...rest } = entry;
      return new Response(JSON.stringify(rest, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    }

    const cached = await towerResponse(request, full, () => getEntry(env, full), ctx);
    if (cached) return cached;

    // The repo page asks with ?wait=1 and waits for the tower. A README <img> must not wait: growing takes up to half a minute,
    // longer than image proxies wait. It gets a placeholder while the tower grows in the background.
    const wait = url.searchParams.get('wait') === '1' || !env.KV;
    if (!wait) {
      const pendingKey = `pending:${VERSION}:${full.toLowerCase()}`;
      if (!(await localGet(pendingKey))) {
        await localPut(pendingKey, '1', 120);
        ctx.waitUntil(grow(owner, repo, env, { ip }).catch(() => {}));
      }
      return new Response(placeholder(full), { headers: { ...SVG, 'cache-control': 'public, max-age=20' } });
    }
    const grown = await grow(owner, repo, env, { ip });
    if (grown.error) return text({ 'not-found': 'repo not found', 'github-rate-limited': 'GitHub is limiting requests from this server right now: try again in a few minutes', resting: 'Gardener has grown all the towers it can today (free-tier limits): try again tomorrow' }[grown.error] || 'GitHub error', grown.status || 502);
    return svgResponse(grown.entry);
  },
};

// Every response of this Worker carries the baseline security headers (see security-headers.js).
// A problem goes to traces.flisk.si, also one of a page in the visitor's browser (src/trace.js).
const handler = traced((...args) => app.fetch(...args), { browser: true });
export default { fetch: async (...args) => withSecurityHeaders(await handler(...args)) };
