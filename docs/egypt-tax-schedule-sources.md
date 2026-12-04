# Egypt individual income tax schedules, by year - sources and gaps

Compiled 4 Dec 2026 for the World Life engine change. Every figure below is from the source named at the row.
Annual thresholds, EGP, on "net profit" (صافي الربح). Brackets read "0% up to X; R% up to Y; ...".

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

### Business profit tax is outside this schedule (v651)
The 1994 to 2004 schedule is a wage schedule: family relief, the 10% plus LE 2,000 cost relief, duty on pay. Business profit tax is deliberately not on it. `computeBusinessTax` (src/systems/businessEngine.js) owns profit tax and calls `computeMonthlyNetPay(..., null, { profitTax: true })`, which keeps the path it had before v650. No household is passed. Profit tax in 1994 to 2004 is unchanged by v650 (tests/v651-business-tax-outside-wage-schedule.test.js).
