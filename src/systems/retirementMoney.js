/* Weak21-D — retirement drawdown / later-life money decisions, one owner.
   Before this slice the private pot had exactly one fate, chosen by
   nobody: pot/240 a month, fixed in nominal terms while the state
   pension beside it was indexed every January, no growth on the
   balance still invested, and when the 240th month landed the top-up
   simply stopped with no word in the journal (measured: a 240,000 pot
   at 66 paid 1,000/mo for 240 months, total drawn exactly 240,000,
   state pension indexed 1,000 -> 2,044 over the same span, silence at
   exhaustion). There was no annuity, no lump sum, no equity release,
   no early claim at a reduced rate, and no care-funding arithmetic.
   Everything here is a MODELLED simplification, labelled modelled
   wherever a figure is printed; the quote function is the charge
   function, so a printed figure is the figure that lands. */
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { eraLocalCost, eraUsdCost, eraDepositRates, computeMonthlyNetPay, isPensionCitizen } from '../data/economy.js';

export const POT_PAYOUT_MODES = ['drawdown', 'annuity_level', 'annuity_indexed',
  'annuity_level_survivor', 'annuity_indexed_survivor', 'lump25_drawdown'];
export const isAnnuityMode = (mode) => typeof mode === 'string' && mode.startsWith('annuity_');
export const isSurvivorAnnuityMode = (mode) => mode === 'annuity_level_survivor' || mode === 'annuity_indexed_survivor';
export const ANNUITY_SURVIVOR_PCT = 50;

/* Modelled annuity payout rate (share of the pot paid per year, for
   life, no guarantee period, nothing back at death). Older buyers get
   more per month because the insurer expects fewer years of payment —
   that is the longevity insurance drawdown does not give. An indexed
   annuity starts lower and rises with prices each January; a level
   one is fixed in nominal terms and prices erode it, which the quote
   says in words. Unisex modelled rate at every age and era. */
export function annuityAnnualRate(age, indexed = false) {
  const a = Math.max(50, Math.min(95, Number(age) || 65));
  const level = Math.min(0.20, 0.045 + (a - 50) * 0.0016 + Math.max(0, a - 75) * 0.0022);
  return indexed ? level * 0.75 : level;
}

/* Weak24-C: a survivor (joint-life) annuity. Before this slice every
   annuity was single-life unisex with no survivor option: it paid the
   buyer for life and stopped at their death, leaving a spouse with
   nothing from the pot, and the quote never named that choice. The
   survivor option pays a lower monthly figure while the buyer lives
   and then a modelled 50% of it to the named spouse for the spouse's
   life. The cut is priced from the spouse's age (a younger spouse is
   expected to draw the survivor income longer, so the cut is bigger),
   it is irreversible, the beneficiary cannot be changed or added
   later, and if the spouse dies first there is no step-up back to the
   single-life figure. All modelled, labelled modelled. */
export function annuitySurvivor(S) {
  const ids = new Set(S?.relations?.spouseIds || []);
  for (const c of S?.marriage?.couples || []) {
    if (c?.stage === 'married') for (const pid of c.partners || []) if (pid !== 'player') ids.add(pid);
  }
  for (const person of Object.values(S?.people || {})) {
    if (person && person.alive !== false && !person.absent
      && ((person.role === 'spouse' && person.maritalStatus !== 'divorced' && person.maritalStatus !== 'widowed')
        || ((person.role === 'partner' || person.role === 'spouse') && person.maritalStatus === 'married')))
      ids.add(person.id);
  }
  for (const id of ids) {
    const sp = S?.people?.[id];
    if (sp && sp.alive !== false && !sp.absent && sp.role !== 'ex_spouse' && sp.role !== 'ex_partner'
      && sp.maritalStatus !== 'divorced') return sp;
  }
  return null;
}
export function survivorAnnuityFactor(playerAge, spouseAge) {
  const gap = (Number(playerAge) || 65) - (Number(spouseAge) || Number(playerAge) || 65);
  return Math.max(0.78, Math.min(0.92, 0.88 - Math.max(0, gap) * 0.004 + Math.max(0, -gap) * 0.002));
}

/* The fates of a pot, priced from the same numbers the payout
   charges. `pot` defaults to the live pot (or the drawdown balance
   still remaining, when converting after retirement). */
