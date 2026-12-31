/* Weak29-A — tax depth: ONE owner for the taxes the game did not have.
 *
 * Audit (2026-12-23, base weak28 d4424b0a): "capital gains", "stamp
 * duty", "council tax", "self-assessment", "conveyancing" and "VAT
 * registration" appeared in ZERO files under src/. What already
 * existed, and is extended here rather than duplicated:
 *  - yearly property tax by country (propertyLandlord PROPERTY_TAX_RATE,
 *    charged monthly in the settlement, shown on the statement);
 *  - closing costs on a purchase as ONE flat percentage
 *    (economyEngine closingCostsQuote) — now split into stamp duty /
 *    transfer tax plus conveyancing/legal fees, with first-home relief
 *    where that is real, the total still quoted and charged in the one
 *    purchase core;
 *  - a 2.5% seller closing fee on a home sale (homeSaleQuote) that
 *    claimed to cover "seller taxes" without ever taxing a gain;
 *  - investment gains withheld at investmentTaxRateFor on a market
 *    sale and a bond maturity, with no allowance and no loss relief;
 *  - business profit and creator income taxed monthly through the
 *    personal bands (computeBusinessTax, the creator block), while gig
 *    pay and rent landed gross and untaxed, and nothing ever filed a
 *    yearly return or reconciled the withholding.
 *
 * This module owns the modelled tables and every quote, so the button,
 * the charge and the journal cannot disagree. Every figure is MODELLED
 * and labelled so wherever it is printed: rates, allowances,
 * thresholds and fees are a simplified table for the 18 countries and
 * the 1960-2025 era, not a statute. Amounts anchored in 2026 money are
 * era-scaled with eraLocalCost, the same device the rest of the game
 * uses. No printer: VAT is collected from customers on top of the
 * month's net-of-VAT takings and paid over, never charged against
 * profit a second time, a loss only shelters a later gain, and the
 * yearly return credits tax already withheld so nothing is taxed
 * twice.
 */
import { recordJournal, walletMove } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, eraSalary, computeMonthlyNetPay } from '../data/economy.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const money = (S, v, country = S.country) => formatMoney(round(v), country);
const pctWords = r => `${Math.round(r * 1000) / 10}%`;

/* ---- Modelled country table (labelled modelled wherever printed) ----
   cgt: capital-gains rate on a property/business/asset gain.
   cgtAllowance2026: yearly tax-free gain, native 2026 money.
   mainHomeExempt: the home you live in pays no capital gains tax.
   stamp / legal: stamp duty or transfer tax, and conveyancing/legal
     fees, as shares of the price at completion.
   reliefShare / reliefCap2026: first-home relief waives that share of
     the stamp duty on a price up to the cap (native 2026 money).
   vatName / vatRate / vatFrom / vatThreshold2026: sales-tax
     registration — the name it goes by, the standard rate, the year
     it starts in this country, and the yearly takings over which a
     business must register (native 2026 money).
   selfAssess: a yearly personal return exists (the Gulf states levy
     no personal income tax, so there is nothing to file). */
