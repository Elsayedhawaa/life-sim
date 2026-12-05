# Egypt individual income tax schedules, by year - sources and gaps

Compiled 4 Dec 2026 for the World Life engine change. Every figure below is from the source named at the row.
Annual thresholds, EGP, on "net profit" (صافي الربح). Brackets read "0% up to X; R% up to Y; ...".

## Periods that still need a second source (one glance; kept current by each patch)
- 2017 to 2019 (Laws 82/2017, 97/2018): two sources for the discount mechanism (the law text and aliateck's effective rates); the executive regulation is unread.
- 7 Dec 2012 to 19 May 2013 (Law 101/2012): second source exists (aliateck row), but no game year takes it (see the 1 July rule below). Held in the doc only.
- Law 51/2011 (aliateck row, 30 Jun 2011): reads a 25% top rate above LE 10,000,000 a year. Not on the fahmqanon page. Single source, not modelled (it is above any game wage).
- 19 May 2013 to 21 Aug 2015 (Laws 11/2013 and 53/2014): bands 0 to 5,000 free, 10% to 30,000, 15% to 45,000, 20% to 250,000, 25% above. SINGLE DERIVED SOURCE (fahmqanon) for the 20% to 250,000 and 25% above rows. aliateck confirms the first four rows but its 2013 row is garbled at the top and its 2014 row (Law 44/2014) reads 25% to 1,000,000 and 30% above, which conflicts: the 30% looks like the temporary levy on income above LE 1,000,000 and is not modelled. NEEDS A SECOND SOURCE for the top two rows.
- 21 Aug 2015 to 22 Jun 2017 (Law 96/2015): 0 to 6,500 free, 10% to 30,000, 15% to 45,000, 20% to 200,000, 22.5% above. aliateck confirms 6,500 and 20% to 200,000; the 22.5% above 200,000 is SINGLE DERIVED SOURCE (fahmqanon).
- 22 Jun 2017 to 24 Jun 2018 (Law 82/2017): 0 to 7,200 free, 10% to 30,000, 15% to 45,000, 20% to 200,000, 22.5% above, with discounts of 80% / 40% / 5% on bands 2, 3 and 4 (fahmqanon art. 8, official ETA text behind it). Second source for the whole mechanism: aliateck's effective rates, 2% / 9% / 19%. TWO sources. The executive regulation, which the law says sets how the tax is calculated, was NOT READ.
- 24 Jun 2018 to 1 Jul 2020 (Law 97/2018): 0 to 8,000 free, same rates, discounts 85% / 45% / 7.5% (fahmqanon, web.archive.org text; Andersen, https://eg.andersen.com/tax-alert-117/, prints the same bands and discounts for the period to 30 Jun 2020). Second source for the mechanism: aliateck, 1.5% / 8.25% / 18.5%. TWO sources.
- 2020 (v655): Law 26/2020 for the WHOLE YEAR, a whole-year approximation (section below). Insurance 11% with a 1,000 floor and 7,000 ceiling a month: two sources (Mercans statutory alert of 11 Jan 2020, https://mercans.com/resources/statutory-alerts/egypt-social-security-calculations-change/11-01-2020/; OECD IOPS Egypt profile, https://www.oecd.org/content/dam/iops/en/country-profiles/Egypt-country-profile-IOPS.pdf, 12,000 and 84,000 a year).
- Personal exemption LE 7,000 from 19 May 2013 to 2020 (art. 13 item 1, fahmqanon versions); Andersen and the 2018 Al Mal press piece both say 7,000 before the July 2020 rise to 9,000.

## Egypt 2005 to 2012: how a year takes a table (v652)
Source for every Law 91/2005 art. 8 and art. 13 row: https://fahmqanon.com/laws/91-2005/8 and /13, a DERIVED text site (it says "not reviewed by a lawyer"; it keeps dated versions and links the official gazette or ETA). Second sources are named per row.
- 10 Jun 2005 to 7 Dec 2012 (Law 91/2005 as issued): personal exemption LE 4,000 a year (art. 13 item 1); bands on annual net income: 0 to 5,000 free; 10% to 20,000; 15% to 40,000; 20% above. Rounded down to LE 10. Second sources: aliateck 2005 row (Source A above); the English consolidated text at https://right-acc.com/references/Income_Tax_Law_No._91_of_2005.pdf reads 10 / 15 / 20 at 5,000 / 20,000 / 40,000; ETA memo dawry-1-2005 (primary) reads the LE 4,000 exemption and "exemption up to LE 9,000 a year".
- 7 Dec 2012 to 19 May 2013 (Law 101/2012): 0 to 5,000 free; 10% to 30,000; 15% to 45,000; 20% to 1,000,000; 25% above. Second source: aliateck 2012-12-06 row. NOT USED by any year: a year takes the table in force on 1 July, and this one held no 1 July.
- THE 1 JULY RULE is a modelling choice, not law. The game works in whole years; a law that took force before 1 July applies to the year it arrived in (Law 91/2005 took force 10 June 2005, so 2005 is on it); one that took force after waits for the next year.
- Law 187/1993 stays on 1994 to 2004 (v650). 2005 itself ran its first five months on 187/1993; the year-level choice puts all of 2005 on Law 91/2005.
- Social insurance is the game's flat 11% of gross (see the gap below). The family relief of 187/1993 does not exist in Law 91/2005 (the personal exemption replaces it), so household is not read for these years.
- NOT MODELLED, 2005 to 2020: the cap on life and private insurance premiums (art. 13 items 3 and 4): 15% of net income or LE 3,000, whichever is greater, to 2013; 15% or LE 10,000, whichever is lower, from 2014 (fahmqanon art. 13 versions). Same line as the 1994 to 2004 gap.
- Business profit tax stays outside every wage schedule here (v651): computeBusinessTax owns it and passes { profitTax: true }.

## GAP: social insurance is a flat 11% before 2020 (named in v652)
Code: the game charges 11% of gross in every Egyptian year, uncapped. The real employee share before Law 148/2019 (in force 1 Jan 2020) was 14% of the BASIC wage and 11% of the VARIABLE wage, inside an insurable-wage cap (https://www.idos-research.de/uploads/media/2024.pdf; Law 148/2019: https://sharkawylaw.com/egypts-new-social-insurance-law/, OECD https://www.oecd.org/en/publications/oecd-economic-surveys-egypt-2024_af900de2-en/full-report/component-9.html). Direction and size: take-home in 1994 to 2019 is OVERSTATED, by up to 3 points of gross for a wage that is all basic, by less for a mixed wage, and by more for high earners because the cap is missing. The game's gross is not split into basic and variable. Law 148/2019 is the point from which a flat 11% is right. Queued as its own patch: NOSI insurable-wage caps by year, the basic and variable split, one before/after table. The 1994 to 2004 schedule (v650) carries the same gap.

## GAP: Constitutional Court ruling, post-2020 only
Supreme Constitutional Court case 190 of judicial year 27, session of 28 Aug 2021, on arts. 7, 8, 13, 25, 35, 36 of Law 91/2005 (listed on https://fahmqanon.com/laws/91-2005/8). The ruling was not read. It falls after 2020 and no patched year depends on it; what it changed for the post-2020 schedule is an open gap.

### Why the same pay pays the same tax in several years (read this before calling it a missing index)
Within 2005 to 2012 the 2005 table and the LE 4,000 exemption are in force the whole time: Law 101/2012 (7 Dec 2012) held no 1 July, and the engine takes the table in force on 1 July, so no year uses it. A wage earner on LE 3,000 a month pays the same LE 225.50 of tax in 2005, 2008 and 2012. That flatness is the law, not a missing index and not something that failed to apply. 2013, 2014 and 2015 are flat for the same reason: they share the Law 11/2013 table (the Law 96/2015 table arrived on 21 Aug 2015, after 1 July, so it starts in 2016). 2018 and 2019 share Law 97/2018. The money is the game's nominal pound of the year; the thresholds are applied as written.

## Source A: aliateck.com bracket table, 1994-2024
https://aliateck.com/taxeg/pdf/tax-brackets-from-1994-to-2024.pdf
Secondary source (an Egyptian tax-software trainer's table). It carries the law number and issue date above each block.

| Applies from | Law | Schedule (annual thresholds) |
| --- | --- | --- |
| 1994-01-01 | 187/1993 | 20% to 2,500; 27% to 7,000; 35% to 16,000; 40% to 27,000; 45% to 68,000; 48% above. Stated "after deducting family burdens". |
| 1998-01-01 | 162/1997 | 20% to 2,500; 27% to 7,000; 35% to 16,000; 40% above. |
| 2005-06-09 | 91/2005 | 0% to 5,000; 10% to 20,000; 15% to 40,000; 20% above. |
| 2011-06-30 | 51/2011 | 0% to 5,000; 10% to 20,000; 15% to 40,000; 20% to 10,000,000; 25% above. |
| 2012-12-06 | 101/2012 | 0% to 5,000; 10% to 30,000; 15% to 45,000; 20% to 1,000,000; 25% above. |
| 2013 | 11/2013 | 0% to 5,000; 10% to 30,000; 15% to 45,000; 20% to 250,000; then 22.5% (the PDF layout garbles this block; the 22.5% row sits under a different column) - NEEDS A SECOND SOURCE. |
| 2014 | 44/2014 | 0% to 5,000; 10% to 30,000; 15% to 45,000; 20% to 250,000; 25% to 1,000,000; 30% above. |
| 2015 | 96/2015 | 0% to 6,500; 10% to 30,000; 15% to 45,000; 20% to 200,000. |
| 2017 | 82/2017 | 0% to 7,200; 2% to 30,000; 9% to 45,000; 19% to 200,000; 22.5% above 200,000. |
| 2018-06-22 | 97/2018 | 0% to 8,000; 1.5% to 30,000; 8.25% to 45,000; 18.5% to 200,000; 22.5% above 200,000. |
| 2020-05-07 | 26/2020 | 0% to 15,000; 2.5% to 30,000; 10% to 45,000; 15% to 60,000; 20% to 200,000; 22.5% to 400,000; 25% to 600,000; 25% to 700,000; 25% to 800,000; 25% to 900,000; 25% to 1,000,000; 25% above. |
| 2023-06-30 | 175/2023 | 0% to 21,000; 2.5% to 30,000; 10% to 45,000; 15% to 60,000; 20% to 200,000; 22.5% to 400,000; 25% to 600,000; 25% to 700,000; 25% to 800,000; 25% to 900,000; 25% to 1,200,000; 27.5% above. |
| 2023-10-30 | 7/2024 | 0% to 40,000; 10% to 55,000; 15% to 70,000; 20% to 200,000; 22.5% to 400,000; 25% to 600,000; 25% to 700,000; 25% to 800,000; 25% to 900,000; 25% to 1,200,000; 27.5% above. |

Notes on the table itself:
- The 2020, 2023 and 2024 blocks agree with the game's own EGY_ERA_LAW26 / EGY_ERA_2023 / EGY_ERA_2024 constants, which is a good check on the reading.
- The 2019 and 2021 and 2022 years have no block of their own: 2019 runs on 97/2018, 2021 and 2022 run on 26/2020 (7/2024 was issued 2023-10-30). That is an inference from the issue dates, not a separate source.
- The table is a secondary source. Where the statute text is reachable it should replace it.

## Gap: before 1994
The game can land Egyptian lives before 1994. Law 157/1981 governed from 1981 to 1993, with its own salary-tax schedule, and it was amended in 1993 by Law 187/1993 (the block above, applying from 1994-01-01). The pre-1994 salary schedule is NOT in this file yet.
Best lead: World Bank, "Report on the Egyptian Tax System", October 1993
https://documents1.worldbank.org/curated/en/275371468746338239/pdf/multi-page.pdf
and the statute itself: https://almohasben.com/157-1981/ (the salary-tax chapter, not yet read).

## Open question: does social insurance come off before the bands?
- Current law (91/2005 as amended): yes. PwC, Egypt individual deductions: social insurance contributions under the Social Insurance Law are deductible.
  https://taxsummaries.pwc.com/egypt/individual/deductions
- 1997 (Law 157/1981 as amended): NOT YET ESTABLISHED. The pre-2005 blocks above are stated to be "after deducting family burdens", which speaks to the exemption, not to social insurance.

## Salaries were on a SEPARATE schedule before 2005 - found after the first pass
The 1994-2024 table above is the schedule for net profit / general income. Salaries and wages had their own schedule under
Law 157/1981 and under Law 187/1993, and the game's payslip needs THAT one, not the profit ladder.

Source B: "Appendix I Tax Summary" (US/World Bank style country tax summary, Law 187/1993 era)
https://docslib.org/doc/185271/appendix-i-tax-summary
- "Taxes on individuals ... Income Tax Law No. 187/1993 ... five categories of income".
- Wages and salaries: "The base is labor compensation in form of salaries, wages, allowances, gratuities, and benefits in
  kind. This tax is withheld at source ... Salaries and wages are taxed according to a separate [schedule]".
- Rates on taxable incomes: up to LE 50,000 20 percent; over LE 50,000 32 percent.
- "incomes in excess of LE 18,000 are subject to an additional 2 percent development duty".
- Deductions named for wage income: "premiums, contributions to the Egyptian state social insurance and certain private
  insurance funds schemes, an occupational allowance, representation allowance" - i.e. the state social insurance
  contribution comes off the wage tax base in the 187/1993 era. THIS IS THE ANSWER TO THE 1997 QUESTION, pending a second
  source; it is a secondary summary, not the statute.

Source C: Egyptian Tax Authority, Law 91/2005 explanatory memorandum (primary, ETA's own site)
https://eta.gov.eg/sites/default/files/2024-10/dawry-1-2005.pdf
- States that 91/2005 repealed Law 157/1981 and its amendments.
- Salary schedule from 2005: 10% over 5,000 up to 20,000; 15% over 20,000 up to 40,000; 20% above 40,000.

Source D: Law 187/1993 text (primary statute, Arabic)
https://www.mksegypt.org/ar/laws/23770
- The amending law itself; consolidates the five scheduler taxes into one unified tax on natural persons.

## What this means for the engine
- Egyptian years from 2005 need the salary schedule (0-5,000 exempt; 10/15/20%), and the later amendments (51/2011,
  101/2012, 11/2013, 44/2014, 96/2015, 82/2017, 97/2018, 26/2020, 175/2023, 7/2024) change the exemption and thresholds.
- Egyptian years 1994-2004 need the 187/1993 salary schedule: 20% to LE 50,000, 32% above, plus the 2% development duty
  above LE 18,000 - a surcharge the game does not model at all.
- Egyptian years before 1994 need the original 157/1981 salary schedule: STILL A GAP.
- The 2% development duty (1990s) and its successors are a named gap unless sourced year by year.

---
## Addendum, 4 Dec 2026 (second pass): the 1994-2004 wage schedule, checked against more sources

### What the primary statute (Law 187/1993) says, read at https://www.mksegypt.org/ar/laws/23770
The page text stops at article 72 (the fetch is cut), so articles 88 (family burdens) and 90 (rates) were NOT readable there.
- Art. 54(a): social insurance contributions and saving instalments withheld under the social insurance laws are EXEMPT from the wage tax. This settles the 1997 question: insurance comes off BEFORE the bands. (Art. 54(b),(c): private-fund contributions and life/health premiums, capped at the lower of 15% of net income or LE 1,000.)
- Art. 55: 10% of gross taxable income as the cost of earning it, PLUS LE 2,000, taken after the art. 54 items and before the family-burden relief (art. 88).
- Art. 51: work-nature allowance taxed only above LE 480 a year; representation allowance only above LE 2,500; production incentives up to 100% of pay and LE 3,000 a year.

### Rates and the development duty (secondary sources, agree except where marked)
- 20% up to LE 50,000 a year, 32% above: Kitamura and Abdellatif, "The Egyptian Tax System and Investment Tax Incentives" https://www.ier.hit-u.ac.jp/~kitamura/PDF/A115.pdf (undated, after 2003); docslib "Appendix I Tax Summary" https://docslib.org/doc/185271/appendix-i-tax-summary; FEMISE paper https://www.femise.org/wp-content/force-download.php?file=uploads%2F2014%2F06%2Feldin_h_0101_egypt.pdf (32%, 2% duty above LE 18,000).
- DISCREPANCY: the IMF Appendix I (tax summary as of 1 July 1997) https://www.elibrary.imf.org/display/book/9781557757203/back-1.xml reads "Over LE 50,000 30 percent" and a duty above "LE 16,000" on salaries (its profit line says LE 18,000). That page is OCR text ("1 5 percent", "SO or more workers"), so 30 and 16,000 may be misreads. Three sources say 32% and 18,000. Treat 32% and 18,000 as the reading, the IMF figures as an open discrepancy.
- Statute check still owed: article 90 of 157/1981 as replaced by 187/1993 (the rate) and the development-duty text.

### Family-burden relief, by date (a named gap in the middle)
- 1 July 1997 (IMF Appendix I): LE 1,440 single; LE 1,680 married without children, or unmarried with children; LE 1,920 married with one or more children.
- Kitamura A115, undated (after 2003): LE 2,000 unmarried; LE 2,500 married no dependents; LE 3,000 married with dependents.
- 2005 onward: Law 91/2005 art. 13 gives LE 4,000 a year personal exemption (investinegypt.gov.eg fact sheet PDF) and the schedule 0-5,000 exempt; 10% to 20,000; 15% to 40,000; 20% above (ETA memorandum https://eta.gov.eg/sites/default/files/2024-10/dawry-1-2005.pdf).
- The year the relief moved from the 1997 figures to 2,000/2,500/3,000 is NOT found. That is a named gap.

### Worked oracle for a test (Kitamura A115, section 3.1.2; arithmetic re-checked)
Single employee, monthly pay 1,000 base + 300 bonus + 100 work-nature allowance, insurance 200. Annual 16,800; less insurance 2,400, exempt bonus 3,000, exempt allowance 480 = 10,920; less 10% (1,092) and 2,000 = 7,828; less family allowance 2,000 = 5,828; tax 20% = 1,165.60 a year, 97.13 a month. Uses the post-2003 family relief, so it is an oracle for the later part of the 1994-2004 era only, not for 1997.

### Still open
- 157/1981 schedule for years before 1994 (World Bank 1993 report not read, statute chapter not read).
- Personal exemption and band changes 2005-2020 year by year (aliateck table has the bands; the exemption per year is not yet sourced).
- Whether the development duty applies on the salary base above 18,000 before or after deductions.

---
## As implemented (v650): Egypt 1994 to 2004 wage tax
Code: economy.js, `computeEgyptWageTax1994`, `egyptWageTaxAnnual1994`, `egyptFamilyRelief1994`, `egyptHouseholdFor`. Test: tests/v650-egypt-wage-tax-1994.test.js.
- Order: gross, less social insurance (the game's 11%), less 10% of what is left plus 2,000 a year, less the family relief, then 20% to 50,000 a year and 32% above. Development duty is 2% of the base above 18,000 a year, on its own payslip line and included in the income tax paid.
- Household comes from the save: a living spouse means married; living children under 18 are dependants. No spouse means single. Divorced and widowed count as unmarried.
- MODELLING CHOICES, NOT LAW: (1) the family relief uses the 1 July 1997 set (1,440 / 1,680 / 1,920) through 2002 and the Kitamura set (2,000 / 2,500 / 3,000) from 2003; the year the set changed is not sourced. (2) An unmarried person with children gets the middle tier; the Kitamura set is silent on that case. (3) The duty is charged on the same base as the bands; whether it is charged before or after the deductions is open.
- OPEN DISCREPANCY, not used: the IMF summary as of 1 July 1997 reads 30% above LE 50,000 and a duty threshold of LE 16,000 on salaries (its profit line reads 18,000). It is OCR text with visible misreads; three other sources say 32% and 18,000.
- NOT MODELLED: the work-nature (480), representation (2,500) and incentive (3,000) allowances (the game's gross is not split), and the 15%-or-LE-1,000 cap on private and life insurance.
- Years before 1994 and 2005 to 2020 stay on the old generic path; they are named gaps (Law 157/1981 schedule; Law 91/2005 personal exemption by year).

### A sole trade's profit takes these bands (v674i)
The player's shop is a sole trade: one person trading in his own name. There is no registration step and no separate legal entity
behind his shops anywhere in the game, so the flat 22.5% corporate rate (docs/egypt-corporate-tax-sources.md) does not apply to
anything he owns. Since v674i `computeBusinessTax` sends the profit down the personal path: the bands in force for the year, with the
personal exemption applied BEFORE the brackets and no social insurance, because insurance is charged on wages and a sole trader's
profit is not a wage.

Sources, read 5 December 2026: the bands are PwC's Egypt individual summary (last reviewed 17 August 2026,
https://taxsummaries.pwc.com/egypt/individual/taxes-on-personal-income): 0% to 40,000, then 10, 15, 20, 22.5, 25 and 27.5% at 55,000,
70,000, 200,000, 400,000 and 1,200,000. The exemption is Law 7 of 2024 (Deloitte Middle East, 4 April 2024,
https://www.deloitte.com/middle-east/en/services/tax/perspectives/amendment-to-tax-brackets-and-annual-personal-exemption.html): the
zero-rated bracket raised to 40,000 and the personal exemption raised from 15,000 to 20,000, and the brackets apply to individuals
engaged in commercial and industrial activity, which is a sole trader. The 20,000 and the 40,000 zero band are separate, so a sole
trader's first EGP 60,000 of annual profit pays nothing.

THE SCALING IS A GAME DEVICE, NOT LAW. The 2026 figures above are the real ones. For every earlier year the band tops AND the 20,000
exemption are the 2026 figures multiplied by wageFactor. That is this game's way of carrying the bands back through the eras; it is
not what any earlier statute said, and no figure derived from it should be read as law. The player-facing line therefore says only
"Band tops are adjusted for the era", and the word game never appears in player text (w388, w383).

Worked, 2026, profit 6,000 a month: 72,000 less the 20,000 exemption leaves 52,000; 40,000 at 0% and 12,000 at 10% is 1,200 a year,
100 a month, no insurance. The corporate rate would have charged 1,350, and the bands without the exemption 346.

### Business profit tax is outside this schedule (v651)
The 1994 to 2004 schedule is a wage schedule: family relief, the 10% plus LE 2,000 cost relief, duty on pay. Business profit tax is deliberately not on it. `computeBusinessTax` (src/systems/businessEngine.js) owns profit tax and calls `computeMonthlyNetPay(..., null, { profitTax: true })`, which keeps the path it had before v650. No household is passed. Profit tax in 1994 to 2004 is unchanged by v650 (tests/v651-business-tax-outside-wage-schedule.test.js).

## As implemented (v652): Egypt 2005 to 2012 wage tax
Code: economy.js `egyptLaw91TableFor`, `egyptLaw91TaxOnNet`, `computeEgyptWageTax91`. Test: tests/v652-egypt-wage-tax-2005-2012.test.js.
- Order: gross, less 11% social insurance, less the LE 4,000 personal exemption, rounded down to LE 10, then 0 to 5,000 free / 10% to 20,000 / 15% to 40,000 / 20% above (annual). The payslip card names each band the engine charged.
- Years 2005 to 2012 only. 2013 onward keeps the old path until the next patch.

## As implemented (v653): Egypt 2013 to 2016
- By the 1 July rule: 2013, 2014 and 2015 take the Law 11/2013 table (the 21 Aug 2015 law waits for 2016), 2016 takes the Law 96/2015 table. Exemption LE 7,000 for all four. Test: tests/v653-egypt-wage-tax-2013-2016.test.js.
- 2017 onward keeps the old path until the discount patch.

## As implemented (v654): Egypt 2017 to 2019, with the band discounts
Code: economy.js tables t2017 and t2018 (`discounts` per band). Test: tests/v654-egypt-wage-tax-2017-2019.test.js. By the 1 July rule: 2017 takes Law 82/2017, 2018 and 2019 take Law 97/2018. The card prints the effective rates (2%, 9%, 19%; 1.5%, 8.25%, 18.5%).
- THE MECHANISM IS A MODELLING CHOICE, not settled law. The article says the bracket 2, 3 and 4 taxpayers get a discount "from the tax due on them", given once, by the highest bracket reached, and none in the fifth bracket. Two readings:
  - BAND BY BAND (taken): each band's tax is cut by its own discount. Second source: aliateck's effective-rate table prints exactly 10/15/20% times (1 minus 0.80, 0.40, 0.05) = 2%, 9%, 19% for 2017, and times (1 minus 0.85, 0.45, 0.075) = 1.5%, 8.25%, 18.5% for 2018. No jump at a band edge.
  - WHOLE TAX, ONE DISCOUNT BY THE TOP BRACKET REACHED (not taken): this is what the words "once, by the highest bracket" say literally. On the 2018 table it jumps from 330 (net income 30,000) to 1,210.83 (30,010), and from 2,447.50 (45,000) to 4,118.10 (45,010). The two readings differ at net income 45,000 by 1,567.50 against 2,447.50, and at 60,000 by 4,342.50 against 6,891.25.
  - Reconciliation against the Law 26/2020 table on the same annual net income (2020 table: 375 / 1,875 / 4,125 / 32,125): band by band gives 330 / 1,567.50 / 4,342.50 / 30,242.50 at 30,000 / 45,000 / 60,000 / 200,000 (-12%, -16%, +5%, -6%); whole tax gives 330 / 2,447.50 / 6,891.25 / 32,791.25 (-12%, +31%, +67%, +2%). 2020 was a tax cut, so this is a weak check; the choice rests on the aliateck rates and on the absence of a jump.
  - The executive regulation was not read. If a source for it settles the other way, revisit: the change is one `discounts` array per table and the tests that pin the four points.
- 2018 take-home against the old path is in the report that came with this patch.

## As implemented (v655): Egypt 2020, whole year on Law 26/2020
Code: economy.js `computeEgyptPayroll` now serves 2020 (the Law 26/2020 era table that 2021 and 2022 already use), with its own 2020 insurance entry `EGY_CAPS[2020] = [1000, 7000]`. 2021 to 2026 are not changed (the net pay at five grosses across 2021 to 2026 hashes the same before and after). Test: tests/v655-egypt-wage-tax-2020.test.js.
- WHOLE-YEAR APPROXIMATION, NOT LAW. Law 26/2020 took effect for salary tax on 1 July 2020 (Andersen, https://eg.andersen.com/tax-alert-117/). A true 2020 is six months on Law 97/2018 (exemption 7,000; 0 to 8,000 free; effective 1.5% / 8.25% / 18.5% below 200,000) and six months on Law 26/2020 (exemption 9,000; 0 to 15,000 free; 2.5% / 10% / 15% / 20% below 200,000). The blend is not modelled, and the whole year takes the new table, because the year before 2021 for 2020 was the 2026 table scaled by a wage index, which no Egyptian law ever set for any year.
- The two halves, net a month at the same gross, both on the 2020 insurance (1,000 floor, 7,000 ceiling): gross 1,500: 1,333.72 on Law 97/2018, 1,335.00 on Law 26/2020 (+1.28); gross 6,000: 5,023.14 against 5,057.75 (+34.61); gross 15,000: 12,268.49 against 12,190.25 (-78.24, the Law 97/2018 discounts still cut the 20% band to 18.5%). So the true 2020 sits between them and a whole-year choice is within 1 to 80 pounds a month of either half.
- THE 2020 INSURANCE FLOOR: 11% is paid on at least LE 1,000 a month. A gross of 400 pays 110 and takes home 290 (2019: 356; 2021: 268 on its LE 1,200 floor). That is the law's minimum subscription wage, not a tax change; it makes the lowest rung take home less in 2020 than in 2019.
- THE KINK IT REMOVES, and one that stays. Before v655 a player at gross 6,000 took home 5,023.14 in 2019, 4,451.77 in 2020 and 5,057.75 in 2021, a fall of 571 and a rise of 606 for the same gross: the 2020 figure came from the scaled placeholder, not from any law. Now 2019, 2020 and 2021 read 5,023.14, 5,057.75 and 5,057.75. What stays is the cap: at gross 15,000 insurance is 770 in 2020 and 891 in 2021 (ceilings 7,000 and 8,100), so take-home steps down by about 97 from 2020 to 2021 at that gross. That is the law's ceiling changing.
- Gross 15,000 before and after v655, 2020: net 10,368.02 to 12,190.25 (+17.6%); gross 6,000: 4,451.77 to 5,057.75 (+13.6%); gross 1,500: 1,306.67 to 1,335.00 (+2.2%); gross 400: 356.00 to 290.00 (-18.5%, the floor).
- The crisis line on the payslip ("pay across the country is at N%") is read from the world event (worldEventEffects), not from the tax table, so 2020's table does not move it; the test asserts the printed percentage equals the event's.
