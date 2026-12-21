#!/usr/bin/env node
// Brief "what": seconds for the live site to hand back a finished tower (GET /sample.svg, five tries, median).
//   node docs/bench/brief-what.mjs            prints the result as JSON
//   node docs/bench/brief-what.mjs --write    also writes docs/bench/brief-what.json
// /sample.svg is drawn by the same code as every tower but needs no GitHub call and no model call, so it costs no daily cap.
// It does NOT measure how long a new repo takes (15 to 25 s with the model): that spends the 6 model calls a day.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.GARDENER || 'https://gardener.flisk.si';
const times = [];
let bytes = 0;
for (let i = 0; i < 5; i++) {
  const t0 = performance.now();
  const r = await fetch(`${BASE}/sample.svg`);
  const body = await r.text();
  times.push((performance.now() - t0) / 1000);
  if (!r.ok || !body.startsWith('<svg') || body.length < 5000) throw new Error(`/sample.svg answered ${r.status} with ${body.length} bytes: not a tower`);
  bytes = body.length;
}
times.sort((a, b) => a - b);
const value = Math.round(times[2] * 1000) / 1000;
const result = { value, unit: 's to a finished sample tower (median of 5)', tries: times.map((t) => Math.round(t * 1000) / 1000), bytes, measuredAt: new Date().toISOString(), run: 'local' };
console.log(JSON.stringify(result, null, 2));
if (process.argv.includes('--write')) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'brief-what.json'), JSON.stringify(result, null, 2) + '\n');