export const TAX_COUNTRY = {
  egy: { cgt: 0.10, cgtAllowance2026: 0, mainHomeExempt: false, stamp: 0.015, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.14, vatFrom: 2016, vatThreshold2026: 500000, selfAssess: true },
  sau: { cgt: 0, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.045, legal: 0.005, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.15, vatFrom: 2018, vatThreshold2026: 375000, selfAssess: false },
  uae: { cgt: 0, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.035, legal: 0.005, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.05, vatFrom: 2018, vatThreshold2026: 375000, selfAssess: false },
  gbr: { cgt: 0.24, cgtAllowance2026: 3000, mainHomeExempt: true, stamp: 0.020, legal: 0.010, reliefShare: 1, reliefCap2026: 500000, vatName: 'VAT', vatRate: 0.20, vatFrom: 1973, vatThreshold2026: 90000, selfAssess: true },
  usa: { cgt: 0.15, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.012, legal: 0.008, reliefShare: 0, reliefCap2026: 0, vatName: 'sales tax', vatRate: 0.07, vatFrom: 1960, vatThreshold2026: 100000, selfAssess: true },
  deu: { cgt: 0.25, cgtAllowance2026: 1000, mainHomeExempt: true, stamp: 0.050, legal: 0.015, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.19, vatFrom: 1968, vatThreshold2026: 25000, selfAssess: true },
  can: { cgt: 0.15, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.015, legal: 0.010, reliefShare: 0.5, reliefCap2026: 500000, vatName: 'GST', vatRate: 0.05, vatFrom: 1991, vatThreshold2026: 30000, selfAssess: true },
  aus: { cgt: 0.15, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.040, legal: 0.010, reliefShare: 0.5, reliefCap2026: 800000, vatName: 'GST', vatRate: 0.10, vatFrom: 2000, vatThreshold2026: 75000, selfAssess: true },
  nld: { cgt: 0.15, cgtAllowance2026: 50000, mainHomeExempt: true, stamp: 0.020, legal: 0.010, reliefShare: 1, reliefCap2026: 510000, vatName: 'VAT', vatRate: 0.21, vatFrom: 1969, vatThreshold2026: 20000, selfAssess: true },
  fra: { cgt: 0.25, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.045, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.20, vatFrom: 1960, vatThreshold2026: 85000, selfAssess: true },
  jpn: { cgt: 0.20, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.030, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'consumption tax', vatRate: 0.10, vatFrom: 1989, vatThreshold2026: 10000000, selfAssess: true },
  ita: { cgt: 0.26, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.030, legal: 0.010, reliefShare: 0.5, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.22, vatFrom: 1973, vatThreshold2026: 85000, selfAssess: true },
  sgp: { cgt: 0, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.030, legal: 0.010, reliefShare: 0.5, reliefCap2026: 1000000, vatName: 'GST', vatRate: 0.09, vatFrom: 1994, vatThreshold2026: 1000000, selfAssess: true },
  bra: { cgt: 0.15, cgtAllowance2026: 35000, mainHomeExempt: true, stamp: 0.030, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'ICMS', vatRate: 0.17, vatFrom: 1960, vatThreshold2026: 360000, selfAssess: true },
  ind: { cgt: 0.125, cgtAllowance2026: 125000, mainHomeExempt: true, stamp: 0.050, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'GST', vatRate: 0.18, vatFrom: 2017, vatThreshold2026: 4000000, selfAssess: true },
  che: { cgt: 0.10, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.015, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.081, vatFrom: 1995, vatThreshold2026: 100000, selfAssess: true },
  swe: { cgt: 0.22, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.015, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.25, vatFrom: 1969, vatThreshold2026: 120000, selfAssess: true },
  tur: { cgt: 0.15, cgtAllowance2026: 0, mainHomeExempt: true, stamp: 0.020, legal: 0.010, reliefShare: 0, reliefCap2026: 0, vatName: 'VAT', vatRate: 0.20, vatFrom: 1985, vatThreshold2026: 1000000, selfAssess: true }
};
export function taxProfile(country) {
  return TAX_COUNTRY[country] || TAX_COUNTRY.usa;
}
/* Modelled era shape: gains were taxed lighter before the modern
   regimes. The rate printed is the rate charged. */
const cgtEraFactor = year => (year < 1980 ? 0.8 : year < 2000 ? 0.9 : 1);

/* ------------------------------------------------------------------ *
   Capital gains. One quote for a property, a business, an investment
   or an asset: gain over what you paid, less the modelled yearly
   allowance and any loss carried forward, at the modelled rate. The
   home you live in is exempt where the table says so, in plain
   words. The quote is pure; settleCapitalGain consumes the allowance
   of losses exactly as quoted, once, at completion.
   ------------------------------------------------------------------ */
export function lossCarryLocal(S) {
  return num(S?.money?.taxLossCarryLocal);
}
export function capitalGainsQuote(S, { country = S.country, gainLocal = 0, mainHome = false, rate = null, noLossRelief = false } = {}) {
  const p = taxProfile(country);
  const gain = round(gainLocal);
  const r = rate != null ? num(rate) : p.cgt * cgtEraFactor(Number(S.year) || 2026);
  const allowanceLocal = p.cgtAllowance2026 > 0
    ? round(eraLocalCost(p.cgtAllowance2026, country, S.year)) : 0;
  const exempt = !!(mainHome && p.mainHomeExempt);
  const carry = noLossRelief ? 0 : lossCarryLocal(S);
  const afterAllowance = Math.max(0, gain - allowanceLocal);
  const lossUsedLocal = exempt ? 0 : Math.min(carry, afterAllowance);
  const taxableLocal = exempt ? 0 : Math.max(0, afterAllowance - lossUsedLocal);
  const taxLocal = round(taxableLocal * r);
  const words = exempt
    ? `No capital gains tax: this is the home you live in, and your main home is exempt (modelled).`
    : r <= 0
      ? `No capital gains tax here (modelled).`
      : gain <= 0
        ? `No capital gains tax: you made no gain on this sale (modelled).`
        : `Capital gains tax ${money(S, taxLocal)} (modelled ${pctWords(r)} on a gain of ${money(S, gain)}${allowanceLocal > 0 ? `, after a ${money(S, allowanceLocal)} yearly allowance` : ''}${lossUsedLocal > 0 ? ` and ${money(S, lossUsedLocal)} of losses carried forward` : ''}).`;
  return { gainLocal: gain, rate: r, allowanceLocal, lossUsedLocal, taxableLocal,
    taxLocal, exempt, mainHome: !!mainHome, country, modelled: true, words };
}
/* Completion: the same quote, then the loss record moves by exactly
   what the quote used — or grows by a realised loss, to shelter a
   later gain. A main-home loss is not carried, as in real life. */
