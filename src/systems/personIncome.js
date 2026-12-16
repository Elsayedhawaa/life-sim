/* ONE INCOME MODEL FOR EVERY PERSON.

   The Career board prices a job as the country's entry wage x the track's multiplier x the rung's multiplier, in that
   year's money (marketMonthlyGross). Three other places priced a person's income their own way: the parents (the
   birth-year mid salary times a wealth-tier multiplier of up to 40, so a 1997 physician "earned" 31,590 a month against
   the board's 1,906), tenants (at least 1.6 times the rent they were found for, so a nurse earned 112,069), and NPC
   promotions (a flat 18%). A person's number now comes from the board for the job the card names.

   WHAT A PERSON EARNS, AND WHAT A FAMILY HAS, ARE TWO NUMBERS.
   career.monthlyIncomeNative      the pay of the job named in career.title, from the board. In the person's own currency.
   career.holdingsIncomeLocal     parents only: what the family company, rents and savings pay them on top of the job.
                                  It carries the old wealth-tier uplift unchanged, so the family's total money does not move.
   Money readers that mean "everything this parent has coming in" (what the family can fund, what a school asks) read
   totalMonthlyIncomeLocal. Readers that mean the job (the pension, a promotion) read monthlyIncomeLocal.

   GAME DESIGN (mine, not a sourced figure): a stored wage within 1.5x of the board's is left alone; above that it is a
   different model and is brought back to the board. A title the board does not hold (Homemaker, Seeking Work) is untouched. */

import { getMergedCareerTracks, marketMonthlyGross } from './careerEducationEngine.js';
import { convertCurrency } from '../data/economy.js';
import { registerPersonIncomeHook } from '../core/schema.js';
import { repairPeopleFacts } from './peopleRecordRepair.js';

const PREFIX_STEPS = { 'senior ': 1, 'lead ': 2, 'principal ': 3 };
/* Titles the game gives people that are not a rung's own title, mapped to the board rung that pays them. [track, level] */
export const TITLE_TO_BOARD = {
  'company director': ['finance', 4],
  'senior consultant': ['consulting', 2],
  'senior banker': ['finance', 3],
  /* Batch46: the tenant ladder's seniority steps above Senior Banker
     land on the finance top rung; the board must know those titles
     or the record's pay cannot be checked against its job. */
  'senior senior banker': ['finance', 4],
  /* Batch47: the rung above Senior Consultant / Senior Banker is
     named Lead Consultant / Lead Banker, never Senior Senior. */
  'lead consultant': ['consulting', 3],
  'lead banker': ['finance', 4],
  'lead senior banker': ['finance', 4],
  'business owner': ['business', 4],
  'chief engineer': ['engineering', 4],
  'accountant': ['accounting', 1],
  'technician': ['trades', 1],
  'school teacher': ['teaching', 1],
  'teacher': ['teaching', 1],
  'nurse': ['nursing', 0],
  'engineer': ['engineering', 1],
  'bank clerk': ['business', 0],
  'pharmacist': ['pharmacy', 0],
  'electrician': ['trades', 1],
  'driver': ['trades', 0],
  'warehouse worker': ['trades', 0],
  'shop assistant': ['trades', 0],
  'sales assistant': ['trades', 0],
  'chef': ['hospitality', 1],
  'office manager': ['bpo', 2],
  'receptionist': ['hospitality', 0]
};

const indexCache = new Map();
function boardIndex(year) {
  if (indexCache.has(year)) return indexCache.get(year);
  const idx = {};
  const tracks = getMergedCareerTracks(year) || {};
  for (const [trackId, t] of Object.entries(tracks)) for (const r of (t.rungs || [])) (idx[String(r.title).toLowerCase()] ||= []).push({ trackId, level: r.level, title: r.title, count: t.rungs.length });
  indexCache.set(year, idx);
  return idx;
}