export function potChoiceQuote(S, potOverride = null) {
  const pen = S?.career?.market?.pension;
  const pot = Math.max(0, Math.round(potOverride != null ? potOverride
    : (Number(pen?.pot) || 0) + (pen?.paidOut?.mode === 'drawdown' || pen?.paidOut?.mode === 'lump25_drawdown'
      ? Math.max(0, Number(pen.paidOut.remaining) || 0) : 0)));
  const age = Number(S?.player?.age) || 65;
  const drawMonthly = pot > 0 ? Math.max(1, Math.round(pot / 240)) : 0;
  const lump = Math.round(pot * 0.25);
  const lumpRest = pot - lump;
  const spouse = annuitySurvivor(S);
  const spouseName = spouse ? (spouse.fullName || spouse.firstName) : null;
  const survFactor = survivorAnnuityFactor(age, spouse?.age);
  const levelMonthly = Math.round(pot * annuityAnnualRate(age, false) / 12);
  const indexedMonthly = Math.round(pot * annuityAnnualRate(age, true) / 12);
  const survLevelMonthly = Math.round(levelMonthly * survFactor);
  const survIndexedMonthly = Math.round(indexedMonthly * survFactor);
  const survivorWords = (monthly, singleMonthly, indexed) => spouse
    ? `Buy a ${indexed ? 'indexed' : 'level'} survivor annuity: ${formatMoney(monthly, S.country)} a month for your life${indexed ? ', rising with prices each January' : ', never rising, so prices erode it'}, then ${formatMoney(Math.round(monthly * ANNUITY_SURVIVOR_PCT / 100), S.country)} a month (modelled ${ANNUITY_SURVIVOR_PCT}%) to ${spouseName} for ${spouseName}'s life if they outlive you. It pays less than the single-life ${formatMoney(singleMonthly, S.country)} a month because it covers two lives. It cannot be undone, the beneficiary cannot be changed or added later, and if ${spouseName} dies first your income does not step back up. Nothing is left in your estate.`
    : 'A survivor annuity pays a lower income for your life and then a modelled 50% to a named spouse for their life. You have no living spouse on record to name, so this option cannot be bought now.';
  return {
    pot, age, basis: 'modelled',
    basisLabel: 'Modelled figures, not a provider quote. Pension income is taxed through the income-tax bands when it lands.',
    drawdown: { mode: 'drawdown', monthly: drawMonthly, lump: 0,
      words: 'Draw the pot over about 20 years. The balance still invested keeps growing and the monthly draw rises with prices each January, so it can last longer or shorter than 20 years. What is left at death stays in your estate. It is not guaranteed for life.' },
    annuity_level: { mode: 'annuity_level', monthly: levelMonthly, lump: 0,
      words: 'Buy a level annuity: a fixed monthly income for your life only, however long you live. It never rises, so prices erode it year by year, it stops when you die, and nothing is left in your estate. It cannot be undone.' },
    annuity_indexed: { mode: 'annuity_indexed', monthly: indexedMonthly, lump: 0,
      words: 'Buy an indexed annuity: a lower starting income for your life only that rises with prices each January. It stops when you die and nothing is left in your estate. It cannot be undone.' },
    annuity_level_survivor: { mode: 'annuity_level_survivor', monthly: survLevelMonthly, lump: 0,
      survivorPct: ANNUITY_SURVIVOR_PCT, survivorMonthly: Math.round(survLevelMonthly * ANNUITY_SURVIVOR_PCT / 100),
      survivorId: spouse?.id || null, survivorName: spouseName, singleLifeMonthly: levelMonthly,
      words: survivorWords(survLevelMonthly, levelMonthly, false) },
    annuity_indexed_survivor: { mode: 'annuity_indexed_survivor', monthly: survIndexedMonthly, lump: 0,
      survivorPct: ANNUITY_SURVIVOR_PCT, survivorMonthly: Math.round(survIndexedMonthly * ANNUITY_SURVIVOR_PCT / 100),
      survivorId: spouse?.id || null, survivorName: spouseName, singleLifeMonthly: indexedMonthly,
      words: survivorWords(survIndexedMonthly, indexedMonthly, true) },
    lump25_drawdown: { mode: 'lump25_drawdown', monthly: lumpRest > 0 ? Math.max(1, Math.round(lumpRest / 240)) : 0, lump,
      words: 'Take a quarter of the pot as tax-free cash now (modelled), and draw the rest over about 20 years like drawdown. The cash is yours to spend, gift or put toward care; it no longer grows inside the pension.' },
  };
}