export function settleCapitalGain(S, input = {}) {
  const q = capitalGainsQuote(S, input);
  if (!S.money) return q;
  if (q.exempt) return q;
  if (q.gainLocal < 0 && !input.noLossRelief) {
    S.money.taxLossCarryLocal = lossCarryLocal(S) + (-q.gainLocal);
    q.lossAddedLocal = -q.gainLocal;
  } else if (q.lossUsedLocal > 0) {
    S.money.taxLossCarryLocal = Math.max(0, lossCarryLocal(S) - q.lossUsedLocal);
  }
  return q;
}
/* What a property sale gains, from the basis stamped at purchase
   (price plus closing costs, in the player's money). A home from an
   older save has no recorded basis: no gain is invented for it, and
   the words say so. A building's basis is its units' bases added
   together once they exist, so a flat sold earlier is not counted
   twice; the lived-in flat's share of the gain is exempt. */
export function propertyGainQuote(S, prop, grossLocal) {
  const country = prop?.country || S.country;
  const units = Array.isArray(prop?.units) ? prop.units : [];
  const unitBasis = units.reduce((n, u) => n + num(u.taxBasisLocal), 0);
  const basisLocal = units.length && unitBasis > 0 ? round(unitBasis) : round(num(prop?.taxBasisLocal));
  const lived = !!prop && (prop.ownerOccupied
    || S.housing?.currentHomeId === prop.id
    || S.housing?.currentHomeUnitId === prop.id);
  const livedUnit = units.find(u => u.ownerOccupied || S.housing?.currentHomeUnitId === u.id) || null;
  const mainHome = lived && !units.length;
  if (!(basisLocal > 0)) {
    return { basisKnown: false, basisLocal: 0, gainLocal: 0, mainHome,
      taxLocal: 0, exempt: false, country, modelled: true,
      words: 'No capital gains tax is charged on this sale: what you paid for it was never recorded, so no gain is invented (modelled).' };
  }
  let gain = round(grossLocal) - basisLocal;
  if (livedUnit && taxProfile(country).mainHomeExempt && num(livedUnit.taxBasisLocal) > 0) {
    const unitGross = round(num(livedUnit.valueInPlayerMoney) * (0.72 + (Number(livedUnit.conditionPct ?? 100) / 100) * 0.28));
    gain -= Math.max(0, unitGross - round(num(livedUnit.taxBasisLocal)));
  }
  const q = capitalGainsQuote(S, { country, gainLocal: gain, mainHome });
  return { ...q, basisKnown: true, basisLocal };
}

/* ------------------------------------------------------------------ *
   Stamp duty / transfer tax plus conveyancing and legal fees at
   completion. This is the breakdown inside closingCostsQuote: the
   native total is stamp plus legal, quoted and charged by the one
   purchase core. First-home relief waives a modelled share of the
   stamp duty where that is real, for a buyer who owns no home yet,
   on a price up to the modelled cap.
   ------------------------------------------------------------------ */
