# Software / Tech pay ladder against the egytech.fyi survey

Status: known limit, no pay changed. The era agent owns job pay. This note only records a sourced comparison.

## Source

- egytech.fyi, Egyptian Tech Market Survey, run April 2024.
- API: https://api.egytech.fyi/stats (docs https://api.egytech.fyi/doc, code https://github.com/egytech-fyi/egytech-fyi-api).
- Query: title in backend, frontend, fullstack, mobile, plus level. Relocated people and people working remotely for firms abroad are left out (the API default).
- The API field is `netCompensation` in EGP. "Net, a month" is my inference from the size of the figures (median 17,600 for 0 to 2 years of experience). The part of the API text I read does not say "monthly" in words.

## Survey figures (net EGP, 2024)

| Level | n | p20 | median | p75 | p90 |
| --- | --- | --- | --- | --- | --- |
| junior | 499 | 10,000 | 15,763 | 22,000 | 31,000 |
| mid_level | 381 | 18,000 | 29,500 | 42,195 | 56,018 |
| senior | 291 | 32,000 | 50,000 | 70,000 | 101,850 |
| team_lead | 41 | 30,000 | 55,250 | 71,500 | 145,500 |
| all software roles | 1,232 | 14,000 | 25,500 | 45,000 | 70,000 |
| executive title | 13 | 25,000 | 40,000 | 124,000 | 147,000 |

Staff, principal, director, c_level and vp have 4, 4, 1, 1 and 0 respondents. They are too few to use.

## The game ladder (src/data/megaCareerEduMedical.js, Software / Tech)

Annual gross EGP divided by 12, then the game's own net for Egypt 2024 (`computeMonthlyNetPay` in src/data/economy.js):

| Game rung | Annual gross | Monthly gross | Game net a month | Survey level compared | Survey median | Game net below median by |
| --- | --- | --- | --- | --- | --- | --- |
| Junior Developer | 180,000 | 15,000 | 12,079 | junior | 15,763 | 23% |
| Software Engineer | 300,000 | 25,000 | 19,947 | mid_level | 29,500 | 32% |
| Senior | 540,000 | 45,000 | 35,231 | senior | 50,000 | 30% |
| Lead | 840,000 | 70,000 | 53,127 | team_lead | 55,250 | 4% |
| VP / CTO | 1,320,000 | 110,000 | 81,703 | executive | 40,000 (p75 124,000, p90 147,000) | above median, below p75 |

The rung-to-level mapping (Software Engineer to mid_level, Lead to team_lead, VP / CTO to executive) is mine, not the survey's.

## Reading

- Each software rung from Junior to Lead sits below the survey median net by 23%, 32%, 30% and 4% (a 4% to 32% range). Re-derived: 12,079 / 15,763, 19,947 / 29,500, 35,231 / 50,000, 53,127 / 55,250.
- The top rung sits between the executive median and p75, not above the 90th percentile. A "tops above the local 90th percentile" note does not apply to this data.

## Limits

- One survey, one year (2024), self-selected respondents, mostly Cairo and larger employers.
- The game's base salaries may use a different reference year than 2024. That was not checked, so the comparison is rough.
- Net is compared with net using the game's own tax engine for Egypt 2024. Any fault in that engine moves the gap.
- Executive n is 13. Do not build a rung on it.

## Why some different jobs pay exactly the same (checked 2026-12-04)

Tracks in the anchored set of `src/systems/payShape.js` skip the sector and role factors on purpose, so two anchored tracks with the same `payMult` and the same rung pay the same gross to the pound. On the Egypt 2017 board at rung 1 four tracks share a payMult of 2.67 and all read 6,257: `web_development` (Web Developer), `cybersecurity_analyst` (Security Operations Analyst), `cybersecurity` (SOC Analyst) and `data_science` (Junior Data Scientist). The same ties exist in every country and year checked (Egypt 1998 and 2025; USA, Germany, UK and Brazil 2017: 6 or 7 tie groups each), so this is one rule, not a fault in one board. No source separates these roles by a stated amount, so none is invented. If a source appears, change the track's `payMult`, not one card.

## Repair technician against data analyst (checked 2026-12-04)

The game pays Computer Repair Technician (`legacy_pc_support`, payMult 2) above Junior Data Analyst. The egytech survey (April 2024, junior level, https://api.egytech.fyi/stats) has technical_support median 16,000 (n=39) and data_analytics median 12,500 (n=49), about 1.28 to 1. The direction agrees. The size of the gap is not sourced either way: the survey is one month of 2024 and has no repair-technician category.