function pensionRecord(S) { return S?.career?.market?.pension || null; }

/* Record the choice. Before retirement it is a preference the payout
   reads; after retirement a drawdown balance can still be converted
   to an annuity or take its tax-free quarter once — an annuity
   already bought cannot be converted back, and that refusal is
   plain. Quote = charge: the monthly figure stored is the quote's. */
export function choosePotPayout(S, mode) {
  if (!POT_PAYOUT_MODES.includes(mode)) return { ok: false, msg: 'Choose drawdown, a level annuity, an indexed annuity, a survivor annuity, or a tax-free quarter plus drawdown.' };
  if (isSurvivorAnnuityMode(mode) && !annuitySurvivor(S)) {
    return { ok: false, msg: 'A survivor annuity needs a living spouse to name as beneficiary. There is no spouse on record, so it cannot be bought; a single-life annuity would stop at your death.' };
  }
  const pen = pensionRecord(S);
  if (!pen) return { ok: false, msg: 'There is no pension pot on record yet.' };
  const paid = pen.paidOut;
  if (paid && isAnnuityMode(paid.mode)) {
    return { ok: false, msg: 'That pot already bought an annuity. An annuity cannot be undone or converted back.' };
  }
  if (!S.career.retired || !paid) {
    pen.payoutChoice = mode;
    const q = potChoiceQuote(S)[mode];
    if (isSurvivorAnnuityMode(mode)) { pen.payoutSurvivorId = q.survivorId; pen.payoutSurvivorName = q.survivorName; }
    else { delete pen.payoutSurvivorId; delete pen.payoutSurvivorName; }
    recordJournal(S, `You chose how your pension pot will pay out at retirement: ${mode.replace(/_/g, ' ')}${q.monthly ? `, about ${formatMoney(q.monthly, S.country)} a month on today's pot of ${formatMoney(potChoiceQuote(S).pot, S.country)}` : ''}${q.lump ? ` plus ${formatMoney(q.lump, S.country)} tax-free cash` : ''}${isSurvivorAnnuityMode(mode) ? `, then about ${formatMoney(q.survivorMonthly, S.country)} a month to ${q.survivorName} for their life if they outlive you` : ''} (modelled). You can change this choice before you retire; once the annuity is bought it cannot be undone and the beneficiary cannot be changed.`, 'money');
    return { ok: true, msg: `Pot payout choice recorded: ${mode.replace(/_/g, ' ')} (modelled).` };
  }
  /* Retired, drawing down: convert the balance that is left. */
  const remaining = Math.max(0, Math.round(Number(paid.remaining) || 0));
  if (remaining <= 0) return { ok: false, msg: 'The drawdown pot is already spent. There is nothing left to convert.' };
  if (mode === 'drawdown') return { ok: true, msg: 'You are already drawing the pot down.' };
  const q = potChoiceQuote(S, remaining)[mode];
  if (mode === 'lump25_drawdown') {
    if (paid.lumpTaken) return { ok: false, msg: 'The tax-free quarter of this pot was already taken.' };
    paid.lumpTaken = q.lump;
    paid.remaining = remaining - q.lump;
    paid.monthlyTopUp = q.monthly;
    paid.mode = 'lump25_drawdown';
    walletMove(S, q.lump, 'Tax-free quarter of the pension pot (modelled)', 'money');
    recordJournal(S, `You took ${formatMoney(q.lump, S.country)} tax-free cash from your pension pot (modelled quarter); the remaining ${formatMoney(paid.remaining, S.country)} now draws ${formatMoney(q.monthly, S.country)} a month.`, 'money');
    return { ok: true, msg: `Tax-free cash of ${formatMoney(q.lump, S.country)} landed; drawdown is now ${formatMoney(q.monthly, S.country)} a month.` };
  }
  const indexed = mode.startsWith('annuity_indexed');
  pen.paidOut = { ...paid, mode, pot: paid.pot, remaining: 0, monthlyTopUp: q.monthly,
    annuityMonthly: q.monthly, indexed,
    ...(isSurvivorAnnuityMode(mode) ? { survivorId: q.survivorId, survivorName: q.survivorName,
      survivorPct: q.survivorPct, survivorMonthly: q.survivorMonthly } : {}),
    convertedYear: S.year, convertedMonth: S.month, indexedYear: S.year };
  recordJournal(S, `You converted the ${formatMoney(remaining, S.country)} left in your drawdown pot into ${indexed ? 'an indexed' : 'a level'}${isSurvivorAnnuityMode(mode) ? ' survivor' : ''} annuity of ${formatMoney(q.monthly, S.country)} a month for your life (modelled)${isSurvivorAnnuityMode(mode) ? `, then ${formatMoney(q.survivorMonthly, S.country)} a month to ${q.survivorName} for their life if they outlive you` : ', stopping at your death'}. It cannot be undone${isSurvivorAnnuityMode(mode) ? ', the beneficiary cannot be changed, and there is no step-up if your spouse dies first' : ''} and nothing of it stays in your estate.`, 'money');
  return { ok: true, msg: `Annuity bought: ${formatMoney(q.monthly, S.country)} a month for your life${isSurvivorAnnuityMode(mode) ? `, then ${formatMoney(q.survivorMonthly, S.country)} a month to ${q.survivorName}` : ''} (modelled). It cannot be undone.` };
}

/* One month of a paid-out pot. Legacy records (no mode — saves from
   before this slice) keep their exact old behaviour: fixed nominal
   draw, no growth, no indexation, so an old save's figures do not
   move under the player. New drawdown balances grow at the same
   modelled rate the pot grew at before retirement and the draw
   rises with prices each January; the month the money runs out, and
   the warning two years before, are journalled instead of silent.
   An annuity pays for life: level fixed, indexed rising each
   January. Returns this month's private income. */
export function settlePaidOutMonth(S, paid) {
  if (!paid) return 0;
  if (isAnnuityMode(paid.mode)) {
    if (paid.indexed) {
      if (paid.indexedYear == null) paid.indexedYear = S.year;
      else if (S.month === 1 && paid.indexedYear < S.year) {
        const ratio = eraLocalCost(10000, S.country, S.year) / eraLocalCost(10000, S.country, paid.indexedYear);
        paid.annuityMonthly = Math.round((Number(paid.annuityMonthly) || 0) * ratio);
        paid.monthlyTopUp = paid.annuityMonthly;
        if (paid.survivorPct) paid.survivorMonthly = Math.round(paid.annuityMonthly * paid.survivorPct / 100);
        paid.indexedYear = S.year;
      }
    }
    return Math.max(0, Math.round(Number(paid.annuityMonthly ?? paid.monthlyTopUp) || 0));
  }
  if (paid.remaining == null) {
    const elapsed = Math.max(0, (S.year - paid.year) * 12 + (S.month - paid.month));
    paid.remaining = Math.max(0, (paid.pot || 0) - elapsed * (paid.monthlyTopUp || 0));
  }
  const isNewDrawdown = paid.mode === 'drawdown' || paid.mode === 'lump25_drawdown';
  if (isNewDrawdown && paid.remaining > 0) {
    /* Growth on the balance still invested, the pre-retirement rule. */
    const annual = Math.max(0.002, Math.min(0.14, eraDepositRates(S.country, S.year).cd1Yr * 0.75));
    paid.remaining += Math.round(paid.remaining * annual / 12);
    if (paid.indexedYear == null) paid.indexedYear = S.year;
    else if (S.month === 1 && paid.indexedYear < S.year) {
      const ratio = eraLocalCost(10000, S.country, S.year) / eraLocalCost(10000, S.country, paid.indexedYear);
      paid.monthlyTopUp = Math.max(1, Math.round((Number(paid.monthlyTopUp) || 0) * ratio));
      paid.indexedYear = S.year;
    }
  }
  const beside = Math.max(0, Number(paid.annuityBeside) || 0);
  const drawCap = Math.max(0, (Number(paid.monthlyTopUp) || 0) - beside);
  const draw = Math.min(Math.max(0, paid.remaining), drawCap);
  paid.remaining -= draw;
  if (isNewDrawdown) {
    const monthsLeft = drawCap > 0 ? Math.floor(paid.remaining / drawCap) : 0;
    if (paid.remaining > 0 && monthsLeft <= 24 && !paid.lowWarned) {
      paid.lowWarned = true;
      recordJournal(S, `Your pension drawdown pot has about ${monthsLeft} month${monthsLeft === 1 ? '' : 's'} of payments left at ${formatMoney(drawCap, S.country)} a month. After that only the state pension remains, unless you convert what is left to an annuity or release equity from your home.`, 'money');
    }
    if (draw > 0 && paid.remaining <= 0 && !paid.exhaustedNoted) {
      paid.exhaustedNoted = true;
      recordJournal(S, `Your pension drawdown pot is now spent. The ${formatMoney(draw, S.country)} top-up ends; from next month your pension is the state pension alone.`, 'money');
    }
  }
  return draw + beside;
}

/* What next month's private income will be, without charging it —
   the preview twin of settlePaidOutMonth (no growth, no indexation
   applied to a quote; January indexation is named, not pre-paid). */
export function paidOutPreviewMonthly(S, paid) {
  if (!paid) return 0;
  if (isAnnuityMode(paid.mode)) {
    return Math.max(0, Math.round(Number(paid.annuityMonthly ?? paid.monthlyTopUp) || 0));
  }
  const remaining = paid.remaining ?? Math.max(0,
    (paid.pot || 0) - Math.max(0, (S.year - (paid.year || S.year)) * 12 + S.month - (paid.month || S.month)) * (paid.monthlyTopUp || 0));
  const beside = Math.max(0, Number(paid.annuityBeside) || 0);
  return Math.min(Math.max(0, remaining), Math.max(0, (Number(paid.monthlyTopUp) || 0) - beside)) + beside;
}

/* ------------------------------------------------------------------ */
/* Equity release / reverse mortgage, modelled. Age 55+, no monthly
   payment required: the debt rolls up at a modelled rate above
   deposit rates, fees are charged up front and named, the
   loan-to-value cap rises with age, and the balance is capped at the
   property's value (no-negative-equity, modelled) so it can eat the
   property but never more than the property.
   Weak24-C: before this slice the retirement card offered release
   only on the home lived in, a unit inside a building was refused as
   "not yours", and a second property borrowed at the same terms as
   the main home with no words saying so (measured). Now a second or
   investment property, including one flat or shop unit in a building
   you own, can release equity on worse modelled terms than the home
   you live in: a loan-to-value cap 10 points lower, a rate 1 point
   higher, and higher fees, because the lender has no owner-occupier
   in place. A whole building still cannot release as one property;
   release against a named unit. The debt sits on the property or
   unit record, so net worth, the sale quote and the estate all read
   the same balance. */
export function isCurrentHomeProperty(S, prop) {
  if (!prop) return false;
  return prop.id === S?.housing?.currentHomeId || prop.id === S?.housing?.currentHomeUnitId
    || !!prop.ownerOccupied;
}
export function findEquityProperty(S, propId) {
  for (const prop of S?.housing?.properties || []) {
    if (!prop) continue;
    if (prop.id === propId) return { prop, parent: null };
    for (const unit of prop.units || []) {
      if (unit && unit.id === propId) return { prop: unit, parent: prop };
    }
  }
  return null;
}
export function equityReleaseQuote(S, prop, amount = null) {
  const age = Number(S?.player?.age) || 0;
  const value = Math.max(0, Math.round(Number(prop?.valueInPlayerMoney) || 0));
  const existing = Math.max(0, Math.round(Number(prop?.equityRelease?.balance) || 0));
  const instalmentDebt = Math.max(0, Math.round(Number(prop?.installmentRemaining) || 0));
  const currentHome = isCurrentHomeProperty(S, prop);
  const homeLtv = Math.min(0.50, 0.20 + Math.max(0, age - 55) * 0.01);
  const maxLtv = Math.round((currentHome ? homeLtv : Math.max(0.10, homeLtv - 0.10)) * 10000) / 10000;
  const maxBorrow = Math.max(0, Math.floor(value * maxLtv) - existing - instalmentDebt);
  const rate = Math.min(0.20, Math.max(0.03,
    eraDepositRates(S.country, S.year).cd1Yr + 0.03 + (currentHome ? 0 : 0.01)));
  const want = amount == null ? maxBorrow : Math.max(0, Math.round(Number(amount) || 0));
  const fees = want > 0
    ? Math.round(want * (currentHome ? 0.015 : 0.02)) + Math.round(eraUsdCost(1500, S.country, S.year)) : 0;
  const rented = !!(prop?.landlord?.tenant || prop?.rentedOut);
  return {
    eligible: age >= 55 && value > 0 && maxBorrow > 0, age, value, existing, maxLtv, maxBorrow,
    amount: want, fees, cashLanded: Math.max(0, want - fees), annualRate: rate, basis: 'modelled',
    occupancy: currentHome ? 'current_home' : 'second_or_investment', currentHome, rented,
    basisLabel: currentHome
      ? 'Modelled equity release on the home you live in: no monthly payment, the debt rolls up with interest and is repaid from the home when it is sold or you die. The balance is capped at the home value (modelled no-negative-equity).'
      : `Modelled equity release on a second or investment property: a lower loan-to-value cap, a higher rate and higher fees than the home you live in, no monthly payment, and the debt rolls up and is repaid from this property when it is sold or you die, capped at its value (modelled no-negative-equity).${rented ? ' The tenant and lease are unaffected; the debt is yours, not theirs.' : ''}`,
    reason: age < 55 ? 'Equity release opens at 55 (modelled).'
      : value <= 0 ? 'That property has no recorded value to borrow against.'
      : maxBorrow <= 0 ? `There is no equity headroom left in that ${currentHome ? 'home' : 'property'} at your age (modelled loan-to-value cap).` : null,
  };
}

export function takeEquityRelease(S, propId, amount = null) {
  const found = findEquityProperty(S, propId);
  if (!found) return { ok: false, msg: 'That property is not yours.' };
  const { prop, parent } = found;
  if (prop.units?.length) return { ok: false, msg: 'Equity release is against one property, not a whole building of flats. Release against a named flat or shop unit in the building, or sell the building.' };
  const q = equityReleaseQuote(S, prop, amount);
  if (!q.eligible) return { ok: false, msg: q.reason };
  if (q.amount <= 0 || q.amount > q.maxBorrow) {
    return { ok: false, msg: `You can release up to ${formatMoney(q.maxBorrow, S.country)} from ${prop.name} at age ${q.age} (modelled ${Math.round(q.maxLtv * 100)}% loan-to-value cap${q.currentHome ? '' : ' for a second or investment property'}). Nothing was borrowed.` };
  }
  prop.equityRelease = {
    balance: q.existing + q.amount, annualRate: q.annualRate,
    startedYear: prop.equityRelease?.startedYear || S.year,
    startedMonth: prop.equityRelease?.startedMonth || S.month,
    totalReleased: (Number(prop.equityRelease?.totalReleased) || 0) + q.amount,
    totalFees: (Number(prop.equityRelease?.totalFees) || 0) + q.fees,
    occupancy: q.occupancy, parentId: parent?.id || prop.equityRelease?.parentId || null,
    basis: 'modelled',
  };
  walletMove(S, q.cashLanded, `Equity released from ${prop.name}, after ${formatMoney(q.fees, S.country)} fees (modelled)`, 'housing');
  recordJournal(S, `You released ${formatMoney(q.amount, S.country)} of equity from ${prop.name}${q.currentHome ? ', the home you live in' : ', a second or investment property'}: ${formatMoney(q.cashLanded, S.country)} landed after ${formatMoney(q.fees, S.country)} fees. No monthly payment is due; the debt of ${formatMoney(prop.equityRelease.balance, S.country)} rolls up at about ${(q.annualRate * 100).toFixed(1)}% a year (modelled) and is repaid from ${prop.name} when it is sold or you die, capped at its value (modelled no-negative-equity).${q.rented ? ' The tenant and lease are unaffected.' : ''}`, 'housing');
  return { ok: true, msg: `${formatMoney(q.cashLanded, S.country)} landed. The rolled-up debt is ${formatMoney(prop.equityRelease.balance, S.country)} at about ${(q.annualRate * 100).toFixed(1)}% a year (modelled), repaid from ${prop.name} at sale or death, capped at its value.` };
}

/* Monthly roll-up, properties and their units alike. Called from the
   pension settlement so it runs every month the household settles,
   retired or not. The no-negative-equity cap is each property's own
   value. */
export function tickEquityReleaseMonthly(S) {
  const all = [];
  for (const prop of S?.housing?.properties || []) {
    if (!prop) continue;
    all.push(prop);
    for (const unit of prop.units || []) if (unit) all.push(unit);
  }
  for (const prop of all) {
    const er = prop?.equityRelease;
    if (!er || !(Number(er.balance) > 0)) continue;
    const rate = Math.min(0.20, Math.max(0, Number(er.annualRate) || 0));
    const cap = Math.max(0, Math.round(Number(prop.valueInPlayerMoney) || 0));
    er.balance = Math.min(cap || Infinity, Math.round(er.balance * (1 + rate / 12)));
  }
}
/* Total rolled-up equity-release debt across every property and
   unit: the one figure net worth, sale and estate must agree on. */
export function equityReleaseDebtTotal(S) {
  let total = 0;
  for (const prop of S?.housing?.properties || []) {
    if (!prop) continue;
    total += Math.max(0, Math.round(Number(prop.equityRelease?.balance) || 0));
    for (const unit of prop.units || []) {
      total += Math.max(0, Math.round(Number(unit?.equityRelease?.balance) || 0));
    }
  }
  return total;
}

/* Long-term-care funding arithmetic: what care costs against what
   actually arrives, and how long the liquid money covers the gap.
   Pure quote — choosing care stays with oldAgeCareQuote/choose. */
export function careFundingQuote(S, careMonthly) {
  const pension = Math.max(0, Math.round(Number(S?.career?.monthlyPension) || 0));
  const tax = pension > 0
    ? Math.round(computeMonthlyNetPay(pension, S.country, S.year, isPensionCitizen(S), null, { profitTax: true }).incomeTax) : 0;
  const pensionNet = pension - tax;
  const liquid = Math.max(0, Math.round(Number(S?.money?.cash) || 0))
    + Math.max(0, Math.round(Number(S?.money?.savings) || 0));
  const drawdownLeft = Math.max(0, Math.round(Number(S?.career?.market?.pension?.paidOut?.remaining) || 0));
  const care = Math.max(0, Math.round(Number(careMonthly) || 0));
  const shortfall = Math.max(0, care - pensionNet);
  const coverMonths = shortfall > 0 ? Math.floor((liquid + drawdownLeft) / shortfall) : null;
  return { careMonthly: care, pensionGross: pension, pensionNet, liquid, drawdownLeft, shortfall, coverMonths, basis: 'modelled',
    words: care <= 0 ? 'No care cost to fund.'
      : shortfall <= 0 ? `Your pension after tax (${formatMoney(pensionNet, S.country)} a month) covers this care (${formatMoney(care, S.country)} a month), modelled.`
      : `Care at ${formatMoney(care, S.country)} a month leaves a ${formatMoney(shortfall, S.country)} monthly shortfall against your pension after tax (${formatMoney(pensionNet, S.country)}). Cash, savings and any drawdown balance cover about ${coverMonths} month${coverMonths === 1 ? '' : 's'} of that gap (modelled); after that the choices are family help, downsizing, or releasing equity from your home.` };
}

/* The decision blocks for the retirement card (jobCards owns the
   card shell and the pension line; this owns the choices and their
   printed figures, which are the quotes that charge). */
export function retirementDecisionsHtml(S, esc, early) {
  const pen = S.career.market?.pension;
  const potQ = potChoiceQuote(S);
  const spouse = annuitySurvivor(S);
  const modes = ['drawdown', 'annuity_level', 'annuity_indexed',
    ...(spouse ? ['annuity_level_survivor', 'annuity_indexed_survivor'] : []), 'lump25_drawdown'];
  const modeLabel = { drawdown: 'Drawdown', annuity_level: 'Level annuity (your life only)',
    annuity_indexed: 'Indexed annuity (your life only)',
    annuity_level_survivor: 'Level survivor annuity', annuity_indexed_survivor: 'Indexed survivor annuity',
    lump25_drawdown: 'Tax-free quarter + drawdown' };
  const potChoices = potQ.pot > 0 && !isAnnuityMode(pen?.paidOut?.mode)
    ? `<div style="margin-top:8px"><strong>Your pension pot: ${esc(formatMoney(potQ.pot, S.country))}</strong> <span class="muted">${esc(potQ.basisLabel)}${spouse ? '' : ' A survivor annuity, paying a modelled 50% to a spouse after your death, needs a living spouse to name and cannot be bought now.'}</span>`
      + modes.map(mode => {
          const q = potQ[mode];
          const chosen = (pen?.payoutChoice || pen?.paidOut?.mode || 'drawdown') === mode;
          return `<div style="margin-top:6px"><button class="btn btn-sm" data-action="pot-payout-choice" data-mode="${mode}" ${chosen ? 'disabled' : ''}>${modeLabel[mode]}: ${esc(formatMoney(q.monthly, S.country))}/mo${q.survivorMonthly ? `, then ${esc(formatMoney(q.survivorMonthly, S.country))}/mo to ${esc(q.survivorName)}` : ''}${q.lump ? ` + ${esc(formatMoney(q.lump, S.country))} cash` : ''}${chosen ? ' (chosen)' : ''}</button> <span class="muted">${esc(q.words)}</span></div>`;
        }).join('') + '</div>'
    : isAnnuityMode(pen?.paidOut?.mode) && pen.paidOut.survivorMonthly
    ? `<div style="margin-top:8px"><span class="muted">Survivor annuity on record: ${esc(formatMoney(pen.paidOut.annuityMonthly ?? pen.paidOut.monthlyTopUp, S.country))} a month for your life, then ${esc(formatMoney(pen.paidOut.survivorMonthly, S.country))} a month to ${esc(pen.paidOut.survivorName || 'your spouse')} for their life if they outlive you (modelled). It cannot be undone or changed.</span></div>` : '';
  /* Every property that can release, home lived in first, then second
     and investment properties and named units in a building. */
  const releasable = [];
  for (const prop of S.housing?.properties || []) {
    if (!prop) continue;
    if (prop.units?.length) { for (const u of prop.units) if (u) releasable.push(u); }
    else releasable.push(prop);
  }
  releasable.sort((a, b) => Number(isCurrentHomeProperty(S, b)) - Number(isCurrentHomeProperty(S, a)));
  const equityHtml = releasable.map(prop => {
    const eq = equityReleaseQuote(S, prop);
    if (eq.eligible) {
      return `<div style="margin-top:8px"><strong>Equity in ${esc(prop.name)}${eq.currentHome ? ' (the home you live in)' : ' (second or investment property)'}</strong> <span class="muted">You can release up to ${esc(formatMoney(eq.maxBorrow, S.country))} (modelled ${Math.round(eq.maxLtv * 100)}% loan-to-value cap, age ${eq.age}). ${esc(eq.basisLabel)} Fees on the full amount: ${esc(formatMoney(eq.fees, S.country))}; cash landed ${esc(formatMoney(eq.cashLanded, S.country))}; debt rolls up at about ${(eq.annualRate * 100).toFixed(1)}% a year.${eq.existing > 0 ? ` Existing equity-release debt: ${esc(formatMoney(eq.existing, S.country))}.` : ''}</span> <button class="btn btn-sm" data-action="equity-release" data-pid="${esc(prop.id)}">Release ${esc(formatMoney(eq.maxBorrow, S.country))} from ${esc(prop.name)}</button></div>`;
    }
    if (eq.existing > 0) {
      return `<div style="margin-top:8px"><span class="muted">Equity-release debt on ${esc(prop.name)}${eq.currentHome ? ' (the home you live in)' : ' (second or investment property)'}: ${esc(formatMoney(eq.existing, S.country))}, rolling up and repaid from that property at sale or death, capped at its value (modelled no-negative-equity).</span></div>`;
    }
    return '';
  }).join('');
  const careHtml = S.oldAgeCare?.monthly > 0
    ? `<div style="margin-top:8px"><span class="muted">${esc(careFundingQuote(S, S.oldAgeCare.monthly).words)}</span></div>` : '';
  const earlyHtml = early?.eligible
    ? `<p>${esc(early.words)}</p><button class="btn" data-action="retire-early">Retire early at ${S.player.age}</button>` : '';
  return earlyHtml + potChoices + equityHtml + careHtml;
}