export function stampDutyQuote(S, nativePrice, country, { firstHome = null } = {}) {
  const p = taxProfile(country);
  const price = Math.max(0, round(nativePrice));
  const isFirstHome = firstHome != null ? !!firstHome
    : !(S.housing?.properties || []).length;
  const capNative = p.reliefCap2026 > 0
    ? round(eraLocalCost(p.reliefCap2026, country, S.year)) : 0;
  const reliefApplies = isFirstHome && p.reliefShare > 0
    && (capNative <= 0 || price <= capNative);
  const stampBeforeReliefNative = round(price * p.stamp);
  const reliefNative = reliefApplies ? round(stampBeforeReliefNative * p.reliefShare) : 0;
  const stampNative = stampBeforeReliefNative - reliefNative;
  /* The total is the old flat percentage rounded once, less relief:
     rounding stamp and legal separately moved Egypt's 2.5% total by
     a pound on a 3,293,631 price (82,340 for 82,341), so the split
     changed a total it was only meant to name. Legal fees carry the
     rounding remainder; the parts still sum to the total charged. */
  const native = round(price * (p.stamp + p.legal)) - reliefNative;
  const legalNative = native - stampNative;
  const words = `stamp duty ${formatMoney(stampNative, country)} plus conveyancing and legal fees ${formatMoney(legalNative, country)} (modelled${reliefNative > 0 ? `; first-home relief saved ${formatMoney(reliefNative, country)} of stamp duty` : ''})`;
  return { native, stampNative, legalNative, reliefNative, firstHome: isFirstHome,
    reliefApplies, stampRate: p.stamp, legalRate: p.legal, modelled: true, words };
}

/* ------------------------------------------------------------------ *
   VAT / GST / sales-tax registration for a business. Over the
   modelled yearly threshold the business registers and pays over
   the tax it collects from customers on top of its prices, less the
   tax on what it buys: rate/(1+rate) of (takings less taxable
   costs), modelled. Wages carry no VAT and are not credited. The
   month's takings and costs are net-of-VAT trading figures, so this
   remittance is money held for the tax office, not a cost of the
   trade, and no settlement adds it to costs. Under the threshold,
   or before the tax existed here, nothing is paid over and the
   words say why.
   ------------------------------------------------------------------ */
export function vatQuote(S, biz, pl) {
  const country = biz?.country || S.country;
  const p = taxProfile(country);
  const revenue = num(pl?.revenue);
  const year = Number(S.year) || 2026;
  const thresholdNative = round(eraLocalCost(p.vatThreshold2026, country, year));
  const annualised = revenue * 12;
  const registered = year >= p.vatFrom && annualised > thresholdNative;
  const taxableCosts = Math.min(num(pl?.costs), num(pl?.other) + num(pl?.rent));
  const vatLocal = registered
    ? round((p.vatRate / (1 + p.vatRate)) * Math.max(0, revenue - taxableCosts)) : 0;
  const label = registered
    ? `${p.vatName} paid over (modelled ${pctWords(p.vatRate)}, registered: takings over ${formatMoney(thresholdNative, country)} a year)`
    : year < p.vatFrom
      ? `No ${p.vatName} here in ${year}: it starts in ${p.vatFrom} (modelled).`
      : `Not registered for ${p.vatName}: takings are under the modelled ${formatMoney(thresholdNative, country)} a year threshold.`;
  return { registered, vatLocal, rate: p.vatRate, name: p.vatName,
    thresholdNative, annualisedNative: round(annualised), country,
    modelled: true, label };
}

/* ------------------------------------------------------------------ *
   Self-assessment. Gig pay and rent land gross; creator income and
   sole-trade profit are taxed monthly as they land. The yearly
   return adds the year's self-employed income up, stacks it on any
   wage (the wage itself is not taxed again), and credits the tax
   already withheld — so the balance is only what is still owed, or
   a refund. Due by the end of April (modelled); late filing pays a
   modelled penalty, and a return still unfiled in August is
   assessed by the tax office at the same figure plus the penalty.
   ------------------------------------------------------------------ */
