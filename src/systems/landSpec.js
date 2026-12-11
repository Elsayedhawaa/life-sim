/* v886 — A CUSTOM BUILD IS PRICED IN THE YEAR AND THE COUNTRY IT IS BUILT IN, OFF THE GAME'S OWN ERA BUILD RATE.
   Before this the screen took a US dollar rate per m2 (780 for a villa, 950 for a building, 650 otherwise) and multiplied
   it by the year's exchange rate, with no price index and no country cost level anywhere in it. That was the only
   property price in the game drawn that way: the land catalogue, the Develop tab's land rows and every house and
   apartment go through the era house-price factor, and eraBuildCostPerM2 (the extensions and renovation rate) goes
   through eraUsdCost, which applies the country's cost level and its consumer-price index. The dollar path therefore
   drifted away from the EGP series the rest of the game is built on, and it drifted further every year the pound moved:
   on the served tree a December 1993 Egyptian villa was charged 3,514 a square metre while the same square metre on the
   Develop tab cost 361, a factor of ten.
   THE ONE WRITER NOW IS eraBuildCostPerM2. specQuote takes that rate as its base for a full finish, and the type, finish
   and contractor ladders are dimensionless ratios on top of it, so a change in the era rate reaches every spec screen in
   every country and year without a second base to keep in step. */
import { FINISHING_TIERS } from '../data/megaRealEstate.js';

/* THE TYPES KEEP THEIR SPREAD, NOT THEIR DOLLARS. The old absolute rates were 780 (villa, twin house), 950 (apartment
   building, commercial building) and 650 (chalet); what survives is the ratio between them, because the absolute is now
   the era rate for the country being built in. */
export const SPEC_TYPES = [
  { id: 'detached_villa', label: 'Detached villa', shape: 'villa', typeMult: 1.0, rentable: true, canSell: true },
  { id: 'twin_house', label: 'Twin house', shape: 'villa', typeMult: 1.0, rentable: true, canSell: true },
  { id: 'apartment_building', label: 'Apartment building', shape: 'apartment', typeMult: 950 / 780, rentable: true, canSell: true },
  { id: 'chalet', label: 'Chalet', shape: 'villa', typeMult: 650 / 780, rentable: true, canSell: true },
  { id: 'commercial_building', label: 'Commercial building', shape: 'apartment', typeMult: 950 / 780, rentable: true, canSell: true }
];
export const SPEC_FINISH_IDS = ['core_shell', 'semi_finished', 'standard', 'super_lux', 'ultra_super_lux'];
export const SPEC_FINISH_LABELS = { core_shell: 'Core and shell', semi_finished: 'Semi-finished', standard: 'Full finish', super_lux: 'Super lux', ultra_super_lux: 'Ultra super lux' };
export const COVERAGES = [40, 50, 60];
/* an estimate: the cheaper contractor costs less and takes longer and finishes a little worse, the dearer the reverse.
   failureRisk is the modelled chance, per stage, that the firm stops mid-stage with part of that stage's money
   undelivered; recoverableShare is the modelled share of that undelivered money a court can actually reach (a budget
   firm working cash-in-hand has little to seize, a premium firm has offices, plant and a bond). Both are estimates,
   labelled as such on the screen, not sourced rates. */
export const CONTRACTORS = [
  { id: 'budget', label: 'Budget contractor', cost: 0.88, time: 1.2, quality: 0.94, failureRisk: 0.06, recoverableShare: 0.25 },
  { id: 'standard', label: 'Standard contractor', cost: 1.0, time: 1.0, quality: 1.0, failureRisk: 0.025, recoverableShare: 0.5 },
  { id: 'premium', label: 'Premium contractor', cost: 1.12, time: 0.8, quality: 1.06, failureRisk: 0.01, recoverableShare: 0.75 }
];
export const MOBILISATION = 0.35; /* the share paid on breaking ground, as the build always took */

/* THE FOUR STAGE BILLS. A build is not a monthly direct debit: the contractor is paid a stage at a time, in advance
   of that stage's work, after the stage before it is standing. 35% breaks ground and lays foundations, 30% puts the
   structure up, 20% finishes and fits out, 15% is handover and snagging. The shares are the contract's, in every
   country and era the game already prices; only the money they are shares OF moves with era and country, through
   eraBuildCostPerM2 above. Paying in advance of each stage is exactly what puts money at risk if the firm fails
   mid-stage, which is why the failure loss is the undelivered part of the stage already paid, never the whole build. */
export const BUILD_STAGES = [
  { id: 'foundations', label: 'Breaking ground and foundations', share: 0.35 },
  { id: 'structure', label: 'Structure up', share: 0.30 },
  { id: 'finishing', label: 'Finishing and fit-out', share: 0.20 },
  { id: 'handover', label: 'Handover and snagging', share: 0.15 }
];
/* Stage amounts that add up to the total to the unit: the first three are their share rounded, handover takes the
   remainder, so no rounding is ever charged twice or lost. */
export function stageAmounts(total) {
  const t = Math.max(0, Math.round(Number(total) || 0));
  const amounts = BUILD_STAGES.map(st => Math.round(t * st.share));
  amounts[amounts.length - 1] = t - amounts.slice(0, -1).reduce((a, b) => a + b, 0);
  return amounts;
}
/* Stage durations that add up to the quoted months: each stage gets its share of the time, at least a month, and
   the longest stage absorbs the rounding so the total never drifts. */
export function stageMonths(totalMonths) {
  const total = Math.max(BUILD_STAGES.length, Math.round(Number(totalMonths) || BUILD_STAGES.length));
  const months = BUILD_STAGES.map(st => Math.max(1, Math.round(total * st.share)));
  let diff = total - months.reduce((a, b) => a + b, 0);
  while (diff !== 0) {
    const i = months.indexOf(Math.max(...months));
    if (diff < 0 && months[i] <= 1) break;
    months[i] += Math.sign(diff); diff -= Math.sign(diff);
  }
  return months;
}

