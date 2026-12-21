# North Star: Gardener

Serves the org North Star: [docs/NORTH_STAR.md](https://github.com/flisk-sh/.github/blob/main/docs/NORTH_STAR.md).

**There is no `north_star` yet, on purpose.** Gardener's promise is "paste a GitHub repo, get a dependency tower whose words are
true". The honest measure is the share of towers whose labels the repo's own facts back. Measuring it on the live site means growing
new towers, and a new tower costs a model call (capped at `DAILY_MODEL_CAP`, 6 a day) and about 12 GitHub calls (60 an hour without a
token). A bench would use the day's budget for real visitors, and a smaller sample would be a claim, not a measurement. There is also
no alternative that draws the same meme to use as a baseline. So, as the `north-star` guard allows, Gardener declares a
`north_star_candidate` with state `not-measured`, owner `odykyi`, review by 2027-02-27 and the conditions to promote it (`docs/gel.json`).

**Candidate metric:** share of grown towers where every number and drawing the model chose is backed by the repo's facts (the
drops that `/<owner>/<repo>.json` already reports). Promote when that share can be read from real towers without extra model calls and
a baseline (the same labels from an unchecked model answer) can be measured the same way.

**What is measured now (the brief, not the north star):** `docs/bench/brief-what.mjs` fetches `/sample.svg` five times and records the
median seconds to a finished tower (`docs/bench/brief-what.json`). It needs no model call and no GitHub call. It does not say how long a
new repo takes (15 to 25 seconds with the model, from the README) and does not say the tower is right.

**Limits:** the sample tower is cached and drawn by the same code, so this is the speed of the drawing path, not of growing.

**Brief numbers:** `docs/brief.json`. Visitors, visits, pages per visit and non-direct visitors come from the Flisk analytics
tool `site_stats` (30 days, read on 2026-11-29), recorded in `docs/brief-sources.md`. The test count is from the CI run linked there.
