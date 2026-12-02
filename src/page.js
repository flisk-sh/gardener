import { parseRepoInput } from './repo-input.js';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A sprout on a tower of blocks.
export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Gardener"><title>Gardener</title><rect width="64" height="64" rx="14" fill="#1f9d6b"/><rect x="14" y="44" width="36" height="9" rx="2" fill="#fbfaf7"/><rect x="19" y="34" width="26" height="9" rx="2" fill="#fbfaf7"/><rect x="25" y="24" width="14" height="9" rx="2" fill="#fbfaf7"/><path d="M32 23V14" stroke="#fbfaf7" stroke-width="3" stroke-linecap="round"/><path d="M32 16c0-5 4-8 9-8 0 5-4 8-9 8zM32 18c0-4-3-7-8-7 0 4 3 7 8 7z" fill="#bff3d8"/></svg>`;

const CSS = `
:root{--bg:#fbfaf7;--fg:#141413;--muted:#66635c;--line:#e3e0d7;--card:#fff;--accent:#1f9d6b;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{--bg:#141413;--fg:#eceae4;--muted:#a29f97;--line:#272a31;--card:#16181d;--accent:#5ee0a0}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-underline-offset:3px}.wrap{max-width:880px;margin:0 auto;padding:0 20px}
.skip-link{position:absolute;left:-9999px;top:0;z-index:100;padding:10px 14px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:8px;font-weight:700}.skip-link:focus{left:12px;top:12px;outline:2px solid var(--accent);outline-offset:2px}
.stage{position:relative;overflow:hidden;background:#07080c;color:#f4f3ef;--fg:#f4f3ef;--muted:#b0afba;--line:#262833;--card:#11131a;--accent:#5ee0a0}
.stage::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(60% 65% at 50% 38%,#000,transparent 75%);mask-image:radial-gradient(60% 65% at 50% 38%,#000,transparent 75%)}
.stage::after{content:"";position:absolute;inset:-10%;background:radial-gradient(38% 32% at 22% 18%,rgba(94,224,160,.30),transparent 70%),radial-gradient(32% 30% at 82% 30%,rgba(31,157,107,.28),transparent 70%),radial-gradient(40% 36% at 55% 95%,rgba(91,124,255,.22),transparent 70%);pointer-events:none}
.stage>*{position:relative;z-index:1}
header.top{background:#07080c;border-bottom:1px solid #1d2029}header.top::before,header.top::after{display:none}
header.top .wrap{max-width:1080px;display:flex;gap:20px;align-items:center;min-height:60px;font-size:15px}header.top .wrap a:nth-child(2){margin-left:auto}
header.top a{color:var(--muted);text-decoration:none}header.top a:first-child{color:var(--fg);font-weight:750;font-size:17px;display:flex;gap:10px;align-items:center}header.top img{border-radius:6px}
.hero{padding:48px 0 64px;text-align:center}
h1{font-size:clamp(34px,6.5vw,58px);line-height:1.04;letter-spacing:-.04em;font-weight:800;margin:0 auto 16px;max-width:18ch}
.grad{background:linear-gradient(92deg,#5ee0a0,#4ade80 40%,#9db0ff);-webkit-background-clip:text;background-clip:text;color:transparent}
h2{font-size:clamp(22px,3.4vw,30px);letter-spacing:-.025em;margin:0 0 14px;font-weight:780}
.lede{color:var(--muted);font-size:clamp(17px,2.3vw,19px);max-width:640px;margin:0 auto 26px}
form.repo{display:flex;gap:10px;max-width:620px;margin:0 auto;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:8px}
form.repo input{flex:1;min-width:0;background:transparent;border:0;color:var(--fg);font:15px var(--mono);padding:11px 14px}form.repo input:focus{outline:none}
form.repo:focus-within{border-color:#5ee0a0}
button,a.btn{font:inherit;font-weight:650;padding:12px 22px;border:0;border-radius:10px;background:linear-gradient(135deg,#1f9d6b,#16805a);color:#fff;cursor:pointer;text-decoration:none;display:inline-block;box-shadow:0 8px 24px -10px rgba(31,157,107,.8)}
button:hover,a.btn:hover{filter:brightness(1.1)}button.ghostbtn,a.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--fg);box-shadow:none}
.chips{margin:18px 0 0;font-size:13px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.chip{text-decoration:none;color:var(--fg);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:4px 12px;background:rgba(255,255,255,.05);font-family:var(--mono)}.chip:hover{border-color:var(--accent)}
.reassure{margin:14px 0 0;font-size:13px;color:var(--muted)}.reassure b{color:var(--accent)}
.error{max-width:620px;margin:0 auto 18px;padding:10px 14px;border-radius:10px;background:rgba(255,123,114,.16);color:var(--fg)}
.shot{margin:40px auto 0;max-width:900px;background:#fff;border-radius:18px;padding:12px;box-shadow:0 40px 100px -30px rgba(31,157,107,.55)}
.shot img{display:block;width:100%;height:auto;border-radius:10px}
@media (prefers-color-scheme:dark){.shot{background:#0d1117}}
.stats{display:grid;grid-template-columns:repeat(4,1fr);margin:56px 0 0;border-top:1px solid var(--line);text-align:left}
.stats div{padding:24px 20px 28px 0}.stats div+div{padding-left:20px;border-left:1px solid var(--line)}
.stats b{display:block;font-size:clamp(30px,4vw,48px);line-height:1;font-weight:800;letter-spacing:-.04em}.stats span{display:block;margin-top:8px;color:var(--muted);font-size:14px;line-height:1.4;max-width:22ch}
.kick{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--accent);margin:72px 0 10px}
table{width:100%;border-collapse:collapse;font-size:14px;margin:10px 0}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:650}
pre{background:#0e0f12;color:#e8e6e1;border:1px solid #272a31;border-radius:12px;padding:12px 14px;overflow-x:auto;font:13px/1.6 var(--mono);white-space:pre-wrap;word-break:break-all;margin:8px 0 0;text-align:left}
.row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:22px 0 0}
.steps{color:var(--muted);font-size:14px;margin-top:14px}
footer{margin-top:96px;border-top:1px solid var(--line);padding:26px 0 44px;color:var(--muted);font-size:14px}
@media (max-width:640px){.stats{grid-template-columns:1fr 1fr}.stats div{padding:18px 12px 20px 0}.stats div+div{padding-left:12px}.stats div:nth-child(3){padding-left:0;border-left:0}.stats div:nth-child(n+3){border-top:1px solid var(--line)}form.repo{flex-direction:column}}
.grow{padding:72px 16px;text-align:center;color:#444;font-size:17px}.grow i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#1f9d6b;margin:0 4px;animation:pulse 1.2s infinite ease-in-out}.grow i:nth-child(2){animation-delay:.2s}.grow i:nth-child(3){animation-delay:.4s}@keyframes pulse{0%,80%,100%{transform:scale(.5);opacity:.4}40%{transform:scale(1);opacity:1}}
.meta{margin:14px 0 0;font-size:13px;color:var(--muted)}.meta b{color:var(--accent)}
.lang{position:relative;margin-left:auto}header.top{position:relative;z-index:5;overflow:visible}header.top .wrap a:nth-child(2){margin-left:0}
.lang summary{list-style:none;cursor:pointer;display:inline-flex;gap:.5rem;align-items:center;white-space:nowrap;flex:none;font-size:13px;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:999px;background:rgba(255,255,255,.05);padding:5px 14px}
.lang summary::-webkit-details-marker{display:none}.lang svg{flex:none}
.lang-menu{position:absolute;right:0;top:calc(100% + 6px);width:11rem;background:#11131a;border:1px solid #262833;border-radius:12px;padding:6px;z-index:5;display:flex;flex-direction:column}
header.top .lang-menu a{color:#f4f3ef;padding:8px 10px;border-radius:8px;font-size:14px;font-weight:400}header.top .lang-menu a:hover{background:rgba(255,255,255,.08)}
header.top .lang-menu a[aria-current]{color:#5ee0a0}header.top .lang-menu a[aria-current]::after{content:" \\2713"}
`;

