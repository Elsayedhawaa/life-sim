# Egypt corporate profits tax in the game (v658)

SUPERSEDED FOR THE PLAYER'S OWN BUSINESSES (v674i). This schedule is the tax of a REGISTERED COMPANY, and the player owns none: the
game has no registration step and no separate legal entity behind his shops, so since v674i his profit takes the personal bands with
the 20,000 a year personal exemption and no insurance, and the player line reads "Profit tax (Egypt personal bands on the year's
profit). Band tops are adjusted for the era." The table below is kept because `egyptCorporateProfitTaxAnnual` still holds the
company schedule for the day the game models a registered company, and the history of these rates is still the record of what a
company paid. See docs/egypt-tax-schedule-sources.md for the sole trade rule.

WHAT THIS DOC SAID BEFORE v674i: the player's shop is a company in the game's model (legal entity, payroll, board). Its profit is taxed on its own. It is never run through the owner's wage payroll, and the owner's wage tax is untouched. Code: `egyptCorporateProfitTaxAnnual` in `src/data/economy.js`, called by `computeBusinessTax` for Egyptian businesses. Annual tax = rule applied to 12 x the month's profit, divided by 12. A year takes the rate in force on 1 July (a modelling choice, as for the wage tax). Base is rounded down to 10 (Law 91/2005 art. 49).

| Year | Rule | Sources |
|---|---|---|
| up to 2004 | 40% general, plus 2% on the part above EGP 18,000 a year | World Bank 1993 report para 64 (https://documents1.worldbank.org/curated/en/275371468746338239/pdf/multi-page.pdf); Kitamura A115 section 3.2 (https://www.ier.hit-u.ac.jp/~kitamura/PDF/A115.pdf) |
| 2005-2012 | 20% flat | Law 91/2005 art. 49 (https://eg.andersen.com/wp-content/uploads/2025/06/Law-No.-91-of-2005-1.pdf); World Bank Doing Business 2007 (https://www.doingbusiness.org/content/dam/doingBusiness/media/Reforms/Case-Studies/2007/DB07-CS-PT-Egypt.pdf) |
| 2013 | 20% to EGP 10m a year, 25% above | ECES 2012 footnote (https://eces.org.eg/wp-content/uploads/2023/09/2018_12_13-15_45_41232.pdf); Mada Masr 11 Mar 2015 (https://www.madamasr.com/en/2015/03/11/news/%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF/government-caps-income-taxes-at-22-5-percent/) |
| 2014 | 25% to EGP 1m, 30% above | KPMG MENASA 2014-15 (https://assets.kpmg.com/content/dam/kpmg/pdf/2014/12/menasa-tax-guide-v2.pdf); Oxford Business Group 2014 |
| 2015 | 25% (22.5% only from 21 Aug 2015, after 1 July) | Decree-Law 96/2015 (https://regfollower.com/egypt-reduced-income-tax-rates-published-in-the-official-gazette/) |
| 2016 on | 22.5% | Law 96/2015; PwC Egypt tax summaries, reviewed 17 Aug 2026 (https://taxsummaries.pwc.com/egypt/corporate/taxes-on-corporate-income) |

## Conflicts and the reading taken (ruled)
- 2013: Law 11/2013 moved a threshold, it did not flatten the rate. Taken: 20% up to EGP 10m a year, 25% above (ECES 2012; Mada Masr 2015). Discarded: the Oxford Business Group 2013 reading of a flat 25% corporate rate.
- 2014: Taken: 25% to EGP 1m, 30% above (KPMG MENASA 2014-15; Oxford Business Group 2014). The 30% is the 25% plus the 2014 temporary surtax, one 30% line above 1m. Mada Masr's 10m belongs to the 2013 threshold, not 2014. The surtax ran for 2014 only (Decree-Law 96/2015).
- 2015: a year takes the rate in force on 1 July, so 2015 is 25%. Decree-Law 96/2015 cut it to 22.5% from 21 Aug 2015. This is an annual-figure simplification; it is not in the code beyond the 2015 line.

## Printed line
The business view's tax line names the rate for the year (`egyptCorporateProfitTaxLabel`), e.g. 1998: "Company profit tax (Egypt), 40 percent plus 2 percent development duty on profit above 18,000 a year", so a player does not read a higher old-year tax as a fault.

## Named simplifications and gaps (named only, none built)
- Industrial and export profits paid 32% instead of 40% before 2005 (same sources). The shop carries no sector into the tax function, so every pre-2005 shop pays 40%. Wrong for industrial shops in that period.
- Not modelled: oil exploration 40.55%, Suez Canal Authority, Petroleum Authority and Central Bank 40%, the small-enterprise turnover regime of Law 152/2020, tax holidays and zone rates, loss carry-forward, the 10% listed-share capital gains rate.
- Other countries' businesses still use the generic bracket path, which scales the 2026 personal bands by a wage factor. That is a game device, not law.