/* The board rung a title stands for: { trackId, level, title } or null. "Senior X" is the rung above X, "Lead X" two above. */
export function boardRungFor(title, year, trackHint) {
  let t = String(title || '').trim().toLowerCase();
  if (!t) return null;
  const alias = TITLE_TO_BOARD[t];
  if (alias) return { trackId: alias[0], level: alias[1], title: null, alias: true };
  let steps = 0;
  for (let again = true; again;) { again = false; for (const [p, n] of Object.entries(PREFIX_STEPS)) if (t.startsWith(p)) { t = t.slice(p.length); steps += n; again = true; } }
  const idx = boardIndex(year);
  let hits = idx[t];
  if (!hits || !hits.length) {
    if (steps && TITLE_TO_BOARD[t]) { const a = TITLE_TO_BOARD[t]; return { trackId: a[0], level: a[1] + steps, title: null, alias: true }; }
    return null;
  }
  if (hits.length > 1 && trackHint) { const h = hits.filter(x => x.trackId === trackHint); if (h.length) hits = h; }
  if (hits.length > 1) return null;
  const h = hits[0];
  return { trackId: h.trackId, level: Math.min(h.level + steps, h.count - 1), title: steps ? null : h.title, steps };
}

/* The board's monthly pay for a title in a country and year, or 0 when the title is not on the board. */
export function boardWageFor(countryId, year, title, trackHint) {
  const r = boardRungFor(title, year, trackHint);
  if (!r) return 0;
  const tracks = getMergedCareerTracks(year) || {};
  const tr = tracks[r.trackId];
  if (!tr) return 0;
  const lv = Math.max(0, Math.min(r.level, (tr.rungs.length ? tr.rungs[tr.rungs.length - 1].level : 0)));
  const rung = tr.rungs.find(x => x.level === lv) || tr.rungs[tr.rungs.length - 1];
  return rung ? marketMonthlyGross(countryId, year, r.trackId, rung.level) : 0;
}

/* The title the board itself uses for a rung, so a card and the Career board print the same words. */
export function boardTitleFor(title, year, trackHint) {
  const r = boardRungFor(title, year, trackHint);
  if (!r || r.alias) return null;
  const tr = (getMergedCareerTracks(year) || {})[r.trackId];
  const rung = tr && tr.rungs.find(x => x.level === r.level);
  return rung ? rung.title : null;
}

export function boardWageForRung(countryId, year, trackId, level) {
  const tr = (getMergedCareerTracks(year) || {})[trackId];
  if (!tr || !tr.rungs.length) return 0;
  const rung = tr.rungs.find(x => x.level === level) || tr.rungs[tr.rungs.length - 1];
  return marketMonthlyGross(countryId, year, trackId, rung.level);
}
export function boardRungTitle(year, trackId, level) {
  const tr = (getMergedCareerTracks(year) || {})[trackId];
  if (!tr || !tr.rungs.length) return null;
  return (tr.rungs.find(x => x.level === level) || tr.rungs[tr.rungs.length - 1]).title;
}

export function totalMonthlyIncomeLocal(p) {
  const c = p && p.career;
  if (!c) return 0;
  return Math.max(0, Number(c.monthlyIncomeNative) || 0) + Math.max(0, Number(c.holdingsIncomeLocal) || 0);
}

/* The job a parent holds, by wealth tier, so a parent saved without a title still reads from the board. */
const PARENT_TITLES = {
  father: { struggling: 'Technician', working: 'Technician', middle: 'Accountant', upper_middle: 'Senior Consultant', wealthy: 'Company Director', very_wealthy: 'Company Director' },
  mother: { struggling: 'School Teacher', working: 'School Teacher', middle: 'School Teacher', upper_middle: 'Specialist Physician', wealthy: 'Specialist Physician', very_wealthy: 'Specialist Physician' }
};
const RETIRED_PENSION_SHARE = 0.52; /* soulEngine's pension rule */