const EXAMPLES = ['pingdotgg/t3code', 'flisk-sh/flisk', 'flisk-sh/readme-diagram'];

// One entry per language the site serves. English is the default and lives at /, Danish at /da/. The words are machine translated.
export const LANGS = [
  { code: 'en', label: 'EN', name: 'English', prefix: '' },
  { code: 'da', label: 'DA', name: 'Dansk', prefix: '/da' },
];

const T = {
  en: {
    desc: 'Paste a GitHub repo. Gardener grows its dependency tower: the facts are counted from the repo, the words are written by the Wolf model, and the drawing is code.',
    title: 'Gardener: grow a dependency tower from any repo',
    h1: 'Grow a dependency tower from any repo',
    lede: 'Paste a GitHub repo. Gardener draws a meme tower of everything it depends on, and marks the one part holding on by a thread.',
    repoLabel: 'GitHub repository',
    grow: 'Grow tower',
    reassure: 'No sign-up · Public repos · Same repo, same tower',
    sampleAlt: 'Sample tower of the t3code repo',
    stats: ['repo in, one SVG out, works in any README', "numbers the model may invent: each must be in the repo's facts", 'to grow a new tower, then it is cached'],
    how: 'How it works',
    h2: 'Code counts. Wolf writes. Code draws.',
    th: ['Step', 'Who', 'What'],
    rows: [
      ['Facts', 'Code', 'The file tree, test files, patches, native code, workspaces, pinned versions and the README, read from GitHub'],
      ['Labels', 'Wolf', 'Picks what is the foundation, the core, the fragile neck and the jokes, in one JSON answer. A number that is not in the facts is dropped, and so is a drawing the facts do not back'],
      ['Drawing', 'Code', 'The hand-drawn tower, always the same for the same repo'],
    ],
    orType: 'Or type it',
    oneUrl: 'One URL per repo.',
    footer: (m) => `Gardener: every number is counted from the repo. The Wolf model (flisk-wolf) writes the labels while its free daily allowance lasts, and plain facts fill in after that. Nothing is stored but the finished tower. ${m.src}, made by ${m.flisk}.`,
    openSource: 'Open source',
    resultTitle: (r) => `${r} tower · Gardener`,
    growing: 'Growing the tower. A new one takes up to 30 seconds.',
    failed: (r) => `Could not grow a tower for ${r}. Is the repo public, and is GitHub answering?`,
    working: 'Counting files, asking Wolf, drawing…',
    towerAlt: (r) => `Dependency tower of ${r}`,
    copy: 'Copy README snippet',
    copied: 'Copied',
    labels: 'See the labels',
    another: 'Another repo',
    ready: 'Your tower is ready. Copy the snippet to the top of the README.',
    plain: 'Plain facts: counted from the repo, no model words',
    labelsBy: 'Labels by ',
    fields: ' fields from the model · ',
    dropped: ' dropped because the repo does not back them',
    badRepo: 'Enter a GitHub repo like owner/repo or paste its URL.',
  },
  da: {
    desc: 'Indsæt et GitHub-repo. Gardener dyrker dets afhængighedstårn: fakta tælles op fra repoet, ordene skrives af Wolf-modellen, og tegningen er kode.',
    title: 'Gardener: dyrk et afhængighedstårn fra ethvert repo',
    h1: 'Dyrk et afhængighedstårn fra ethvert repo',
    lede: 'Indsæt et GitHub-repo. Gardener tegner et mem-tårn af alt, det afhænger af, og markerer den ene del, der hænger i en tråd.',
    repoLabel: 'GitHub-repo',
    grow: 'Dyrk tårn',
    reassure: 'Ingen tilmelding · Offentlige repos · Samme repo, samme tårn',
    sampleAlt: 'Eksempel på et tårn for t3code-repoet',
    stats: ['repo ind, én SVG ud, virker i enhver README', 'tal, som modellen må opfinde: hvert tal skal stå i repoets fakta', 'om at dyrke et nyt tårn, derefter ligger det i cachen'],
    how: 'Sådan virker det',
    h2: 'Kode tæller. Wolf skriver. Kode tegner.',
    th: ['Trin', 'Hvem', 'Hvad'],
    rows: [
      ['Fakta', 'Kode', 'Filtræet, testfiler, patches, native kode, workspaces, fastlåste versioner og README, læst fra GitHub'],
      ['Etiketter', 'Wolf', 'Vælger, hvad der er fundamentet, kernen, den skrøbelige hals og vittighederne, i ét JSON-svar. Et tal, der ikke står i fakta, bliver droppet, og det samme gælder en tegning, som fakta ikke understøtter'],
      ['Tegning', 'Kode', 'Det håndtegnede tårn, altid det samme for samme repo'],
    ],
    orType: 'Eller skriv det selv',
    oneUrl: 'Én URL pr. repo.',
    footer: (m) => `Gardener: hvert tal er talt op fra repoet. Wolf-modellen (flisk-wolf) skriver etiketterne, så længe dens gratis daglige kvote rækker, og derefter udfylder rene fakta. Der gemmes ikke andet end det færdige tårn. ${m.src}, lavet af ${m.flisk}. Den danske tekst er maskinoversat.`,
    openSource: 'Open source',
    resultTitle: (r) => `${r} tårn · Gardener`,
    growing: 'Dyrker tårnet. Et nyt tager op til 30 sekunder.',
    failed: (r) => `Kunne ikke dyrke et tårn for ${r}. Er repoet offentligt, og svarer GitHub?`,
    working: 'Tæller filer, spørger Wolf, tegner…',
    towerAlt: (r) => `Afhængighedstårn for ${r}`,
    copy: 'Kopiér README-udsnit',
    copied: 'Kopieret',
    labels: 'Se etiketterne',
    another: 'Et andet repo',
    ready: 'Dit tårn er klar. Kopiér udsnittet til toppen af din README.',
    plain: 'Rene fakta: talt op fra repoet, ingen modelord',
    labelsBy: 'Etiketter fra ',
    fields: ' felter fra modellen · ',
    dropped: ' droppet, fordi repoet ikke understøtter dem',
    badRepo: 'Skriv et GitHub-repo som owner/repo, eller indsæt dets URL.',
  },
};
export const copy = (lang = 'en') => T[lang] || T.en;
const langOf = (lang) => (T[lang] ? lang : 'en');
const homeOf = (lang) => (lang === 'da' ? '/da/' : '/');
const alt = (code, path) => (code === 'da' ? '/da' : '') + (path === '/' ? '/' : path);

