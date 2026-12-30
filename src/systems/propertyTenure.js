/* Weak30-D — property tenure & building charges: ONE owner for the
 * tenure truth, the service-charge budget, major works, disputes and
 * neighbour friction behind a flat in a shared building.
 *
 * The monthly service charge itself stays where it always was
 * (economyEngine settles the catalogue figure once a month); this
 * module reads that same figure and breaks it into budget lines, so
 * the lines sum to the charge and nothing is billed twice. The
 * reserve-fund line accrues out of the charge already paid. Ground
 * rent and major-works instalments are the only new money, each
 * quoted before it is charged, and each lands in building arrears
 * instead of being taken when cash cannot cover it.
 *
 * Every figure is MODELLED and labelled so wherever it is printed.
 * Outcomes (a vote, a dispute, a noisy neighbour) use a hash of the
 * property and the date, never the life's seeded stream, so adding
 * this system does not move any other roll in a saved life. */
import { recordJournal, recordJournalCapped, walletMove } from '../core/schema.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import { propertyValueLocal, setPropertyValueLocal } from './propertyValue.js';
import {
  TENURE_COUNTRY, tenureProfile, ensureTenureRecord, leaseYearsLeft,
  leaseValueFactor, isSharedBuilding
} from '../data/propertyTenureData.js';

export { TENURE_COUNTRY };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const yearsWord = n => `${n} year${n === 1 ? '' : 's'}`;
const flatsWord = n => `${n} flat${n === 1 ? '' : 's'}`;
const monthIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);

/* Stamp the record with the ground rent priced in the lease-start
   year's money (modelled), so an old lease keeps its old rent. */
export function ensureTenure(S, prop, opts = {}) {
  if (!prop || typeof prop !== 'object') return null;
  const country = prop.country || S.country;
  const profile = tenureProfile(country);
  const startYear = Math.round(Number(prop.purchaseYear) || Number(S.year) || 2026);
  return ensureTenureRecord(prop, S.year, {
    ...opts, country,
    groundRentAnnualNative: eraLocalCost(profile.groundRent2026, country, startYear)
  });
}
export function findTenureProp(S, propId) {
  for (const p of S.housing?.properties || []) {
    if (p.id === propId) return p;
    const u = (p.units || []).find(x => x.id === propId);
    if (u) return u;
  }
  return null;
}
const shareUnits = prop => Math.max(1, prop.units?.length || 1);
function feeLocal(S, prop, fee2026) {
  const country = prop.country || S.country;
  return round(convertCurrency(eraLocalCost(fee2026, country, S.year), country, S.country, S.year));
}
export function groundRentMonthlyLocal(S, prop) {
  const t = ensureTenure(S, prop);
  if (!t || !(Number(t.groundRentAnnualNative) > 0)) return 0;
  const country = prop.country || S.country;
  return round(convertCurrency(Number(t.groundRentAnnualNative), country, S.country, S.year) / 12);
}
export function groundRentAnnualLocal(S, prop) {
  return groundRentMonthlyLocal(S, prop) * 12;
}

/* The tenure truth in plain words, one fact once. */
export function tenureWords(S, prop) {
  const t = ensureTenure(S, prop);
  if (!t) return '';
  const profile = tenureProfile(prop.country || S.country);
  if (t.kind === 'leasehold') {
    const left = leaseYearsLeft(prop, S.year);
    const factor = leaseValueFactor(left);
    const ground = groundRentAnnualLocal(S, prop);
    return `${prop.name} is a ${t.label} (modelled): ${yearsWord(left)} left on the lease, so it is worth ${Math.round(factor * 100)}% of the same home with a long lease${ground > 0 ? `, and ground rent is ${money(S, ground)} a year` : ', and ground rent is a peppercorn (nothing to pay)'}.`;
  }
  if (t.kind === 'commonhold') {
    return `${prop.name} is held as a ${t.label}: no lease runs down and no ground rent is paid.`;
  }
  if (!t.shared) {
    return `${prop.name} is a ${t.label} (modelled): no lease runs down, no ground rent, and no building charges.`;
  }
  return `${prop.name} is a ${t.label} (modelled): there is no leasehold here, so no lease runs down and no ground rent is paid; the ${t.assoc} sets the building charges for ${flatsWord(t.buildingUnits)}.`;
}

/* A lender's lease floor (modelled): at least the country floor, and
   30 years past the mortgage term. The refusal names both numbers. */
export function mortgageLeaseQuote(S, prop, termYears = 15) {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  if (!t || t.kind !== 'leasehold') {
    return { ok: true, leasehold: false, modelled: true,
      words: `No lease stands against a mortgage on ${prop.name}: it is not leasehold (modelled).` };
  }
  const left = leaseYearsLeft(prop, S.year);
  const floor = Math.max(profile.mortgageFloorYears, Math.round(termYears) + 30);
  const ok = left >= floor;
  return { ok, leasehold: true, yearsLeft: left, floorYears: floor, termYears: Math.round(termYears), modelled: true,
    words: ok
      ? `A ${Math.round(termYears)}-year mortgage passes the modelled lease floor on ${prop.name}: ${yearsWord(left)} left, and lenders want at least ${yearsWord(floor)}.`
      : `The bank refused a mortgage on ${prop.name}: only ${yearsWord(left)} are left on the lease, and lenders want at least ${yearsWord(floor)} (modelled floor: 30 years past the mortgage term). Extend the lease first.` };
}