/* THE FINISH LADDER, ON THE SHEET'S OWN BANDS. egyptDevelopmentCosts.js BUILD_GRADES (varnda.com, 26 Nov 2026) prices a
   whole square metre, structure and finish together: structure 3,500-5,500 (mid 4,500) plus economy finishing
   3,500-4,700, so an economy build is 8,600, a mid build 9,850, a super-lux 11,500 and a high-end 13,500. Read against
   the mid band that is 0.457 for structure alone, 0.873 for economy, 1.168 for super lux and 1.371 for high end, and the
   five rungs the screen offers take those ratios:
     core and shell   0.46  structure only, no finishing
     semi-finished    0.67  structure plus about half the economy finishing (4,500 + 2,050 = 6,550)
     full finish      1.00  the sheet's mid band, which is what eraBuildCostPerM2 already costs (9,850 against 10,145)
     super lux        1.17  the sheet's super-lux band
     ultra super lux  1.37  the sheet's high-end band
   The ladder runs 0.46 to 1.37, a spread of 3.0x, and it is the sheet's spread rather than a chosen one. The old ladder
   ran 0.80 to 1.38 on top of a base that was already several times too dear, which is how a 1993 villa came to read
   3,514 a square metre against the sheet's 494 high-end rate. */
export const SPEC_FINISH_MULT = { core_shell: 0.46, semi_finished: 0.67, standard: 1.0, super_lux: 1.17, ultra_super_lux: 1.37 };

export function defaultSpec() {
  return { typeId: 'detached_villa', floors: 2, coverage: 50, bedrooms: 4, bathrooms: 3, finishId: 'standard', contractorId: 'standard' };
}
export function normaliseSpec(spec) {
  const d = defaultSpec(), s = { ...d, ...(spec || {}) };
  s.floors = Math.min(4, Math.max(1, Math.round(Number(s.floors) || d.floors)));
  s.coverage = COVERAGES.includes(Number(s.coverage)) ? Number(s.coverage) : d.coverage;
  s.bedrooms = Math.min(6, Math.max(3, Math.round(Number(s.bedrooms) || d.bedrooms)));
  s.bathrooms = Math.min(4, Math.max(2, Math.round(Number(s.bathrooms) || d.bathrooms)));
  if (!SPEC_TYPES.some(t => t.id === s.typeId)) s.typeId = d.typeId;
  if (!SPEC_FINISH_IDS.includes(s.finishId)) s.finishId = d.finishId;
  if (!CONTRACTORS.some(c => c.id === s.contractorId)) s.contractorId = d.contractorId;
  return s;
}
/* the whole quote. `rates` is { perM2, convert }: perM2 is the era rate for a full-finish build in the plot's own country
   for the year being played (eraBuildCostPerM2), and convert carries that country's money into the player's. */
export function specQuote(spec, plotM2, rates) {
  const s = normaliseSpec(spec);
  const type = SPEC_TYPES.find(t => t.id === s.typeId);
  const finish = FINISHING_TIERS.find(f => f.id === s.finishId);
  const con = CONTRACTORS.find(c => c.id === s.contractorId);
  const perM2Base = Number(rates && rates.perM2) > 0 ? Number(rates.perM2) : 0;
  const convert = rates && typeof rates.convert === 'function' ? rates.convert : (n => n);
  const footprintM2 = Math.round(plotM2 * s.coverage / 100);
  const builtArea = footprintM2 * s.floors;
  const finishMult = SPEC_FINISH_MULT[s.finishId] || 1;
  const perM2Native = perM2Base * type.typeMult * finishMult * con.cost;
  const total = Math.round(convert(perM2Native * builtArea));
  const upfront = Math.round(total * MOBILISATION);
  const baseMonths = 6 + s.floors + builtArea / 500;
  const months = Math.max(6, Math.round(baseMonths * con.time));
  const amounts = stageAmounts(total), durations = stageMonths(months);
  const stages = BUILD_STAGES.map((st, i) => ({ id: st.id, label: st.label, share: st.share, amount: amounts[i], months: durations[i] }));
  return {
    spec: s, type, finish, contractor: con, plotM2, footprintM2, builtArea, gardenM2: Math.max(0, plotM2 - footprintM2),
    ratePerM2: Math.round(convert(perM2Native)), ratePerM2Native: Math.round(perM2Native), finishMult,
    total, upfront, months, stages,
    monthly: Math.ceil((total - upfront) / months), canLive: !!finish.canLive, rentMult: finish.rentMult, quality: con.quality
  };
}
/* Re-pricing a build in progress: what is paid stays paid, the rest is the new total spread over the new duration times
   the share still to build. Floors and coverage lock above 25% progress. */
export const LOCK_PROGRESS_PCT = 25;
export function lockedFields(progressPct) { return Number(progressPct) > LOCK_PROGRESS_PCT ? ['floors', 'coverage'] : []; }
export function repriceInProgress(oldQuote, newSpecInput, plotM2, rates, progressPct, paidSoFar) {
  let spec = normaliseSpec(newSpecInput);
  const locked = lockedFields(progressPct);
  for (const f of locked) spec[f] = oldQuote.spec[f];
  const q = specQuote(spec, plotM2, rates);
  const share = 1 - Math.min(100, Math.max(0, progressPct)) / 100;
  const monthsLeft = Math.max(1, Math.round(q.months * share));
  const remaining = Math.max(0, q.total - paidSoFar);
  return { quote: q, locked, monthsLeft, remaining, monthly: Math.ceil(remaining / monthsLeft) };
}