// The language pill: a globe and the short label of the current language, one row per language the site serves, each row the same page
// in that language. Never chosen by browser language: only by this link.
const pill = (lang, path) => `<details class="lang"><summary aria-label="Language"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span>${LANGS.find((l) => l.code === lang).label}</span></summary><div class="lang-menu">${LANGS.map((l) => `<a href="${esc(alt(l.code, path))}" hreflang="${l.code}" lang="${l.code}"${l.code === lang ? ' aria-current="true"' : ''}>${l.name}</a>`).join('')}</div></details>
<script>document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('details.lang[open]').forEach(function(d){d.open=false})});document.addEventListener('click',function(e){document.querySelectorAll('details.lang[open]').forEach(function(d){if(!d.contains(e.target))d.open=false})})</script>`;

function layout({ title, origin, body, path = '/', lang = 'en' }) {
  const t = esc(title);
  const c = copy(lang);
  const own = (lang === 'da' ? '/da' : '') + (path === '/' ? '/' : path);
  const home = path === '/';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t}</title>
<meta name="description" content="${esc(c.desc)}">
<link rel="canonical" href="${esc(origin + own)}">${home ? LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${esc(origin + (l.prefix ? l.prefix + '/' : '/'))}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${esc(origin + '/')}">` : ''}
<meta name="theme-color" content="#07080c">
<meta name="color-scheme" content="light dark">${!home ? '<meta name="robots" content="noindex,nofollow">' : ''}
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Gardener"><meta property="og:locale" content="${lang === 'da' ? 'da_DK' : 'en_US'}"><meta property="og:title" content="${t}"><meta property="og:description" content="${esc(c.desc)}"><meta property="og:url" content="${esc(origin + own)}"><meta property="og:image" content="${esc(origin)}/og.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(origin)}/og.png">
<style>${CSS}</style><script defer data-domain="gardener.flisk.si" src="https://flisk.sh/a.js"></script><script src="https://flisk.si/assets/bar.js" data-product="Gardener" data-icon="gardener" data-accent="#1f9d6b" data-text="Turn any GitHub repo into a tower you can grow." defer></script></head><body><a class="skip-link" href="#main">Skip to content</a>
<header class="top stage"><nav class="wrap" aria-label="Site"><a href="${homeOf(lang)}"><img src="/icon.svg" alt="" width="26" height="26">Gardener</a><a href="https://flisk.sh">Flisk</a>${pill(lang, path)}</nav></header>
${body}
<footer><div class="wrap">${c.footer({ src: '<a href="https://github.com/flisk-sh/gardener">' + c.openSource + '</a>', flisk: '<a href="https://flisk.sh">Flisk</a>' })}</div></footer>
</body></html>`;
}

const form = (lang, value = '') => {
  const c = copy(lang);
  return `<form class="repo" action="${lang === 'da' ? '/da/check' : '/check'}" method="get" role="search"><input type="text" name="repo" value="${esc(value)}" placeholder="github.com/owner/repo" autocomplete="off" spellcheck="false" required aria-label="${esc(c.repoLabel)}"><button type="submit">${c.grow}</button></form>
