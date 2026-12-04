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