/* Bring one person's stored income onto the board. Returns true when it changed something. */
export function reconcilePersonIncome(S, p) {
  const c = p && p.career;
  if (!c || !p.alive || p.id === 'player' || c.wageModel === 1) return false;
  if (c.npcCompanyPayroll || c.businessEmployeeId) { c.wageModel = 1; return false; }
  const country = p.residenceCountry || S.country;
  const year = S.year;
  const isParent = p.role === 'father' || p.role === 'mother';
  const income = Number(c.monthlyIncomeNative) || 0;
  if (income <= 0) { return false; }
  /* A retired parent draws the pension rule on the last job's pay. */
  if (c.title === 'Retired') {
    if (!isParent) return false;
    const orig = PARENT_TITLES[p.role] && PARENT_TITLES[p.role][S.familyTier];
    const w = orig ? boardWageFor(country, year, orig) : 0;
    if (!(w > 0)) { c.wageModel = 1; return false; }
    const pension = Math.round(w * RETIRED_PENSION_SHARE);
    c.wageModel = 1;
    if (income > pension * 1.5) {
      c.holdingsIncomeLocal = Math.max(0, Math.round((Number(c.holdingsIncomeLocal) || 0) + income - pension));
      c.monthlyIncomeNative = pension;
      if (Number(c.previousIncomeLocal) > 0) c.previousIncomeLocal = Math.round(w);
      return true;
    }
    return false;
  }
  const trackHint = c.track || null;
  let w = boardWageFor(country, year, c.title, trackHint);
  if (!(w > 0) && isParent) w = boardWageFor(country, year, PARENT_TITLES[p.role] && PARENT_TITLES[p.role][S.familyTier], trackHint);
  if (!(w > 0)) return false;
  c.wageModel = 1;
  if (p.role === 'tenant') {
    if (c.monthlyIncomeNative === w) return false;
    c.monthlyIncomeNative = w;
    return true;
  }
  if (income <= w * 1.5) return false;
  const bt = boardTitleFor(c.title, year, trackHint);
  if (bt) c.title = bt;
  if (isParent) c.holdingsIncomeLocal = Math.max(0, Math.round((Number(c.holdingsIncomeLocal) || 0) + income - w));
  c.monthlyIncomeNative = w;
  return true;
}

/* Every living person whose income has not been put on the board yet. Idempotent: a flag on the person records it. */
export function reconcilePersonIncomes(S) {
  if (!S || !S.people) return 0;
  let n = 0;
  for (const p of Object.values(S.people)) { try { if (reconcilePersonIncome(S, p)) n++; } catch (_) {} }
  /* a tenant's landlord record carries the job and pay the card prints, read from the person */
  try {
    for (const prop of (S.housing && S.housing.properties) || []) {
      const t = prop && prop.landlord && prop.landlord.tenant;
      const person = t && S.people[t.personId];
      if (!(t && person && person.career)) continue;
      /* ONE PAY, TWO COPIES OF IT. The person's pay is the number the board sets and the late-rent rule reads; the
         tenant record's native and player-currency copies are derived from it here and written nowhere else.
         Before this only the native copy was brought back: findTenant and the rehire path each wrote the
         player-currency copy once, at the wage and exchange rate of that month, and nothing ever moved it again, so a
         sitting tenant kept the pay of the year he moved in. Karim Soliman's record read 112,069 a month (the old
         "1.6 times the rent he was found for" figure) against the board's 406 for the same nurse, 276 times out.
         Nothing that moves money reads either copy; the card is the only reader. */
      const native = Number(person.career.monthlyIncomeNative) || 0;
      const from = prop.country || person.residenceCountry || S.country;
      const local = Math.round(convertCurrency(native, from, S.country, S.year));
      if (Number(t.monthlyIncomeNative) !== native) t.monthlyIncomeNative = native;
      /* v676bc - THE TENANCY KEEPS NO PLAYER-CURRENCY COPY OF THE PAY. It was the copy that read 149,947 for a tenant on
         1,461 GBP and 112,069 for a nurse on 406 EGP: a second number in the save that the next reader believes. The person's
         pay is the one figure, and anything that wants it in the player's money converts it at the point of reading. */
      if (t.monthlyIncomeLocal !== undefined) delete t.monthlyIncomeLocal;
    }
  } catch (_) {}
  return n;
}

registerPersonIncomeHook(S => {
  reconcilePersonIncomes(S);
  /* Stored people records that the save cannot prove (see peopleRecordRepair). */
  try { repairPeopleFacts(S); } catch (_) {}
});