const emptyYear = year => ({ year, gig: 0, creator: 0, rental: 0, business: 0, wage: 0, withheld: 0 });
export function selfTaxYearRecord(S) {
  if (!S.money) return emptyYear(S.year);
  if (!S.money.selfTaxYear || S.money.selfTaxYear.year !== S.year) {
    if (!S.money.selfTaxYear) S.money.selfTaxYear = emptyYear(S.year);
  }
  return S.money.selfTaxYear;
}
/* Called once per settled month with the month's own summary figures. */
export function recordSelfTaxMonth(S, summary) {
  if (!S?.money || (Number(S.player?.age) || 0) < 18) return;
  let rec = selfTaxYearRecord(S);
  if (rec.year < S.year) {
    /* A year that ended without a December settlement (a birthday, a
       skipped month) still files: its record becomes the return due. */
    const selfIncome = rec.gig + rec.creator + rec.rental + rec.business;
    if (taxProfile(S.country).selfAssess && (selfIncome !== 0 || rec.withheld > 0)
        && !S.money.taxReturnDue) {
      S.money.taxReturnDue = { ...rec, country: S.country };
    }
    S.money.selfTaxYear = emptyYear(S.year);
    rec = S.money.selfTaxYear;
  }
  if (rec.year !== S.year) return;
  rec.gig += round(summary?.gigGrossThisMonth);
  rec.creator += round(summary?.creatorGrossThisMonth);
  rec.rental += round(summary?.rentalGrossThisMonth);
  rec.business += round(summary?.businessProfitThisMonth);
  rec.wage += round(summary?.wageGrossThisMonth);
  rec.withheld += round(summary?.creatorTaxThisMonth) + round(summary?.businessTax);
  if (S.month === 12) {
    const selfIncome = rec.gig + rec.creator + rec.rental + rec.business;
    if (taxProfile(S.country).selfAssess && (selfIncome !== 0 || rec.withheld > 0)
        && !S.money.taxReturnDue) {
      S.money.taxReturnDue = { ...rec, country: S.country };
    }
    S.money.selfTaxYear = emptyYear(S.year + 1);
  }
}
export function taxReturnQuote(S) {
  const due = S?.money?.taxReturnDue;
  /* Weak33-E old-save repair: a string or bare return record
     rendered its missing year and amounts as undefined and NaN on
     the Finance tab; it loads as no return due. */
  if (!due || typeof due !== 'object' || !Number.isFinite(Number(due.year)))
    return null;
  const selfIncome = Math.max(0, round(due.gig + due.creator + due.rental + due.business));
  const taxOn = amt => amt > 0
    ? computeMonthlyNetPay(amt, due.country || S.country, due.year, true, null, { profitTax: true }).incomeTax : 0;
  const monthlyWage = round(due.wage) / 12;
  const taxDueLocal = round(12 * Math.max(0, taxOn(monthlyWage + selfIncome / 12) - taxOn(monthlyWage)));
  const balanceLocal = taxDueLocal - round(due.withheld);
  const lateMonths = S.year > due.year ? Math.max(0, (Number(S.month) || 1) - 4) : 0;
  const lateFeeLocal = lateMonths > 0
    ? round(eraSalary(getCountry(due.country || S.country).annualSalaryTiers2026.entry, due.country || S.country, S.year) / 12 * 0.25)
      + round(Math.max(0, balanceLocal) * 0.05)
      + round(Math.max(0, balanceLocal) * 0.01 * lateMonths)
    : 0;
  const totalLocal = balanceLocal + lateFeeLocal;
  const parts = [
    due.gig ? `gig pay ${money(S, due.gig)}` : '',
    due.creator ? `creator income ${money(S, due.creator)}` : '',
    due.rental ? `rent received ${money(S, due.rental)}` : '',
    due.business ? `business profit ${money(S, due.business)}` : ''
  ].filter(Boolean).join(', ');
  const words = `Your ${due.year} tax return: ${parts || 'no self-employed income'}. Tax on it is ${money(S, taxDueLocal)} (modelled, stacked on your wage; the wage itself is not taxed again)${due.withheld > 0 ? `, and ${money(S, due.withheld)} was already withheld during the year` : ''}, so ${balanceLocal >= 0 ? `${money(S, balanceLocal)} is still owed` : `${money(S, -balanceLocal)} comes back to you`}${lateFeeLocal > 0 ? `, plus a late penalty of ${money(S, lateFeeLocal)} (modelled, ${lateMonths} month${lateMonths === 1 ? '' : 's'} late)` : ''}. It is due by the end of April ${due.year + 1} (modelled).`;
  return { year: due.year, selfIncome, taxDueLocal, withheldLocal: round(due.withheld),
    balanceLocal, lateMonths, lateFeeLocal, totalLocal, modelled: true, words };
}
function settleTaxReturn(S, assessed) {
  const q = taxReturnQuote(S);
  if (!q) return { ok: false, msg: 'No tax return is due.' };
  if (S.year <= q.year) return { ok: false, msg: `Your ${q.year} tax return opens in January ${q.year + 1}. Nothing was filed and nothing was charged.` };
  if (q.totalLocal > 0) walletMove(S, -q.totalLocal, `${assessed ? 'Tax office assessment' : 'Tax return'} for ${q.year} (modelled${q.lateFeeLocal > 0 ? ', late penalty included' : ''})`, 'tax');
  else if (q.totalLocal < 0) walletMove(S, -q.totalLocal, `Tax refund for ${q.year} (modelled)`, 'tax');
  S.money.lastTaxReturn = { year: q.year, taxDueLocal: q.taxDueLocal, withheldLocal: q.withheldLocal,
    balanceLocal: q.balanceLocal, lateFeeLocal: q.lateFeeLocal, assessed: !!assessed,
    filedYear: S.year, filedMonth: S.month };
  S.money.taxReturnDue = null;
  const msg = assessed
    ? `The tax office assessed your unfiled ${q.year} return itself: ${q.totalLocal >= 0 ? `${money(S, q.totalLocal)} was taken` : `${money(S, -q.totalLocal)} was refunded`} (modelled${q.lateFeeLocal > 0 ? `, including a ${money(S, q.lateFeeLocal)} late penalty` : ''}).`
    : `Filed your ${q.year} tax return: ${q.totalLocal > 0 ? `${money(S, q.totalLocal)} paid` : q.totalLocal < 0 ? `${money(S, -q.totalLocal)} refunded` : 'nothing owed and nothing refunded'} (modelled${q.lateFeeLocal > 0 ? `, including a ${money(S, q.lateFeeLocal)} late penalty` : ''}).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, quote: q };
}
export function fileTaxReturn(S) { return settleTaxReturn(S, false); }
/* Monthly tick: a January reminder, and an August assessment for a
   return still unfiled four months after the modelled deadline. */
export function tickSelfTax(S) {
  const due = S?.money?.taxReturnDue;
  if (!due || S.year <= due.year) return;
  if (S.month === 1 && !due.reminded) {
    due.reminded = true;
    const q = taxReturnQuote(S);
    if (q) recordJournal(S, `Your ${due.year} tax return is open. ${q.words} File it on the Finance tab.`, 'money');
  }
  if (S.month >= 8) settleTaxReturn(S, true);
}

/* Finance-tab panel: only when there is something to file, a loss
   carried forward, a VAT registration, or self-employed income
   building up this year. Each fact once, simple English. */
export function renderTaxHtml(S, esc) {
  if (!S?.money || (Number(S.player?.age) || 0) < 18) return '';
  const q = taxReturnQuote(S);
  const rec = S.money.selfTaxYear;
  const building = rec && rec.year === S.year
    ? round(rec.gig + rec.creator + rec.rental + rec.business) : 0;
  const carry = lossCarryLocal(S);
  const vatBiz = (S.career?.businesses || []).filter(b => b && !b.dead && b.vatRegistered);
  if (!q && !(building > 0) && !(carry > 0) && !vatBiz.length) return '';
  const lines = [];
  if (q) {
    lines.push(`<p>${esc(q.words)}</p>`);
    if (S.year > q.year) lines.push(`<button class="btn btn-sm" data-action="tax-file">File the ${q.year} return${q.totalLocal > 0 ? ` · pay ${esc(money(S, q.totalLocal))}` : q.totalLocal < 0 ? ` · refund ${esc(money(S, -q.totalLocal))}` : ''} (modelled)</button>`);
  } else if (building > 0 && taxProfile(S.country).selfAssess) {
    lines.push(`<p>Self-employed income this year so far: ${esc(money(S, building))} (gig, creator, rent and business profit). It goes on your ${S.year} tax return, due by the end of April ${S.year + 1} (modelled). Tax already withheld during the year is credited, so nothing is taxed twice.</p>`);
  }
  if (carry > 0) lines.push(`<p>Losses carried forward: ${esc(money(S, carry))}. They shelter the next capital gain before tax is charged (modelled).</p>`);
  for (const b of vatBiz) {
    const p = taxProfile(b.country || S.country);
    const lastVat = Math.round(Number(b.lastPL?.vat) || 0);
    lines.push(`<p>${esc(b.name)} is registered for ${esc(p.vatName)} (modelled ${pctWords(p.vatRate)}): the tax it collects from customers on top of its prices is paid over each month, less the tax on what it buys, so it does not come out of profit.${lastVat > 0 ? ` Last month it paid over ${esc(money(S, lastVat, b.country || S.country))} (modelled).` : ''}</p>`);
  }
  if (!lines.length) return '';
  return `<div class="card"><div class="section-head"><h3>Tax</h3><span class="muted">Modelled figures</span></div>${lines.join('')}</div>`;
}
export function taxAction(S, kind) {
  if (kind === 'file') return fileTaxReturn(S);
  return { ok: false, msg: 'Nothing to file.' };
}