/* Lease extension premium, formula named (modelled): half the value
   the extension adds when under 80 years are left (the marriage
   value share), plus 10 years of ground rent, plus legal fees.
   Before the statutory right existed the same premium is negotiated
   at a modelled 1.5 times. Quote and charge are this one figure. */
export function leaseExtensionQuote(S, prop) {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  if (!t || t.kind !== 'leasehold') {
    return { ok: false, modelled: true,
      words: `No lease to extend on ${prop.name}: it is not leasehold (modelled).` };
  }
  if (num(t.arrearsLocal) > 0) {
    return { ok: false, modelled: true, arrearsLocal: round(t.arrearsLocal),
      words: `The lease on ${prop.name} cannot be extended while ${money(S, t.arrearsLocal)} of building arrears stands. Clear the arrears first.` };
  }
  const left = leaseYearsLeft(prop, S.year);
  const ext = profile.extensionYears;
  const valueLocal = propertyValueLocal(S, prop);
  const factorNow = leaseValueFactor(left);
  const factorAfter = leaseValueFactor(left + ext);
  const fullValueLocal = factorNow > 0 ? round(valueLocal / factorNow) : valueLocal;
  const upliftLocal = round(fullValueLocal * (factorAfter - factorNow));
  const marriageLocal = left < 80 ? round(upliftLocal * 0.5) : 0;
  const groundCapLocal = groundRentAnnualLocal(S, prop) * 10;
  const legalLocal = feeLocal(S, prop, profile.disputeFee2026);
  const statutoryFrom = (prop.country || S.country) === 'gbr' ? 1993 : 0;
  const negotiated = statutoryFrom > 0 && S.year < statutoryFrom;
  const premiumLocal = round((marriageLocal + groundCapLocal + legalLocal) * (negotiated ? 1.5 : 1));
  const words = `Extending the lease on ${prop.name} by ${yearsWord(ext)} costs ${money(S, premiumLocal)} (modelled premium: ${money(S, marriageLocal)} marriage value share${left < 80 ? ', half the value the extension adds with under 80 years left' : ', none with 80 years or more left'} plus ${money(S, groundCapLocal)} for 10 years of ground rent plus ${money(S, legalLocal)} legal fees${negotiated ? `, at 1.5 times because no statutory right exists here in ${S.year} and it must be negotiated` : ''}). The lease would run to ${t.leaseEndYear + ext} and ground rent would end.`;
  return { ok: true, yearsLeft: left, extensionYears: ext, valueLocal, fullValueLocal,
    upliftLocal, marriageLocal, groundCapLocal, legalLocal, negotiated,
    premiumLocal, newLeaseEndYear: t.leaseEndYear + ext, modelled: true, words };
}
export function extendLease(S, prop) {
  const q = leaseExtensionQuote(S, prop);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.premiumLocal) {
    return { ok: false, quote: q,
      msg: `Extending the lease on ${prop.name} costs ${money(S, q.premiumLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
  }
  walletMove(S, -q.premiumLocal, `Lease extension premium, ${prop.name} (modelled)`, 'housing');
  const t = prop.tenure;
  t.leaseEndYear = q.newLeaseEndYear;
  t.groundRentAnnualNative = 0;
  t.warnedLeaseYears = 0;
  setPropertyValueLocal(S, prop);
  const msg = `Extended the lease on ${prop.name} by ${yearsWord(q.extensionYears)} for ${money(S, q.premiumLocal)} (modelled premium). The lease now runs to ${q.newLeaseEndYear}, ground rent has ended, and the home is worth ${money(S, prop.valueInPlayerMoney)}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}

/* Buying the freehold share (enfranchisement) where that is real:
   England and Wales flats. Everywhere else the words say so. */
export function enfranchisementQuote(S, prop) {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  if (!t || t.kind !== 'leasehold' || !profile.enfranchise) {
    return { ok: false, modelled: true,
      words: `There is no freehold share to buy on ${prop.name} (modelled): ${t?.kind === 'leasehold' ? 'collective enfranchisement is not a route here' : 'it is not leasehold'}.` };
  }
  if (num(t.arrearsLocal) > 0) {
    return { ok: false, modelled: true, arrearsLocal: round(t.arrearsLocal),
      words: `The freehold share of ${prop.name} cannot be bought while ${money(S, t.arrearsLocal)} of building arrears stands. Clear the arrears first.` };
  }
  const left = leaseYearsLeft(prop, S.year);
  const valueLocal = propertyValueLocal(S, prop);
  const factorNow = leaseValueFactor(left);
  const fullValueLocal = factorNow > 0 ? round(valueLocal / factorNow) : valueLocal;
  const upliftLocal = round(fullValueLocal * (1 - factorNow));
  const marriageLocal = left < 80 ? round(upliftLocal * 0.5) : 0;
  const groundCapLocal = groundRentAnnualLocal(S, prop) * 10;
  const legalLocal = feeLocal(S, prop, profile.disputeFee2026);
  const premiumLocal = marriageLocal + groundCapLocal + legalLocal;
  const words = `Buying the freehold share for ${prop.name} costs ${money(S, premiumLocal)} (modelled: ${money(S, marriageLocal)} marriage value share plus ${money(S, groundCapLocal)} for 10 years of ground rent plus ${money(S, legalLocal)} legal fees). Your flat is 1 flat of ${flatsWord(t.buildingUnits)}; after it, no lease runs down and no ground rent is paid.`;
  return { ok: true, yearsLeft: left, valueLocal, fullValueLocal, upliftLocal,
    marriageLocal, groundCapLocal, legalLocal, premiumLocal, modelled: true, words };
}
export function buyFreeholdShare(S, prop) {
  const q = enfranchisementQuote(S, prop);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.premiumLocal) {
    return { ok: false, quote: q,
      msg: `The freehold share of ${prop.name} costs ${money(S, q.premiumLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
  }
  walletMove(S, -q.premiumLocal, `Freehold share purchase, ${prop.name} (modelled)`, 'housing');
  const t = prop.tenure;
  t.kind = 'commonhold';
  t.label = 'share of freehold (commonhold-style, modelled)';
  t.leaseEndYear = null;
  t.groundRentAnnualNative = 0;
  setPropertyValueLocal(S, prop);
  const msg = `Bought the freehold share for ${prop.name} for ${money(S, q.premiumLocal)} (modelled). No lease runs down now, no ground rent is paid, and the home is worth ${money(S, prop.valueInPlayerMoney)}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}

/* The service-charge budget: the same monthly figure the settlement
   already charges, split into named lines that sum to it exactly.
   The reserve line is part of the charge, never a second charge. */
export function serviceBudgetQuote(S, prop, monthlyLocal = null) {
  const t = ensureTenure(S, prop);
  const monthly = round(monthlyLocal != null ? monthlyLocal : num(t?.lastServiceMonthlyLocal));
  if (!t || !t.shared || monthly <= 0) {
    return { ok: false, monthlyLocal: monthly, lines: [], modelled: true,
      words: `No building service charge stands on ${prop.name} (modelled).` };
  }
  const country = prop.country || S.country;
  const hasLift = (prop.elevators?.length || 0) > 0 || t.buildingUnits >= 20;
  const guardHeavy = ['egy', 'sau', 'uae', 'ind', 'bra', 'tur'].includes(country);
  const shares = [
    ['lift', hasLift ? `Lift (${prop.elevators?.length || 1} lift${(prop.elevators?.length || 1) === 1 ? '' : 's'})` : null, hasLift ? 0.22 : 0],
    ['guard', 'Guard and door staff', guardHeavy ? 0.30 : 0.18],
    ['cleaning', 'Cleaning of shared areas', 0.18],
    ['insurance', 'Building insurance', 0.12],
    ['reserve', 'Reserve fund for major works', 0.12]
  ].filter(([, label, share]) => label && share > 0);
  const namedShare = shares.reduce((n, [, , s]) => n + s, 0);
  shares.push(['management', 'Management and shared utilities', Math.max(0, 1 - namedShare)]);
  /* Largest-remainder allocation: the lines sum to the charge. */
  const raw = shares.map(([id, label, share]) => ({ id, label, share, exact: monthly * share }));
  let assigned = 0;
  for (const line of raw) { line.monthlyLocal = Math.floor(line.exact); assigned += line.monthlyLocal; }
  raw.sort((a, b) => (b.exact - b.monthlyLocal) - (a.exact - a.monthlyLocal));
  for (let i = 0; assigned < monthly; i = (i + 1) % raw.length) { raw[i].monthlyLocal += 1; assigned += 1; }
  const order = ['lift', 'guard', 'cleaning', 'insurance', 'reserve', 'management'];
  const lines = raw.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    .map(l => ({ id: l.id, label: l.label, monthlyLocal: l.monthlyLocal, annualLocal: l.monthlyLocal * 12 }));
  const annualLocal = monthly * 12;
  const words = `Building charges on ${prop.name} are ${money(S, monthly)} a month, ${money(S, annualLocal)} a year (modelled budget): ${lines.map(l => `${l.label.toLowerCase()} ${money(S, l.annualLocal)} a year`).join(', ')}. The reserve fund holds ${money(S, t.reserveLocal)}.`;
  return { ok: true, monthlyLocal: monthly, annualLocal, lines,
    reserveLocal: round(t.reserveLocal), modelled: true, words };
}

/* Major works: a modelled share of one flat's value per flat, so
   your share is exact — per-flat share times the flats you own,
   less what the reserve fund already holds for you. */
export const MAJOR_WORKS = {
  lift: { label: 'Lift replacement', pctOfFlatValue: 0.04 },
  facade: { label: 'Facade repair', pctOfFlatValue: 0.03 },
  roof: { label: 'Roof renewal', pctOfFlatValue: 0.025 },
  lobby: { label: 'Lobby and shared areas renewal', pctOfFlatValue: 0.015 }
};
export function majorWorksQuote(S, prop, kind = 'lift') {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  const work = MAJOR_WORKS[kind] || MAJOR_WORKS.lift;
  if (!t || !t.shared) {
    return { ok: false, kind, modelled: true,
      words: `No shared building stands behind ${prop.name}, so there is no major-works levy (modelled).` };
  }
  if (S.year < profile.assocFrom) {
    return { ok: false, kind, modelled: true,
      words: `No ${profile.assoc} exists here in ${S.year} (modelled: from ${profile.assocFrom}), so no owners vote or major-works levy can be called on ${prop.name}.` };
  }
  const owned = shareUnits(prop);
  const valueLocal = propertyValueLocal(S, prop);
  const perFlatShareLocal = round((valueLocal / owned) * work.pctOfFlatValue);
  const totalLocal = perFlatShareLocal * t.buildingUnits;
  const yourGrossLocal = perFlatShareLocal * owned;
  const reserveUsedLocal = Math.min(round(t.reserveLocal), yourGrossLocal);
  const yourShareLocal = yourGrossLocal - reserveUsedLocal;
  const words = `${work.label} at ${prop.name} costs ${money(S, totalLocal)} for the building (modelled). Your share is ${flatsWord(owned)} of ${flatsWord(t.buildingUnits)}: ${money(S, yourGrossLocal)}${reserveUsedLocal > 0 ? ` less ${money(S, reserveUsedLocal)} from the reserve fund, so ${money(S, yourShareLocal)} to pay` : `, so ${money(S, yourShareLocal)} to pay`}, with 2 months notice before work starts. Pay it at once or over 12 monthly instalments.`;
  return { ok: true, kind, label: work.label, totalLocal, perFlatShareLocal,
    buildingUnits: t.buildingUnits, ownedUnits: owned, yourGrossLocal,
    reserveUsedLocal, yourShareLocal, noticeMonths: 2, modelled: true, words };
}

/* The owners vote. Other owners' support is modelled from the
   building and the year; your vote weighs your share of the flats.
   A passed vote raises the levy with its notice period; a failed
   vote defers the work and says so. */
export function associationVote(S, prop, kind = 'lift', playerYes = true) {
  const t = ensureTenure(S, prop);
  const q = majorWorksQuote(S, prop, kind);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if (t.levy) {
    return { ok: false, quote: q,
      msg: `A major-works levy already stands on ${prop.name}: ${t.levy.label}, ${money(S, t.levy.yourShareLocal)} your share. Settle it before another vote.` };
  }
  if (t.lastVote && t.lastVote.kind === kind && t.lastVote.year === S.year) {
    return { ok: false, quote: q,
      msg: `The ${t.assoc} already voted on ${q.label.toLowerCase()} at ${prop.name} in ${S.year}. The next vote is next year (modelled).` };
  }
  const supportPct = 40 + (hashSeed(`${prop.id}:vote:${kind}:${S.year}`) % 45);
  const weight = q.ownedUnits / q.buildingUnits;
  const totalSupportPct = Math.round(supportPct * (1 - weight) + (playerYes ? weight * 100 : 0));
  const passed = totalSupportPct > 50;
  t.lastVote = { kind, year: S.year, supportPct: totalSupportPct, passed };
  if (!passed) {
    const msg = `The ${t.assoc} voted on ${q.label.toLowerCase()} at ${prop.name}: ${totalSupportPct}% in favour, so it did not pass (modelled vote; you voted ${playerYes ? 'yes' : 'no'}). The work is put off and no levy is charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, passed, supportPct: totalSupportPct, msg, quote: q };
  }
  t.reserveLocal = Math.max(0, round(t.reserveLocal) - q.reserveUsedLocal);
  t.levy = { kind, label: q.label, totalLocal: q.totalLocal,
    yourShareLocal: q.yourShareLocal, reserveUsedLocal: q.reserveUsedLocal,
    noticeUntilIdx: monthIdx(S) + q.noticeMonths,
    instalmentsLeft: 0, monthlyLocal: 0, dueIdx: 0, paidLocal: 0,
    createdYear: S.year, modelled: true };
  const msg = `The ${t.assoc} voted on ${q.label.toLowerCase()} at ${prop.name}: ${totalSupportPct}% in favour, so it passed (modelled vote; you voted ${playerYes ? 'yes' : 'no'}). ${q.words}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, passed, supportPct: totalSupportPct, msg, quote: q, levy: t.levy };
}

/* Pay the levy at once, or spread the exact share over 12 monthly
   instalments (the last one carries the remainder). */
export function payLevy(S, prop, mode = 'now') {
  const t = ensureTenure(S, prop);
  const levy = t?.levy;
  if (!levy) return { ok: false, msg: `No major-works levy stands on ${prop.name}.` };
  if (levy.instalmentsLeft > 0) {
    return { ok: false, msg: `The ${levy.label.toLowerCase()} levy on ${prop.name} is already spread over instalments: ${levy.instalmentsLeft} monthly instalment${levy.instalmentsLeft === 1 ? '' : 's'} of ${money(S, levy.monthlyLocal)} left (modelled).` };
  }
  if (mode === 'instalments') {
    levy.monthlyLocal = Math.ceil(levy.yourShareLocal / 12);
    levy.instalmentsLeft = 12;
    levy.dueIdx = monthIdx(S) + 1;
    const lastLocal = levy.yourShareLocal - levy.monthlyLocal * 11;
    const msg = `The ${levy.label.toLowerCase()} levy on ${prop.name} is spread over 12 monthly instalments (modelled): 11 instalments of ${money(S, levy.monthlyLocal)} and a last instalment of ${money(S, lastLocal)}, ${money(S, levy.yourShareLocal)} in all. The first falls due next month.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, levy };
  }
  if ((Number(S.money.cash) || 0) < levy.yourShareLocal) {
    return { ok: false, msg: `Your share of the ${levy.label.toLowerCase()} levy on ${prop.name} is ${money(S, levy.yourShareLocal)} and you hold ${money(S, S.money.cash)} in cash. Spread it over 12 monthly instalments instead. Nothing was charged.` };
  }
  walletMove(S, -levy.yourShareLocal, `Major works levy, ${levy.label}, ${prop.name} (modelled)`, 'housing');
  const msg = `Paid your ${money(S, levy.yourShareLocal)} share of the ${levy.label.toLowerCase()} levy on ${prop.name} at once (modelled).`;
  t.levy = null;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* Disputing the service charge: a modelled tribunal or court fee,
   one dispute a year, and a modelled chance the audit finds an
   overcharge worth 15% of a year's charge, fee returned. */
export function disputeQuote(S, prop) {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  const annualLocal = round(num(t?.lastServiceMonthlyLocal)) * 12;
  const beforeAssoc = S.year < profile.assocFrom;
  const fee = round(feeLocal(S, prop, profile.disputeFee2026) * (beforeAssoc ? 1.5 : 1));
  const forum = beforeAssoc ? 'court' : profile.tribunal;
  if (!t || !t.shared || annualLocal <= 0) {
    return { ok: false, feeLocal: fee, forum, modelled: true,
      words: `No building service charge stands on ${prop.name} to dispute (modelled).` };
  }
  if (t.lastDisputeYear === S.year) {
    return { ok: false, feeLocal: fee, forum, modelled: true,
      words: `You already disputed the building charges on ${prop.name} in ${S.year}. The next dispute is next year (modelled).` };
  }
  const words = `Disputing the building charges on ${prop.name} at the ${forum} costs ${money(S, fee)} (modelled fee). If the audit finds an overcharge, 15% of a year's charge (${money(S, round(annualLocal * 0.15))}) comes back and the fee is returned; if not, the charge stands and the fee is lost.`;
  return { ok: true, feeLocal: fee, forum, annualLocal,
    refundIfWinLocal: round(annualLocal * 0.15), modelled: true, words };
}
export function disputeServiceCharge(S, prop) {
  const q = disputeQuote(S, prop);
  if (!q.ok) return { ok: false, msg: q.words, quote: q };
  if ((Number(S.money.cash) || 0) < q.feeLocal) {
    return { ok: false, quote: q,
      msg: `The ${q.forum} fee is ${money(S, q.feeLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
  }
  const t = prop.tenure;
  walletMove(S, -q.feeLocal, `Service charge dispute fee, ${prop.name} (modelled)`, 'housing');
  const won = (hashSeed(`${prop.id}:dispute:${t.disputes || 0}:${S.year}`) % 100) < 45;
  t.disputes = (t.disputes || 0) + 1;
  t.lastDisputeYear = S.year;
  if (won) {
    walletMove(S, q.refundIfWinLocal + q.feeLocal,
      `Service charge dispute won, ${prop.name} (modelled)`, 'housing');
    const msg = `The ${q.forum} found an overcharge in the building charges on ${prop.name}: ${money(S, q.refundIfWinLocal)} came back and the ${money(S, q.feeLocal)} fee was returned (modelled).`;
    recordJournal(S, msg, 'housing');
    return { ok: true, won, msg, quote: q };
  }
  const msg = `The ${q.forum} upheld the building charges on ${prop.name}. The charge stands and the ${money(S, q.feeLocal)} fee is lost (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, won, msg, quote: q };
}

/* Neighbour friction, both ways. You can complain about noise, pay
   for mediation, apologise for your own noise, or pay an association
   fine after repeated warnings. The monthly tick raises warnings
   against you rarely and deterministically. */
export function noiseQuote(S, prop) {
  const t = ensureTenure(S, prop);
  const profile = tenureProfile(prop.country || S.country);
  const mediationLocal = feeLocal(S, prop, profile.mediationFee2026);
  return { mediationLocal, againstYou: t?.noise?.againstYou || 0,
    byYou: t?.noise?.byYou || 0, finesDueLocal: round(t?.noise?.finesDueLocal),
    modelled: true,
    words: `Noise at ${prop.name}: ${t?.noise?.byYou || 0} complaint${(t?.noise?.byYou || 0) === 1 ? '' : 's'} made by you, ${t?.noise?.againstYou || 0} warning${(t?.noise?.againstYou || 0) === 1 ? '' : 's'} against you${round(t?.noise?.finesDueLocal) > 0 ? `, and a ${money(S, t.noise.finesDueLocal)} association fine to pay` : ''} (modelled). Mediation costs ${money(S, mediationLocal)}.` };
}
export function noiseComplaint(S, prop, mode = 'complain') {
  const t = ensureTenure(S, prop);
  if (!t) return { ok: false, msg: 'No home stands behind that complaint.' };
  const q = noiseQuote(S, prop);
  const vitals = S.player?.vitals;
  if (mode === 'mediation') {
    if ((Number(S.money.cash) || 0) < q.mediationLocal) {
      return { ok: false, quote: q, msg: `Mediation costs ${money(S, q.mediationLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
    }
    walletMove(S, -q.mediationLocal, `Neighbour mediation, ${prop.name} (modelled)`, 'housing');
    t.noise.byYou = 0;
    if (vitals) vitals.stress = clamp((Number(vitals.stress) || 0) - 3);
    const msg = `A mediator settled the noise dispute at ${prop.name} for ${money(S, q.mediationLocal)} (modelled). Quiet hours are agreed and the complaints are closed.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q };
  }
  if (mode === 'apologise') {
    if (!(t.noise.againstYou > 0)) {
      return { ok: false, quote: q, msg: `No noise warning stands against you at ${prop.name}.` };
    }
    t.noise.againstYou -= 1;
    const msg = `You apologised to the neighbours at ${prop.name} and kept the noise down. ${t.noise.againstYou} warning${t.noise.againstYou === 1 ? '' : 's'} against you now stand${t.noise.againstYou === 1 ? 's' : ''} (modelled).`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q };
  }
  if (mode === 'pay-fine') {
    const fine = round(t.noise.finesDueLocal);
    if (fine <= 0) return { ok: false, quote: q, msg: `No association fine stands on ${prop.name}.` };
    if ((Number(S.money.cash) || 0) < fine) {
      return { ok: false, quote: q, msg: `The association fine is ${money(S, fine)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
    }
    walletMove(S, -fine, `Association noise fine, ${prop.name} (modelled)`, 'housing');
    t.noise.finesDueLocal = 0;
    t.noise.againstYou = 0;
    const msg = `Paid the ${money(S, fine)} association noise fine on ${prop.name} (modelled). The warnings against you are cleared.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, msg, quote: q };
  }
  /* complain: a calm word first, free, and it may or may not work */
  t.noise.byYou += 1;
  const quiet = (hashSeed(`${prop.id}:noise:${t.noise.byYou}:${S.year}:${S.month}`) % 100) < 60;
  if (vitals) vitals.stress = clamp((Number(vitals.stress) || 0) + (quiet ? -2 : 2));
  const msg = quiet
    ? `You complained calmly about the noise at ${prop.name} and the neighbour kept it down. That is complaint ${t.noise.byYou} from you (modelled).`
    : `You complained about the noise at ${prop.name} and it carried on. That is complaint ${t.noise.byYou} from you; mediation costs ${money(S, q.mediationLocal)} (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, quiet, msg, quote: q };
}

export function payBuildingArrears(S, prop) {
  const t = ensureTenure(S, prop);
  const arrears = round(t?.arrearsLocal);
  if (arrears <= 0) return { ok: false, msg: `No building arrears stand on ${prop.name}.` };
  if ((Number(S.money.cash) || 0) < arrears) {
    return { ok: false, msg: `Building arrears on ${prop.name} are ${money(S, arrears)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
  }
  walletMove(S, -arrears, `Building arrears cleared, ${prop.name} (modelled)`, 'housing');
  t.arrearsLocal = 0;
  t.arrearsMonths = 0;
  const msg = `Cleared ${money(S, arrears)} of building arrears on ${prop.name} (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* Called from the settlement's service-charge loop with the exact
   figure being charged: the reserve line accrues out of it. */
export function tenureServiceMonth(S, prop, svcLocal) {
  const t = ensureTenure(S, prop);
  if (!t) return;
  t.lastServiceMonthlyLocal = round(svcLocal);
  const budget = serviceBudgetQuote(S, prop, svcLocal);
  const reserveLine = budget.lines.find(l => l.id === 'reserve');
  if (reserveLine) t.reserveLocal = round(t.reserveLocal) + reserveLine.monthlyLocal;
}

/* After the settlement's wallet moves: ground rent and levy
   instalments fall due (charged exact, or into arrears when cash
   cannot cover them), the yearly service-charge review lands in
   January, lease warnings fire once per threshold, a service charge
   the month could not cover draws a modelled late fee, and a
   neighbour may complain about your noise. */
export function tickTenureAfterSettlement(S, summary = {}) {
  if (!S?.housing?.properties?.length || (Number(S.player?.age) || 0) < 18) return;
  const idx = monthIdx(S);
  for (const prop of S.housing.properties) {
    if (!prop || prop.ruralCabin) continue;
    const t = ensureTenure(S, prop);
    if (!t) continue;
    /* yearly review, January, on the charge the settlement makes */
    if (S.month === 1 && t.shared && num(t.lastServiceMonthlyLocal) > 0
        && t.lastReviewYear !== S.year) {
      t.lastReviewYear = S.year;
      const budget = serviceBudgetQuote(S, prop);
      /* The budget itself stays on the tenure card every month; the
         journal says the review three times in a life, not every
         January for decades (census repeat cap). */
      recordJournalCapped(S, `tenure_review_${prop.id}`,
        [`Yearly building charge review for ${prop.name}: ${budget.words}`], 'housing', 3);
    }
    /* lease countdown warnings, once per threshold */
    if (t.kind === 'leasehold') {
      const left = leaseYearsLeft(prop, S.year);
      for (const threshold of [90, 80, 70, 60]) {
        if (left <= threshold && (t.warnedLeaseYears || 0) < threshold) {
          t.warnedLeaseYears = threshold;
          const q = leaseExtensionQuote(S, prop);
          recordJournal(S, `Only ${yearsWord(left)} are left on the lease of ${prop.name}, so it is worth ${Math.round(leaseValueFactor(left) * 100)}% of the same home with a long lease (modelled). ${q.ok ? q.words : ''}`, 'housing');
          break;
        }
      }
    }
    /* ground rent and levy instalments fall due */
    const dues = [];
    const ground = groundRentMonthlyLocal(S, prop);
    if (ground > 0) dues.push({ amount: ground, label: `Ground rent, ${prop.name} (modelled)` });
    const levy = t.levy;
    if (levy && levy.instalmentsLeft > 0 && levy.dueIdx <= idx) {
      const amount = levy.instalmentsLeft === 1
        ? Math.max(0, levy.yourShareLocal - levy.paidLocal) : levy.monthlyLocal;
      if (amount > 0) dues.push({ amount, label: `Major works instalment, ${levy.label}, ${prop.name} (modelled)`, levy: true });
    }
    for (const due of dues) {
      if ((Number(S.money.cash) || 0) >= due.amount) {
        walletMove(S, -due.amount, due.label, 'housing');
        if (due.levy) {
          levy.paidLocal += due.amount;
          levy.instalmentsLeft -= 1;
          levy.dueIdx = idx + 1;
          if (levy.instalmentsLeft <= 0) {
            recordJournal(S, `The last instalment of the ${levy.label.toLowerCase()} levy on ${prop.name} is paid: ${money(S, levy.yourShareLocal)} in all (modelled).`, 'housing');
            t.levy = null;
          }
        }
      } else {
        t.arrearsLocal = round(t.arrearsLocal) + due.amount;
        t.arrearsMonths = (t.arrearsMonths || 0) + 1;
        if (due.levy) {
          levy.paidLocal += due.amount;
          levy.instalmentsLeft -= 1;
          levy.dueIdx = idx + 1;
          if (levy.instalmentsLeft <= 0) t.levy = null;
        }
        if (t.arrearsMonths === 1 || t.arrearsMonths % 3 === 0) {
          recordJournal(S, `You could not pay ${money(S, due.amount)} due on ${prop.name}, so it went into building arrears: ${money(S, t.arrearsLocal)} now stands (modelled). Arrears block a lease extension and are taken from the price if you sell.`, 'housing');
        }
      }
    }
    /* a service charge the month could not cover: modelled late fee */
    if (t.shared && num(t.lastServiceMonthlyLocal) > 0
        && (Number(S.money.cash) || 0) < 0 && num(summary.service) > 0) {
      const fee = Math.max(1, round(num(t.lastServiceMonthlyLocal) * 0.05));
      walletMove(S, -fee, `Late building charge fee, ${prop.name} (modelled)`, 'housing');
      t.serviceArrearsMonths = (t.serviceArrearsMonths || 0) + 1;
      if (t.serviceArrearsMonths === 1 || t.serviceArrearsMonths === 3) {
        /* Each fee still lands in the ledger; the journal explains
           uncovered charges three times in a life, not every spell. */
        recordJournalCapped(S, `tenure_late_fee_${prop.id}`,
          [`The building charges on ${prop.name} were not covered this month, so a ${money(S, fee)} late fee was added (modelled 5% of the monthly charge). ${t.serviceArrearsMonths === 3 ? 'Three months uncovered: the association can take legal action over the arrears.' : ''}`], 'housing', 3);
      }
    } else if ((Number(S.money.cash) || 0) >= 0) {
      t.serviceArrearsMonths = 0;
    }
    /* a neighbour complains about your noise, rarely; while a fine
       already stands no new warning is added — the next step is the
       player's (pay it or apologise), not a fourth identical warning */
    const livedHere = S.housing.currentHomeId === prop.id
      || (prop.units || []).some(u => u.id === S.housing.currentHomeUnitId);
    if (livedHere && t.shared && round(t.noise.finesDueLocal) <= 0
        && hashSeed(`${prop.id}:against:${idx}`) % 48 === 0) {
      t.noise.againstYou += 1;
      if (S.player?.vitals) S.player.vitals.stress = clamp((Number(S.player.vitals.stress) || 0) + 2);
      if (t.noise.againstYou >= 3 && round(t.noise.finesDueLocal) <= 0) {
        const profile = tenureProfile(prop.country || S.country);
        t.noise.finesDueLocal = feeLocal(S, prop, profile.mediationFee2026);
        recordJournal(S, `A neighbour complained about your noise at ${prop.name} again. That is ${t.noise.againstYou} warnings against you, so the ${t.assoc} fined you ${money(S, t.noise.finesDueLocal)} (modelled). Pay it or apologise and keep it down.`, 'housing');
      } else {
        recordJournal(S, `A neighbour complained about your noise at ${prop.name}. That is ${t.noise.againstYou} warning${t.noise.againstYou === 1 ? '' : 's'} against you (modelled); 3 warnings bring an association fine.`, 'housing');
      }
    }
  }
}

export function tenureAction(S, kind, propId, arg) {
  const prop = findTenureProp(S, propId);
  if (!prop) return { ok: false, msg: 'That home is no longer yours.' };
  switch (kind) {
    case 'extend': return extendLease(S, prop);
    case 'enfranchise': return buyFreeholdShare(S, prop);
    case 'vote-lift': return associationVote(S, prop, 'lift', arg !== 'no');
    case 'vote-facade': return associationVote(S, prop, 'facade', arg !== 'no');
    case 'vote-roof': return associationVote(S, prop, 'roof', arg !== 'no');
    case 'vote-lobby': return associationVote(S, prop, 'lobby', arg !== 'no');
    case 'levy-now': return payLevy(S, prop, 'now');
    case 'levy-instalments': return payLevy(S, prop, 'instalments');
    case 'dispute': return disputeServiceCharge(S, prop);
    case 'noise-complain': return noiseComplaint(S, prop, 'complain');
    case 'noise-mediation': return noiseComplaint(S, prop, 'mediation');
    case 'noise-apologise': return noiseComplaint(S, prop, 'apologise');
    case 'noise-pay-fine': return noiseComplaint(S, prop, 'pay-fine');
    case 'pay-arrears': return payBuildingArrears(S, prop);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}

/* Real Estate panel: tenure truth, budget, levy, dispute and noise
   for each home that has any of them. Each fact once. */
export function renderTenureHtml(S, esc) {
  if (!S?.housing?.properties?.length || (Number(S.player?.age) || 0) < 18) return '';
  const blocks = [];
  for (const prop of S.housing.properties) {
    if (!prop || prop.ruralCabin) continue;
    const t = ensureTenure(S, prop);
    if (!t || (!t.shared && t.kind !== 'leasehold')) continue;
    const lines = [`<p>${esc(tenureWords(S, prop))}</p>`];
    const buttons = [];
    const btn = (kind, label) => `<button class="btn btn-sm" data-action="tenure" data-kind="${kind}" data-id="${esc(prop.id)}">${esc(label)}</button>`;
    if (t.kind === 'leasehold') {
      const mq = mortgageLeaseQuote(S, prop);
      lines.push(`<p>${esc(mq.words)}</p>`);
      const eq = leaseExtensionQuote(S, prop);
      if (eq.ok) {
        lines.push(`<p>${esc(eq.words)}</p>`);
        buttons.push(btn('extend', `Extend the lease · ${money(S, eq.premiumLocal)} (modelled)`));
      }
      const fq = enfranchisementQuote(S, prop);
      if (fq.ok) {
        lines.push(`<p>${esc(fq.words)}</p>`);
        buttons.push(btn('enfranchise', `Buy the freehold share · ${money(S, fq.premiumLocal)} (modelled)`));
      }
    }
    const budget = serviceBudgetQuote(S, prop);
    if (budget.ok) lines.push(`<p>${esc(budget.words)}</p>`);
    if (t.levy) {
      lines.push(`<p>Major works levy on ${esc(prop.name)}: ${esc(t.levy.label)}, your share ${esc(money(S, t.levy.yourShareLocal))}${t.levy.instalmentsLeft > 0 ? `, ${t.levy.instalmentsLeft} monthly instalment${t.levy.instalmentsLeft === 1 ? '' : 's'} left` : ''} (modelled).</p>`);
      if (!(t.levy.instalmentsLeft > 0)) {
        buttons.push(btn('levy-now', `Pay the levy at once · ${money(S, t.levy.yourShareLocal)}`));
        buttons.push(btn('levy-instalments', 'Spread the levy over 12 monthly instalments'));
      }
    } else if (t.shared) {
      for (const kind of ['lift', 'facade']) {
        const wq = majorWorksQuote(S, prop, kind);
        if (wq.ok) {
          lines.push(`<p>${esc(wq.words)}</p>`);
          buttons.push(btn(`vote-${kind}`, `Vote yes: ${wq.label.toLowerCase()} · your share ${money(S, wq.yourShareLocal)}`));
        }
      }
    }
    const dq = disputeQuote(S, prop);
    if (dq.ok) {
      lines.push(`<p>${esc(dq.words)}</p>`);
      buttons.push(btn('dispute', `Dispute the charges · ${money(S, dq.feeLocal)} fee (modelled)`));
    }
    if (round(t.arrearsLocal) > 0) {
      lines.push(`<p>Building arrears on ${esc(prop.name)}: ${esc(money(S, t.arrearsLocal))} (modelled). Arrears block a lease extension and are taken from the price if you sell.</p>`);
      buttons.push(btn('pay-arrears', `Clear building arrears · ${money(S, t.arrearsLocal)}`));
    }
    const livedHere = S.housing.currentHomeId === prop.id
      || (prop.units || []).some(u => u.id === S.housing.currentHomeUnitId);
    if (t.shared && livedHere) {
      const nq = noiseQuote(S, prop);
      lines.push(`<p>${esc(nq.words)}</p>`);
      buttons.push(btn('noise-complain', 'Complain about neighbour noise'));
      buttons.push(btn('noise-mediation', `Pay for mediation · ${money(S, nq.mediationLocal)} (modelled)`));
      if (nq.againstYou > 0) buttons.push(btn('noise-apologise', 'Apologise for your noise'));
      if (nq.finesDueLocal > 0) buttons.push(btn('noise-pay-fine', `Pay the noise fine · ${money(S, nq.finesDueLocal)}`));
    }
    blocks.push(`<div class="ui-mb-2"><strong>${esc(prop.name)}</strong>${lines.join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`);
  }
  if (!blocks.length) return '';
  return `<div class="card"><div class="section-head"><h3>Tenure and building charges</h3><span class="muted">Modelled figures</span></div>${blocks.join('')}</div>`;
}