<p class="chips">${EXAMPLES.map((e) => `<a class="chip" href="${lang === 'da' ? '/da' : ''}/${e}">${e}</a>`).join('')}</p>`;
};

export function page(origin, { error = '', value = '', lang: l = 'en' } = {}) {
  const lang = langOf(l);
  const c = copy(lang);
  return layout({
    title: c.title,
    origin,
    lang,
    body: `<main id="main"><section class="hero stage"><div class="wrap">
<h1 class="grad">${c.h1}</h1>
<p class="lede">${c.lede}</p>
${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}${form(lang, value)}
<p class="reassure"><b>●</b> ${c.reassure}</p>
<div class="shot"><img src="/sample.svg" alt="${esc(c.sampleAlt)}" width="1080" height="1370"></div>
<div class="stats"><div><b>1</b><span>${c.stats[0]}</span></div><div><b>0</b><span>${c.stats[1]}</span></div><div><b>~30 s</b><span>${c.stats[2]}</span></div></div>
</div></section>
<div class="wrap"><p class="kick">${c.how}</p><h2>${c.h2}</h2>
<table><thead><tr><th>${c.th[0]}</th><th>${c.th[1]}</th><th>${c.th[2]}</th></tr></thead><tbody>
${c.rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('\n')}</tbody></table>
<p class="kick">${c.orType}</p><h2>${c.oneUrl}</h2>
<pre>https://gardener.flisk.si/owner/repo.svg</pre></div></main>`,
  });
}

