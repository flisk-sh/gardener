# Where the brief numbers come from

Read on 2026-11-29 with the flisk-analytics `site_stats` tool, site `gardener.flisk.si`, range `30d`:

| Field | Value |
| --- | --- |
| visitors | 14 |
| visits | 17 |
| pageviews | 32 |
| viewsPerVisit | 1.88 |
| bounceRate | 65 |
| channels (visitors) | Direct 14, Referral 3 |

How the six numbers in `brief.json` are derived:

- who: `visitors` = 14.
- why: `viewsPerVisit` = 1.88.
- where: visitors who did not arrive Direct = 3.
- when: `visits` / `visitors` = 17 / 14 = 1.21.
- what: `docs/bench/brief-what.json` (`node docs/bench/brief-what.mjs --write`): median seconds to a finished sample tower.
- how: `bun test` at commit 1cf7bb2 ran 85 tests, 0 failed; CI run (job "Check", step "bun test"): https://github.com/flisk-sh/gardener/actions/runs/46306733719
