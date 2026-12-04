# Egypt social insurance (NOSI): insurable-wage bounds by year, sources and gaps

Compiled 4 Dec 2026 for patch v656. All figures EGP a month. Code: `EGY_NOSI` in src/data/economy.js. Test: tests/v656-egypt-nosi-caps-floors.test.js.
Applies to NEW LIVES ONLY (S.rules.egyNosi). A save that already exists keeps the flat 11% of gross it had.

## Rates
Employee share before Law 148/2019: 14% of the basic wage and 11% of the variable wage. From 1 Jan 2020 (Law 148/2019): 11% on one band, floor 1,000 and ceiling 7,000 in 2020 (already in the tree; v655).
The rate split is from the draft notes of this work, not a separate fetched source per year. Treat it as single-source.

## Rows used (the row in force on 1 July of the year, the same rule as the tax tables)
| Year | Basic min | Basic max | Variable max | Total min | Total max | Source |
| 2008 | none | 775 | 500 | none | none | popcouncil article 1837, footnote 4 |
| 2011 | none | 875 | 1,050 | none | none | same (total 1,925) |
| 2012 (from Jul) | none | 900 | 1,200 | none | none | Law 102/2012; popcouncil footnote 4 |
| 2014 (to Jun 2015) | 141 | 1,012 | none | none | none | elwatannews.com/news/details/770303 |
| 2015 (from 1 Jul) | 160 | 1,120 | none | none | none | elwatannews.com/news/details/770303 |
| 2018 (from 1 Jul) | 220 | 1,510 | 3,360 | 625 | none | arza2.com/posts/news/show/59 |
| 2019 (from 1 Jul) | none | 1,670 | 4,040 | 781.25 | 5,710 | ssa.gov/policy/docs/progdesc/ssptw/2018-2019/africa/egypt.html (total min, total max and basic max); variable 4,040 is Mercans 7 Jan 2019 (https://mercans.com/resources/statutory-alerts/egypt-payroll-outsourcing-alert/07-01-2019/) and agrees with 5,710 minus 1,670 |
"none" means the source gives no such bound and the code applies none. It does not mean the law had none.
2019 total floor was 625 to 30 June 2019 and 781.25 from 1 July. The game takes one row per year, so 2019 uses 781.25 (the 1 July rule). The first half-year is not modelled.

## Conflicts, named
- Basic minimum 2018 to 2019: arza2 says 220, Mercans says 6.25. The 6.25 is a unit error on the Mercans side (it is not a plausible monthly floor next to 220). 220 is used. SINGLE SOURCE for 220. Not averaged, not chosen for smoothness.
- Total ceiling 2006: erf.org.eg/app/uploads/2014/07/717.pdf says 1,200, popcouncil (1119/1837) says 1,275. The two disagree and 2006 has no other source. Neither is used.

## Gaps (no source of their own)
- 1994 to 2005, 2006, 2007: no source. Nothing earlier exists to carry, so these years stay on the flat 11% of gross they used before.
- 2009, 2010, 2013, 2016, 2017: no source of their own. They CARRY the last sourced row (2009 and 2010 carry 2008, 2013 carries 2012, 2016 and 2017 carry 2015). This is LEGAL CONTINUITY, not interpolation, not a growth rule and not an inflation rate: a contribution rate and its bounds continue until a later instrument changes them, so the last row we can source is the row that applies in a year we cannot. It was the project lead's instruction on 4 Dec 2026. No new number is made up. If a source for any of these years is found, it replaces the carried row.
- Also unsourced, left off: variable cap 2014, 2015 (and so 2016, 2017 by carry); total bounds before 2018; basic floor 2008, 2011, 2012, and 2019 after 1 July.
- 2020 onward: not touched here.

## Two sentences kept on purpose
- 1994 to 2007 stay on the flat 11% of gross because there is no sourced row earlier than 2008, so there is nothing to hold in those years. That is a gap, not a finding that no bounds existed.
- 2019 takes the 1 July 2019 row (total floor 781.25); the 625 floor of the first half of 2019 is not modelled.

## Assumption that is not law
The game's gross is not split into basic and variable. The insured wage fills the basic band first, up to the basic cap, and the rest is variable. This is the higher-burden reading and matches how Egyptian contracts are usually written. A contract with a small basic wage would pay 11% on more of it. Chosen by the project lead.

## What the payslip does (gross 400 and 1,500, single citizen; net / insurance)
Before (flat 11%) against after (new life).
| Year | 400 before | 400 after | 1,500 before | 1,500 after |
| 2015 | 356 / 44 | 344 / 56 | 1,301.50 / 165 | 1,271.32 / 198.60 |
| 2016 | 356 / 44 | 344 / 56 | 1,314 / 165 | 1,283.82 / 198.60 |
| 2017 | 356 / 44 | 344 / 56 | 1,331.97 / 165 | 1,299.05 / 198.60 |
| 2018 | 356 / 44 | 312.50 / 87.50 | 1,333.72 / 165 | 1,289.40 / 210 |
| 2019 | 356 / 44 | 290.62 / 109.38 | 1,333.72 / 165 | 1,289.40 / 210 |
| 2020 | 290 / 110 | 290 / 110 | 1,335 / 165 | 1,335 / 165 |
| 2021 | 268 / 132 | 268 / 132 | 1,335 / 165 | 1,335 / 165 |
Every step has a cause. At 400: 2018 steps down because the 625 total floor binds, 2019 because the floor rises to 781.25, 2020 by 0.62 only (floor 1,000 at 11% against 781.25 at 14% basic). The step into 2020 was 66.00 before this patch and is 0.62 after.
At 1,500: 2018 insurance rises because the basic cap goes from 1,120 to 1,510 at 14%. 2020 net rises by 45.60 because the basic rate falls from 14% to 11% (Law 148/2019). That step is real law, not a modelling artefact.
1998 to 2007 at 1,500: no change and no step, because those years have no source and stay on 11%.