export function notFoundPage(origin, path) {
  return layout({
    title: 'Page not found · Gardener',
    origin,
    path,
    body: `<main id="main"><section class="hero stage"><div class="wrap">
<h1 class="grad">Page not found</h1>
<a class="btn" href="/">Back to Gardener</a>
</div></section></main>`,
  });
}

export function resultPage(origin, repo, version = '', l = 'en') {
  const lang = langOf(l);
  const c = copy(lang);
  const u = `${origin}/${repo}.svg`;
  const snippet = `<p align="center"><img src="${u}" alt="${c.towerAlt(repo)}" width="100%"></p>`;
  const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return layout({
    title: c.resultTitle(repo),
    origin,
    lang,
    path: `/${repo}`,
    body: `<main id="main"><section class="hero stage"><div class="wrap">
<h1 class="grad">${esc(repo)}</h1>
<p class="lede" id="lede">${c.growing}</p>
<p id="err" class="error" role="alert" hidden>${esc(c.failed(repo))}</p>
<div class="shot"><div id="grow" class="grow"><i></i><i></i><i></i><br>${c.working}</div><img id="img" alt="${esc(c.towerAlt(repo))}" width="1080" height="1370" hidden></div>
<p class="meta" id="meta" hidden></p>
<div class="row"><button id="copy" type="button" class="ghostbtn">${c.copy}</button><a class="btn ghost" href="/${esc(repo)}.json" id="json" hidden>${c.labels}</a><a class="btn ghost" href="${homeOf(lang)}">${c.another}</a></div>
<pre id="snip">${esc(snippet)}</pre>
</div></section></main>
<script>
const s=${js(snippet)},version=${js(String(version))},repo=${js(repo)},T=${js({ copy: c.copy, copied: c.copied, ready: c.ready, plain: c.plain, labelsBy: c.labelsBy, fields: c.fields, dropped: c.dropped })},c=document.getElementById('copy'),img=document.getElementById('img');
c.onclick=()=>navigator.clipboard.writeText(s).then(()=>{c.textContent=T.copied;setTimeout(()=>c.textContent=T.copy,1500)});
img.onload=()=>{document.getElementById('grow').hidden=true;img.hidden=false;document.getElementById('lede').textContent=T.ready;
fetch('/'+repo+'.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const m=document.getElementById('meta');m.hidden=false;m.textContent=(j.source==='facts-only'?T.plain:T.labelsBy+j.source+' · '+j.filled+T.fields+j.dropped.length+T.dropped)+(j.note?' · '+j.note:'');document.getElementById('json').hidden=false}).catch(()=>{})};
img.onerror=()=>{document.getElementById('err').hidden=false;document.getElementById('grow').hidden=true;document.getElementById('lede').hidden=true};
img.src='/'+repo+'.svg?wait=1&v='+version;
</script>`,
  });
}

export { parseRepoInput };
