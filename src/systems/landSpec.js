/* v531 — THE SPEC OF A CUSTOM BUILD ON OWNED LAND. One function (specQuote) owns every figure the spec screen prints, the
   ledger charges and the settlement uses. Every rate is the one the build already used: the base rate per m² (USD 780 for
   a villa, 950 for a building, 650 otherwise), the existing FINISHING_TIERS cost multipliers, and the existing build
   months rule (6 + floors, as the Develop tab uses). Contractor tiers and the area term in the duration are estimates and
   say so. Nothing here reads the DOM or the state. */
import { FINISHING_TIERS } from '../data/megaRealEstate.js';

export const SPEC_TYPES = [
  { id: 'detached_villa', label: 'Detached villa', shape: 'villa', usdPerM2: 780, rentable: true, canSell: true },
  { id: 'twin_house', label: 'Twin house', shape: 'villa', usdPerM2: 780, rentable: true, canSell: true },
  { id: 'apartment_building', label: 'Apartment building', shape: 'apartment', usdPerM2: 950, rentable: true, canSell: true },
  { id: 'chalet', label: 'Chalet', shape: 'villa', usdPerM2: 650, rentable: true, canSell: true },
  { id: 'commercial_building', label: 'Commercial building', shape: 'apartment', usdPerM2: 950, rentable: true, canSell: true }
];
export const SPEC_FINISH_IDS = ['core_shell', 'semi_finished', 'standard', 'super_lux', 'ultra_super_lux'];
export const SPEC_FINISH_LABELS = { core_shell: 'Core and shell', semi_finished: 'Semi-finished', standard: 'Full finish', super_lux: 'Super lux', ultra_super_lux: 'Ultra super lux' };
export const COVERAGES = [40, 50, 60];
/* an estimate: the cheaper contractor costs less and takes longer and finishes a little worse, the dearer the reverse */
export const CONTRACTORS = [
  { id: 'budget', label: 'Budget contractor', cost: 0.88, time: 1.2, quality: 0.94 },
  { id: 'standard', label: 'Standard contractor', cost: 1.0, time: 1.0, quality: 1.0 },
  { id: 'premium', label: 'Premium contractor', cost: 1.12, time: 0.8, quality: 1.06 }
];
export const MOBILISATION = 0.35; /* the share paid on breaking ground, as the build always took */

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
/* the whole quote. `convert` turns USD into the player's money (the caller passes convertCurrency bound to country and year). */
export function specQuote(spec, plotM2, convert) {
  const s = normaliseSpec(spec);
  const type = SPEC_TYPES.find(t => t.id === s.typeId);
  const finish = FINISHING_TIERS.find(f => f.id === s.finishId);
  const con = CONTRACTORS.find(c => c.id === s.contractorId);
  const footprintM2 = Math.round(plotM2 * s.coverage / 100);
  const builtArea = footprintM2 * s.floors;
  const usd = builtArea * type.usdPerM2 * finish.costMult * con.cost;
  const total = Math.round(convert(usd));
  const upfront = Math.round(total * MOBILISATION);
  const baseMonths = 6 + s.floors + builtArea / 500;
  const months = Math.max(6, Math.round(baseMonths * con.time));
  return {
    spec: s, type, finish, contractor: con, plotM2, footprintM2, builtArea, gardenM2: Math.max(0, plotM2 - footprintM2),
    ratePerM2Usd: Math.round(type.usdPerM2 * finish.costMult * con.cost), total, upfront, months,
    monthly: Math.ceil((total - upfront) / months), canLive: !!finish.canLive, rentMult: finish.rentMult, quality: con.quality
  };
}
/* Re-pricing a build in progress: what is paid stays paid, the rest is the new total spread over the new duration times
   the share still to build. Floors and coverage lock above 25% progress. */
export const LOCK_PROGRESS_PCT = 25;
export function lockedFields(progressPct) { return Number(progressPct) > LOCK_PROGRESS_PCT ? ['floors', 'coverage'] : []; }
export function repriceInProgress(oldQuote, newSpecInput, plotM2, convert, progressPct, paidSoFar) {
  let spec = normaliseSpec(newSpecInput);
  const locked = lockedFields(progressPct);
  for (const f of locked) spec[f] = oldQuote.spec[f];
  const q = specQuote(spec, plotM2, convert);
  const share = 1 - Math.min(100, Math.max(0, progressPct)) / 100;
  const monthsLeft = Math.max(1, Math.round(q.months * share));
  const remaining = Math.max(0, q.total - paidSoFar);
  return { quote: q, locked, monthsLeft, remaining, monthly: Math.ceil(remaining / monthsLeft) };
}
