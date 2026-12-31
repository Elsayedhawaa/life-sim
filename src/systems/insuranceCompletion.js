/* Weak20-A — insurance completion. The residuals audited on weak19:
   there was no life-insurance product at all; a business paid an
   "insurance and accounting" overhead every month and no claim path
   ever read it; a serious illness stopped earnings with no disability
   benefit behind it; diagnostic tests and fertility cycles charged
   full list beside a health policy that discounted checkups,
   treatment and operations; and a proper home repair demanded the
   whole bill in cash before the insurer's share came back (that last
   one is fixed in propertyLandlord.fixDamage, which now credits the
   claim first and gates on the player's own share).

   Everything priced here is MODELLED, labelled modelled wherever it
   is printed, and priced by ONE quote function per product: the
   button, the purchase refusal and the monthly settlement all read
   the same figure, so quote = charge by construction.

   No money printer, by design:
   - Life cover: underwriting declines an unmanaged serious
     condition; the first three months are a contestability window
     that returns premiums only, so cover bought on a deathbed pays
     back what was paid in, never the sum assured. Cancelling inside
     the month cover started charges that month (the weak12-B rule
     every other policy already carries). Two missed premiums lapse
     it (the settlement's premiumStep, shared with health/car/home).
   - Business cover: the claim is read off the insurance line the
     month actually charged (no line, no claim), the excess is one
     month of that line, the payout is capped, and one paid claim
     closes the door for twelve months. Expected payout sits well
     under the policy share of the line.
   - Disability: one waiting month unpaid, a per-episode month cap,
     an earnings offset, and never in the same month as the
     unemployment benefit.
   - Diagnostics/fertility: the private policy's existing waiting
     month applies (privateHealthCoverActive), so cover bought after
     a diagnosis does not discount that month's tests either. */
import { recordJournal, walletMove, privateHealthCoverActive } from '../core/schema.js';
import { hashSeed } from '../core/rng.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary, eraLocalCost, eraUsdCost, convertCurrency } from '../data/economy.js';
import { businessOverheads } from './businessOverheads.js';
import { MEDICAL_CONDITIONS } from '../data/institutions.js';

const periodOf = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 0);

/* ------------------------------------------------------------------ *
   Health-cover shares for the two bills that never read the policy.
   Diagnostics are ordinary medical care: the same shares as a
   checkup or an operation (private policy 75%, employer/public-plan
   cover 45%). Fertility treatment is the bill real policies most
   often exclude or cap, so the modelled share is deliberately
   partial (private 40%, employer 20%) and printed as modelled.
   Staff treatment at your own hospital covers diagnostics like any
   private-route care; it does not cover a fertility cycle. */
export function healthCoverShareFor(S, kind, staffEligible = false) {
  if (kind === 'fertility') {
    if (privateHealthCoverActive(S)) return { share: 0.40, label: 'your private health policy' };
    if (S.insurance?.employerHealth || (S.medical?.healthInsurance && !S.insurance?.health))
      return { share: 0.20, label: 'your health cover' };
    return { share: 0, label: '' };
  }
  if (privateHealthCoverActive(S)) return { share: 0.75, label: 'your private health policy' };
  if (staffEligible) return { share: 0.75, label: 'staff treatment at your own hospital' };
  if (S.insurance?.employerHealth || (S.medical?.healthInsurance && !S.insurance?.health))
    return { share: 0.45, label: 'your health cover' };
  return { share: 0, label: '' };
}

/* ------------------------------------------------------------------ *
   Life insurance. Sum assured is a multiple of the country's mid
   annual salary in the era's money (so a 1970 policy and a 2026
   policy are each sized to their own world); the premium is that sum
   times a modelled annual rate that rises with age, era mortality
   and recorded health. The rate is locked at purchase — a policy
   bought young keeps its young price, which is the real reason to
   buy young — and the sum assured is locked too. */
export const LIFE_TIERS = {
  basic: { label: 'Basic life cover', salaryMultiple: 2 },
  standard: { label: 'Standard life cover', salaryMultiple: 5 },
  large: { label: 'Large life cover', salaryMultiple: 10 },
};
export const LIFE_WAITING_MONTHS = 3;
const SERIOUS_IDS = new Set(['breast_cancer', 'lung_cancer', 'colon_cancer', 'cervical_cancer',
  'prostate_cancer', 'leukemia', 'heart_disease', 'heart_attack', 'stroke_recovery', 'copd',
  'ckd', 'dementia']);
export function unmanagedSeriousCondition(S) {
  return (S.medical?.conditions || []).find(c => SERIOUS_IDS.has(c.id)
    && !c.managed && c.treatmentStatus !== 'treated') || null;
}
export function lifeInsuranceQuote(S, tierKey) {
  const tier = LIFE_TIERS[tierKey];
  if (!tier) return null;
  const age = Number(S.player?.age) || 0;
  const midAnnual = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid, S.country, S.year);
  const sumAssured = Math.round(midAnnual * tier.salaryMultiple);
  /* Modelled annual rate per unit of cover: 0.12% at 25, compounding
     6% a year of age, capped at 3.5%; earlier eras carry higher
     mortality and thinner markets; a managed serious condition and
     poor recorded health load the price, they do not silently pass. */
  let rate = Math.min(0.035, 0.0012 * Math.pow(1.06, Math.max(0, age - 25)));
  rate *= S.year < 1980 ? 1.3 : S.year < 2000 ? 1.15 : 1;
  const managedSerious = (S.medical?.conditions || []).some(c => SERIOUS_IDS.has(c.id)
    && (c.managed || c.treatmentStatus === 'treated'));
  if (managedSerious) rate *= 1.3;
  const health = Number(S.player?.vitals?.health ?? 70);
  if (health < 50) rate *= 1.4;
  const monthlyPremium = Math.max(1, Math.round(sumAssured * rate / 12));
  return { tier: tierKey, label: tier.label, sumAssured, monthlyPremium,
    annualRatePct: Math.round(rate * 10000) / 100, modelled: true };
}
export function lifePolicy(S) {
  const p = S.insurance?.life;
  return p && typeof p === 'object' && LIFE_TIERS[p.tier] ? p : null;
}
/* The living spouse, else the eldest living child — the family order
   every death payout in this file prints (Weak29-C: death-in-service
   reads the same order, so the two payouts cannot name different
   people by different rules). */
export function familyBeneficiary(S) {
  const spouse = (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(x => x?.alive);
  if (spouse) return spouse;
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id]).filter(x => x?.alive);
  kids.sort((a, b) => (b.age || 0) - (a.age || 0));
  return kids[0] || null;
}
/* The beneficiary on the policy, else the family order above. */
export function lifeBeneficiary(S) {
  const p = lifePolicy(S);
  if (!p) return null;
  const named = p.beneficiaryId && S.people?.[p.beneficiaryId];
  if (named?.alive) return named;
  return familyBeneficiary(S);
}
export function setLifeInsurance(S, tierKey, beneficiaryId = null) {
  S.insurance = S.insurance || {};
  const age = Number(S.player?.age) || 0;
  if (age < 18) return { ok: false, msg: 'Life cover is for an adult. Your parents hold what is yours until you are 18.' };
  const current = lifePolicy(S);
  if (tierKey === 'none' || tierKey === null) {
    if (!current) return { ok: false, msg: 'You hold no life cover to cancel.' };
    /* Weak12-B rule, same as health/home/car: cover held inside a
       month is charged for that month, never free. */
    let note = '';
    if (current.sinceIdx === periodOf(S) && Number(current.paidThroughIdx || 0) < periodOf(S)) {
      walletMove(S, -current.monthlyPremium, 'Life insurance premium for the month cover was held', 'money');
      current.paidThroughIdx = periodOf(S);
      note = ` The premium for the month cover was held, ${formatMoney(current.monthlyPremium, S.country)}, is charged now.`;
    }
    S.insurance.life = null;
    recordJournal(S, `Cancelled ${current.label.toLowerCase()} (modelled). No payout stands behind your family from it now.${note}`, 'money');
    return { ok: true, msg: `Life cover: off.${note}` };
  }
  if (S.insurance.takafulFamily)
    return { ok: false, msg: 'You already hold family takaful. Cancel it first: life cover and family takaful cannot both pay for the same death.' };
  const quote = lifeInsuranceQuote(S, tierKey);
  if (!quote) return { ok: false, msg: 'Unknown life cover level.' };
  if (current?.tier === tierKey && (!beneficiaryId || beneficiaryId === current.beneficiaryId))
    return { ok: false, msg: `You already hold ${quote.label.toLowerCase()}: ${formatMoney(current.sumAssured, S.country)} to your beneficiary for ${formatMoney(current.monthlyPremium, S.country)} a month (modelled).` };
  if (age > 70) return { ok: false, msg: `New life cover is not sold past 70 in this modelled market; you are ${age}. Cover bought earlier runs to 80.` };
  const serious = unmanagedSeriousCondition(S);
  if (serious) return { ok: false, msg: `The insurer declined: ${String(serious.label || serious.id).toLowerCase()} is recorded and not under treatment, so new life cover is not sold against it (modelled underwriting). Treatment first, then apply again.` };
  if (beneficiaryId && !S.people?.[beneficiaryId]?.alive)
    return { ok: false, msg: 'That beneficiary is not a living person on your record.' };
  if (S.money.cash < quote.monthlyPremium)
    return { ok: false, msg: `${quote.label} costs ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, S.money.cash), S.country)} in cash.` };
  /* Raising cover restarts the contestability window on the whole
     sum: the window is what stops a deathbed purchase, and a raise
     is a new purchase of the difference. */
  S.insurance.life = { tier: tierKey, label: quote.label, sumAssured: quote.sumAssured,
    monthlyPremium: quote.monthlyPremium, sinceIdx: periodOf(S),
    paidThroughIdx: current?.paidThroughIdx || 0,
    premiumsPaid: current?.premiumsPaid || 0,
    beneficiaryId: beneficiaryId || current?.beneficiaryId || null, modelled: true };
  const ben = lifeBeneficiary(S);
  const benWords = ben ? ` It pays ${ben.fullName || ben.firstName} if you die.`
    : ' No living spouse or child is recorded, so with no beneficiary it would fall into your estate.';
  const msg = `${quote.label}: ${formatMoney(quote.sumAssured, S.country)} to your beneficiary for ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled, priced for age ${age} and your recorded health in ${S.year}).${benWords} The first ${LIFE_WAITING_MONTHS} months return premiums only; the full sum stands after that. Cover runs to age 80.`;
  recordJournal(S, `Took out ${quote.label.toLowerCase()} (modelled): ${formatMoney(quote.sumAssured, S.country)} for ${formatMoney(quote.monthlyPremium, S.country)} a month.${benWords}`, 'money');
  return { ok: true, msg };
}
/* What the policy pays if the player dies this month. Pure read: the
   estate record, the death journal and the hand-over all read this
   one figure. Inside the contestability window it is premiums back;
   past 80 the cover has ended; a lapsed policy is no policy. */
export function lifeInsurancePayout(S) {
  const p = lifePolicy(S);
  /* Weak31-A: family takaful pays through this same door when no
     life policy stands (the two cannot be held together), with the
     same waiting window returning contributions only. */
  if (!p) {
    const tk = S.insurance?.takafulFamily;
    if (!tk || typeof tk !== 'object' || !LIFE_TIERS[tk.tier]) return null;
    if ((Number(S.player?.age) || 0) > 80)
      return { amount: 0, ended: true, beneficiary: null, reason: 'cover ended at 80', takaful: true };
    const heldMonths = periodOf(S) - (Number(tk.sinceIdx) || periodOf(S));
    const beneficiary = familyBeneficiary(S);
    if (heldMonths < LIFE_WAITING_MONTHS)
      return { amount: Math.max(0, Math.round(tk.contributionsPaid || 0)), premiumsOnly: true,
        beneficiary, heldMonths, takaful: true };
    return { amount: Math.round(tk.sumAssured), premiumsOnly: false, beneficiary, heldMonths, takaful: true };
  }
  if ((Number(S.player?.age) || 0) > 80)
    return { amount: 0, ended: true, beneficiary: null, reason: 'cover ended at 80' };
  const heldMonths = periodOf(S) - (Number(p.sinceIdx) || periodOf(S));
  const beneficiary = lifeBeneficiary(S);
  if (heldMonths < LIFE_WAITING_MONTHS)
    return { amount: Math.max(0, Math.round(p.premiumsPaid || 0)), premiumsOnly: true,
      beneficiary, heldMonths };
  return { amount: Math.round(p.sumAssured), premiumsOnly: false, beneficiary, heldMonths };
}
/* Stamped once at death so the hand-over pays the printed figure
   even if people die between the death and the continuation. */
export function settleLifeInsuranceAtDeath(S) {
  if (S.lifeInsurancePayout) return S.lifeInsurancePayout;
  const pay = lifeInsurancePayout(S);
  if (!pay || !(pay.amount > 0)) return null;
  const ben = pay.beneficiary;
  S.lifeInsurancePayout = { amount: pay.amount, premiumsOnly: !!pay.premiumsOnly, takaful: !!pay.takaful,
    beneficiaryId: ben?.id || null, beneficiaryName: ben ? (ben.fullName || ben.firstName) : null,
    country: S.country, year: S.year, month: S.month, modelled: true };
  const coverName = pay.takaful ? 'Family takaful' : 'Life insurance';
  const backWords = pay.takaful ? 'contributions returned only because the cover was inside its first three months' : 'premiums returned only because the policy was inside its first three months';
  recordJournal(S, ben
    ? `${coverName} (modelled) pays ${formatMoney(pay.amount, S.country)} to ${S.lifeInsurancePayout.beneficiaryName}${pay.premiumsOnly ? `, ${backWords}` : ''}. It is the beneficiary's money, outside the estate the will divides.`
    : `${coverName} (modelled) pays ${formatMoney(pay.amount, S.country)}${pay.premiumsOnly ? `, ${backWords}` : ''}. No living beneficiary is recorded, so it falls into the estate.`, 'money');
  return S.lifeInsurancePayout;
}

/* ------------------------------------------------------------------ *
   Business insurance claim path. The overhead line already charges
   "insurance and accounting" monthly; the policy share of that line
   (modelled 35%, the rest is bookkeeping) now buys a claim: fire,
   theft or a liability bill, read deterministically off the business
   and month (the companyCompliance hash pattern, so a reload cannot
   re-roll it), excess one month of the line, insurer pays 85% of
   the rest up to a cap of 24 months of the line. The quote reads
   the same overhead function the month charges, so the excess and
   cap printed are the excess and cap settled. */
export const BUSINESS_POLICY_SHARE = 0.35;
export const BUSINESS_CLAIM_KINDS = {
  fire: 'a fire in the premises',
  theft: 'a break-in and stolen stock and equipment',
  liability: 'a customer injury claim the business had to settle',
};
export function businessInsuranceQuote(S, biz, chargedLine = null) {
  let line = chargedLine == null ? NaN : Number(chargedLine);
  if (!Number.isFinite(line)) {
    const oh = businessOverheads(S, biz, { takings: 0, goods: 0 });
    line = Number((oh.lines || []).find(l => l.id === 'insurance')?.amount) || 0;
  }
  const book = biz?.figuresCurrency || biz?.country || S.country;
  return { line: Math.round(line), policyPremium: Math.round(line * BUSINESS_POLICY_SHARE),
    excess: Math.round(line), cap: Math.round(line * 24), paysShare: 0.85,
    book, modelled: true };
}
/* Settles one month's claim into the P&L the wrapper already built:
   the claim is a negative cost, so revenue - costs = profit still
   closes, and tax is restruck by the caller on the new profit.
   Returns the claim record or null. One paid claim per business per
   twelve months; a business in its first two months has paid too
   little premium to claim (the waiting rule that closes
   buy-claim-cancel on a shell business). */
export function settleBusinessInsuranceClaim(S, biz, pl) {
  if (!biz || biz.dead || !pl) return null;
  const now = periodOf(S);
  biz.insuranceClaims = biz.insuranceClaims || { history: [], lastMonth: null, lastPaidIdx: null };
  const rec = biz.insuranceClaims;
  if (rec.lastMonth === now) return pl.insuranceClaim || null;
  rec.lastMonth = now;
  const chargedLine = (pl.overheads || []).find(l => l.id === 'insurance')?.amount;
  if (chargedLine == null) return null; /* no line charged this month, no cover bought */
  const q = businessInsuranceQuote(S, biz, chargedLine);
  if (!(q.line > 0)) return null;
  const foundedIdx = (Number(biz.foundedYear) || S.year) * 12 + (Number(biz.foundedMonth) || S.month);
  if (now - foundedIdx < 2) return null;
  if (rec.lastPaidIdx != null && now - rec.lastPaidIdx < 12) return null;
  /* Modelled frequency 1.2% of months; severity 4-14 months of the
     insurance line. Expected payout is a small share of the policy
     premium inside the line, never a printer. */
  const roll = hashSeed(`${biz.id}|business-insurance|${now}`) % 1000;
  if (roll >= 12) return null;
  const kinds = Object.keys(BUSINESS_CLAIM_KINDS);
  const kind = kinds[hashSeed(`${biz.id}|business-insurance-kind|${now}`) % kinds.length];
  const severityMonths = 4 + (hashSeed(`${biz.id}|business-insurance-size|${now}`) % 11);
  const gross = Math.round(q.line * severityMonths);
  const claim = Math.min(q.cap, Math.round(Math.max(0, gross - q.excess) * q.paysShare));
  if (!(claim > 0)) return null;
  const entry = { year: S.year, month: S.month, kind, gross, excess: q.excess,
    claim, yourShare: gross - claim, line: q.line, modelled: true };
  rec.history.unshift(entry);
  rec.history = rec.history.slice(0, 24);
  rec.lastPaidIdx = now;
  pl.insuranceClaim = entry;
  pl.other = Math.round((Number(pl.other) || 0) - claim);
  pl.costs = Math.max(0, Math.round((Number(pl.costs) || 0) - claim));
  pl.profit = Math.round((Number(pl.revenue) || 0) - pl.costs);
  recordJournal(S, `${biz.name}: ${BUSINESS_CLAIM_KINDS[kind]} cost ${formatMoney(gross, q.book)}. The business policy inside its insurance overhead paid ${formatMoney(claim, q.book)} (85% after the first ${formatMoney(q.excess, q.book)} the business pays itself, the excess; modelled). The business carried ${formatMoney(entry.yourShare, q.book)}.`, 'business');
  return entry;
}

/* ------------------------------------------------------------------ *
   Disability / incapacity benefit. Weak20-A built the first version;
   Weak23-A audited it and proved the residuals before fixing:
   - incapacity read only the twelve staged serious conditions, so
     unmanaged severe depression, bipolar disorder, epilepsy or type 1
     diabetes at health 40 opened nothing;
   - a person who had never worked drew a full contributory benefit
     (US SSDI / Indian ESIC) on an invented mid-salary wage base;
   - schemes paid in 1965 in countries whose scheme of this kind is
     modelled as starting later (UAE, Saudi, Brazil, Netherlands...);
   - the quoted amount floated: a low-wage worker quoted 1,800 EGP
     drew 8,000 the month after losing the job, because the wage base
     fell back to mid salary;
   - the final unemployment month paid BOTH benefits, because the
     settlement decremented unemployment to null before this check;
   - business and creator earnings were never offset, only a wage.
   Modelled country gates in the shape of the unemployment table:
   share of gross pay, a 2026 cap era-scaled, a per-episode month cap,
   and the gates that are real in shape — Gulf monthly disability pay
   is a citizen scheme (an expatriate gets end-of-service money, not
   a monthly benefit), Singapore has no general state disability
   income scheme; for the Gulf citizen schemes the citizenship gate
   is the gate. basis:'contributory' schemes need a recorded work
   history (a modelled 12 recorded months, the unemployment rule's
   shape); basis:'residence' schemes pay on residence/citizenship
   without one. fromYear is when a scheme of this kind is modelled
   as first existing there; the modern name in the note is not
   claimed for earlier years. Every figure is modelled and labelled
   modelled wherever printed; no number here is a sourced rate. */
export const DISABILITY_BENEFIT = {
  egy: { share: 0.60, cap2026: 8000, months: 12, basis: 'residence', note: 'modelled on Egyptian social-insurance disability pension and assistance rules' },
  sau: { share: 0.60, cap2026: 9000, months: 12, basis: 'residence', citizenOnly: true, fromYear: 1973, note: 'modelled: Saudi GOSI disability is a citizen scheme' },
  uae: { share: 0.60, cap2026: 10000, months: 12, basis: 'residence', citizenOnly: true, fromYear: 1999, note: 'modelled: UAE pension/disability cover is a citizen scheme; expatriates rely on employer cover' },
  gbr: { share: 0.35, cap2026: 1400, months: 24, basis: 'residence', note: 'modelled on UK ESA/Universal Credit limited-capability rates' },
  usa: { share: 0.55, cap2026: 3800, months: 24, basis: 'contributory', note: 'modelled on US SSDI average replacement' },
  deu: { share: 0.65, cap2026: 3200, months: 24, basis: 'contributory', note: 'modelled on German Erwerbsminderungsrente' },
  fra: { share: 0.50, cap2026: 2200, months: 24, basis: 'contributory', note: 'modelled on French pension d\u2019invalidit\u00e9' },
  nld: { share: 0.70, cap2026: 4200, months: 24, basis: 'contributory', fromYear: 1967, note: 'modelled on Dutch WIA' },
  che: { share: 0.60, cap2026: 4500, months: 24, basis: 'residence', note: 'modelled on Swiss IV disability pension' },
  swe: { share: 0.65, cap2026: 30000, months: 24, basis: 'residence', note: 'modelled on Swedish sjukers\u00e4ttning' },
  can: { share: 0.55, cap2026: 2000, months: 24, basis: 'contributory', fromYear: 1966, note: 'modelled on Canada Pension Plan disability' },
  aus: { share: 0.40, cap2026: 2600, months: 24, basis: 'residence', note: 'modelled on Australian Disability Support Pension' },
  jpn: { share: 0.55, cap2026: 220000, months: 24, basis: 'contributory', fromYear: 1961, note: 'modelled on Japanese disability pension' },
  ita: { share: 0.60, cap2026: 2000, months: 24, basis: 'contributory', note: 'modelled on Italian invalidity allowance' },
  bra: { share: 0.60, cap2026: 4200, months: 18, basis: 'contributory', fromYear: 1966, note: 'modelled on Brazilian aux\u00edlio por incapacidade' },
  ind: { share: 0.50, cap2026: 30000, months: 12, basis: 'contributory', note: 'modelled on ESIC disablement benefit for insured workers' },
  tur: { share: 0.55, cap2026: 45000, months: 18, basis: 'contributory', note: 'modelled on Turkish malull\u00fck ayl\u0131\u011f\u0131' },
  sgp: null, /* no general state disability income scheme */
};
export const DISABILITY_CONTRIBUTION_MONTHS = 12; /* modelled, the unemployment rule's shape */
/* Recorded work, read off the records the game already keeps: closed
   and open job-history spans, and the current job's own tenure where
   history is thinner than the job (an old save's job predates the
   history record). Nothing is invented: no record, no months. */
export function recordedWorkMonths(S) {
  const now = periodOf(S);
  let closed = 0, open = 0;
  for (const j of S.career?.jobHistory || []) {
    if (!j || j.startYear == null) continue;
    const from = (Number(j.startYear) || 0) * 12 + (Number(j.startMonth) || 1);
    const to = j.endYear == null ? now : (Number(j.endYear) || 0) * 12 + (Number(j.endMonth) || 1);
    const span = Math.max(0, to - from);
    if (j.endYear == null) open = Math.max(open, span); else closed += span;
  }
  const job = S.career?.job;
  let tenure = 0;
  if (job) {
    tenure = Math.max(Number(job.monthsAtFirm) || 0, Number(job.monthsInRole) || 0);
    if (job.startYear != null)
      tenure = Math.max(tenure, now - ((Number(job.startYear) || 0) * 12 + (Number(job.startMonth) || 1)));
  }
  return closed + Math.max(open, tenure);
}
const severityOf = c => c?.severity || MEDICAL_CONDITIONS.find(x => x.id === c?.id)?.severity || null;
/* Incapacity is a recorded condition that stops work, in the record's
   own words: a staged serious condition, or any severe/critical
   condition (severe depression and bipolar disorder included — mental
   incapacity is incapacity), unmanaged or with poor recorded health;
   or a recent injury crash with poor recorded health. A managed
   condition with fair health opens nothing. Weak29-C: one read for
   the state disability benefit and the private income-protection
   policy, so the two can never disagree about whether the record
   stops work; their gates (country scheme vs bought policy) stay
   their own. */
export function incapacityRecord(S) {
  const health = Number(S.player?.vitals?.health ?? 70);
  const incapacity = (S.medical?.conditions || []).find(c =>
    (SERIOUS_IDS.has(c.id) || ['severe', 'critical'].includes(severityOf(c)))
    && ((!c.managed && c.treatmentStatus !== 'treated') || health < 45)) || null;
  const now = periodOf(S);
  const injury = (S.carCrashes || []).some(c => c.injury
    && now - ((Number(c.year) || 0) * 12 + (Number(c.month) || 0)) <= 6) && health < 60;
  return { incapacity, injury,
    episodeKey: incapacity ? `cond:${incapacity.id}:${incapacity.sinceYear || S.year}`
      : injury ? 'injury' : null,
    reason: incapacity ? String(incapacity.label || incapacity.id).toLowerCase()
      : injury ? 'your crash injuries' : null };
}
export function disabilityEligibility(S) {
  if ((Number(S.player?.age) || 0) < 18 || (Number(S.player?.age) || 0) >= 67) return null;
  if (S.career?.retired) return null;
  const rule = DISABILITY_BENEFIT[S.country];
  if (!rule) return null;
  if (rule.fromYear && S.year < rule.fromYear) return null;
  if (rule.citizenOnly && !(S.legal?.citizenships || []).includes(S.country)) return null;
  const workMonths = recordedWorkMonths(S);
  if (rule.basis === 'contributory' && workMonths < DISABILITY_CONTRIBUTION_MONTHS) return null;
  const { incapacity, injury } = incapacityRecord(S);
  if (!incapacity && !injury) return null;
  const midMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year);
  /* The wage base is the wage on record — the current job, else the
     last job lost — never an invented mid salary for someone whose
     recorded wage was lower. Mid salary is only the residence-basis
     fallback for a person with no wage on record at all. */
  const recordedWage = Math.max(Number(S.career?.job?.monthlyGross) || 0,
    Number(S.career?.jobLoss?.lastJob?.monthlyGross) || 0);
  const wageBase = Math.min(recordedWage || midMonthly, midMonthly * 2);
  const cap = eraLocalCost(rule.cap2026, S.country, S.year);
  const amount = Math.max(0, Math.round(Math.min(wageBase * rule.share, cap)));
  if (!(amount > 0)) return null;
  return { amount, months: rule.months, note: rule.note, basis: rule.basis,
    workMonths,
    episodeKey: incapacity ? `cond:${incapacity.id}:${incapacity.sinceYear || S.year}` : 'injury',
    reason: incapacity ? String(incapacity.label || incapacity.id).toLowerCase() : 'your crash injuries',
    modelled: true };
}
/* Earnings that reduce the benefit, the unemployment rule's shape:
   a wage, business profit that landed this month, creator income,
   and gig pay the settlement passes in. Above a tenth of the
   benefit, earnings reduce it pound for pound, so the benefit never
   pays in full beside full earnings of any kind. */
function disabilityEarnings(S, gigGrossThisMonth = 0) {
  const wage = S.career?.employed ? Math.round(Number(S.career?.job?.monthlyGross) || 0) : 0;
  const business = (S.career?.businesses || [])
    .filter(b => b && !b.dead && b.lastPL && b.lastPL.year === S.year && b.lastPL.month === S.month && b.lastPL.profit > 0)
    .reduce((n, b) => n + convertCurrency(b.lastPL.profit, b.figuresCurrency || b.country || S.country, S.country, S.year), 0);
  const creator = Math.max(0, Number(S.creatorChannel?.monthlyIncomeLocal) || 0);
  return Math.max(0, Math.round(wage + business + creator + (Number(gigGrossThisMonth) || 0)));
}
/* The one quote: what the panel prints, what the opening journal
   names and what the settlement pays are this figure. An open
   episode keeps the amount it opened at (locked on the save), so
   losing a job cannot raise the benefit above its quote. Pure read:
   quoting never opens, waits or pays anything. */
export function disabilityBenefitQuote(S, opts = {}) {
  const elig = disabilityEligibility(S);
  if (!elig) return null;
  const now = periodOf(S);
  const st = S.disabilityBenefit || {};
  const sameEpisode = st.episodeKey === elig.episodeKey && now - (Number(st.lastIdx) || 0) <= 12;
  const amount = sameEpisode && Number(st.amount) > 0 ? Math.round(st.amount) : elig.amount;
  const waiting = !sameEpisode || now === st.waitedFrom;
  const monthsPaid = sameEpisode ? (Number(st.monthsPaid) || 0) : 0;
  const capped = monthsPaid >= elig.months;
  const sickLeave = !!(S.career?.employed && S.career?.job?.actionState?.sickLeavePeriod === now);
  const unemployment = !!(opts.unemploymentPaidThisMonth
    || (S.career?.unemployment?.monthsLeft > 0 && !S.career?.employed));
  const earnings = disabilityEarnings(S, opts.gigGrossThisMonth);
  const earningsOffset = Math.max(0, earnings - Math.round(amount * 0.10));
  const blockedBy = waiting ? 'waiting month' : capped ? 'episode cap'
    : unemployment ? 'unemployment benefit' : sickLeave ? 'sick leave' : null;
  const payable = blockedBy ? 0 : Math.max(0, amount - earningsOffset);
  return { ...elig, amount, waiting, monthsPaid, capped, sickLeave, unemployment,
    earnings, earningsOffset, blockedBy, payable };
}
/* One waiting month unpaid at the start of an episode, then the
   benefit while eligibility holds, to the episode cap. The state
   record is the anti-printer: months paid and the locked amount are
   counted on the save, an episode that ends and restarts inside a
   year keeps its count, and the settlement never pays it beside
   unemployment benefit (including unemployment's final month, which
   the caller stamps) or in a recorded sick-leave month. */
export function settleDisabilityBenefit(S, opts = {}) {
  const elig = disabilityEligibility(S);
  const now = periodOf(S);
  if (!elig) {
    if (S.disabilityBenefit?.active) {
      recordJournal(S, `Your disability benefit for ${S.disabilityBenefit.reason || 'the recorded condition'} has ended in ${S.year}: the recorded condition no longer stops you working.`, 'money');
      S.disabilityBenefit.active = false;
    }
    return 0;
  }
  const st = S.disabilityBenefit = S.disabilityBenefit || {};
  if (st.episodeKey !== elig.episodeKey || now - (Number(st.lastIdx) || 0) > 12) {
    st.episodeKey = elig.episodeKey;
    st.monthsPaid = 0;
    st.waitedFrom = now;
    st.amount = elig.amount;
    st.capNoted = false;
    st.reason = elig.reason;
    st.active = true;
    recordJournal(S, `Disability benefit opens for ${elig.reason}: one waiting month unpaid, then ${formatMoney(elig.amount, S.country)} a month for up to ${elig.months} months while the record holds, reduced by earnings above a tenth of it and never beside unemployment benefit or in a sick-leave month.`, 'money');
  }
  /* Old save: an episode opened before the amount was locked adopts
     today's eligible figure once and keeps it from then on. */
  if (!(Number(st.amount) > 0)) st.amount = elig.amount;
  st.lastIdx = now;
  st.active = true;
  const quote = disabilityBenefitQuote(S, opts);
  if (quote.capped && !st.capNoted) {
    st.capNoted = true;
    recordJournal(S, `Your disability benefit has reached its ${elig.months}-month episode cap and stops. The condition is still on your record; treatment is the road back.`, 'money');
  }
  if (quote.payable > 0) st.monthsPaid = (Number(st.monthsPaid) || 0) + 1;
  return quote.payable;
}
export { convertCurrency };

/* ================================================================== *
   Weak29-C — protection insurance completion. Audited on weak28
   (d4424b0a) before building: life, business and disability cover
   stand above (weak20), health/car/home claims stand (weak15), and
   travel insurance stands in debtReliefTravel (weak28) — but there
   was no critical-illness product, no private income protection, no
   death-in-service employer benefit, and no pet insurance at all.
   Everything here is MODELLED, labelled modelled wherever printed,
   and priced by ONE quote function per product: the button, the
   refusal and the settlement read the same figure, so quote =
   charge and quote = settlement by construction.

   No money printer, by design:
   - Critical illness: a named diagnosis recorded before purchase is
     excluded by name on the policy; an unmanaged serious condition
     is declined outright (the life rule); a diagnosis first seen
     inside the three-month waiting period pays nothing and is then
     excluded; one payout ends the policy. Cancelling inside the
     month cover started charges that month, and two missed premiums
     lapse it (the settlement's premiumStep, shared with life).
   - Income protection: sold only against a recorded wage, the
     benefit is locked to that wage, an incapacity episode already
     running at purchase is excluded, the deferred period is unpaid,
     and the month's wage, sick pay, disability benefit and
     unemployment benefit all come off it — it tops income up to its
     share of the wage, it never pays in full beside full pay.
   - Death in service: not bought, so nothing to farm; it stands
     only while employed, at a modelled multiple of the recorded
     salary, and pays the family order the life policy prints.
   - Pet insurance: one recorded vet bill is the only claim there
     is, excess and yearly limit and two claims a year cap it, a
     waiting month (six where the animal was already unwell at
     purchase) stands first, and the premium bills monthly or the
     policy lapses like every other. */

/* ------------------------------------------------------------------ *
   Critical illness cover. The sum is a multiple of the country's
   mid annual salary in the era's money (the life shape); the
   premium is that sum times a modelled annual rate that rises with
   age, with the term bought and with recorded health, locked at
   purchase. The product is modelled as reaching these markets in
   1985 — before that it is not sold, plainly — and the 1985-99
   market is thin, so it prices higher. Cover ends at the term or
   at 70, whichever comes first. */
export const CRITICAL_TIERS = {
  basic: { label: 'Basic critical illness cover', salaryMultiple: 1, termYears: 10 },
  standard: { label: 'Standard critical illness cover', salaryMultiple: 2, termYears: 20 },
  large: { label: 'Large critical illness cover', salaryMultiple: 4, termYears: 25 },
};
export const CRITICAL_WAITING_MONTHS = 3;
export const CRITICAL_FROM_YEAR = 1985;
/* The named diagnoses, read off the medical record's own condition
   ids: the cancers, a heart attack, a stroke, kidney failure. A
   condition not named here never pays, however serious it is. */
export const CRITICAL_CONDITION_IDS = ['breast_cancer', 'lung_cancer', 'colon_cancer',
  'cervical_cancer', 'prostate_cancer', 'leukemia', 'heart_attack', 'stroke_recovery', 'ckd'];
const CRITICAL_IDS = new Set(CRITICAL_CONDITION_IDS);
export function criticalIllnessQuote(S, tierKey) {
  const tier = CRITICAL_TIERS[tierKey];
  if (!tier) return null;
  const age = Number(S.player?.age) || 0;
  const midAnnual = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid, S.country, S.year);
  const sumAssured = Math.round(midAnnual * tier.salaryMultiple);
  /* Modelled annual rate per unit of cover: 0.35% at 25, compounding
     7% a year of age, capped at 6%; a longer term locks the price
     for longer, so it prices higher; the thin 1985-99 market and a
     managed serious condition and poor recorded health load it. */
  let rate = Math.min(0.06, 0.0035 * Math.pow(1.07, Math.max(0, age - 25)));
  rate *= 1 + (tier.termYears - 10) * 0.015;
  if (S.year < 2000) rate *= 1.2;
  const managedSerious = (S.medical?.conditions || []).some(c => SERIOUS_IDS.has(c.id)
    && (c.managed || c.treatmentStatus === 'treated'));
  if (managedSerious) rate *= 1.3;
  const health = Number(S.player?.vitals?.health ?? 70);
  if (health < 50) rate *= 1.4;
  const monthlyPremium = Math.max(1, Math.round(sumAssured * rate / 12));
  const endsAge = Math.min(70, age + tier.termYears);
  return { tier: tierKey, label: tier.label, sumAssured, monthlyPremium,
    termYears: tier.termYears, endsAge,
    annualRatePct: Math.round(rate * 10000) / 100, modelled: true };
}
export function criticalPolicy(S) {
  const p = S.insurance?.critical;
  return p && typeof p === 'object' && CRITICAL_TIERS[p.tier] ? p : null;
}
export function setCriticalIllness(S, tierKey) {
  S.insurance = S.insurance || {};
  const age = Number(S.player?.age) || 0;
  if (age < 18) return { ok: false, msg: 'Critical illness cover is for an adult. Your parents hold what is yours until you are 18.' };
  const current = criticalPolicy(S);
  if (tierKey === 'none' || tierKey === null) {
    if (!current) return { ok: false, msg: 'You hold no critical illness cover to cancel.' };
    let note = '';
    if (current.sinceIdx === periodOf(S) && Number(current.paidThroughIdx || 0) < periodOf(S)) {
      walletMove(S, -current.monthlyPremium, 'Critical illness premium for the month cover was held', 'money');
      current.paidThroughIdx = periodOf(S);
      note = ` The premium for the month cover was held, ${formatMoney(current.monthlyPremium, S.country)}, is charged now.`;
    }
    S.insurance.critical = null;
    recordJournal(S, `Cancelled ${current.label.toLowerCase()} (modelled). No payout stands behind a serious diagnosis now.${note}`, 'money');
    return { ok: true, msg: `Critical illness cover: off.${note}` };
  }
  const quote = criticalIllnessQuote(S, tierKey);
  if (!quote) return { ok: false, msg: 'Unknown critical illness cover level.' };
  if (current?.tier === tierKey)
    return { ok: false, msg: `You already hold ${quote.label.toLowerCase()}: ${formatMoney(current.sumAssured, S.country)} on a named serious diagnosis for ${formatMoney(current.monthlyPremium, S.country)} a month (modelled).` };
  if (S.year < CRITICAL_FROM_YEAR)
    return { ok: false, msg: `Critical illness cover is not sold here in ${S.year}; in this modelled market it arrives in ${CRITICAL_FROM_YEAR}.` };
  if (age > 60) return { ok: false, msg: `New critical illness cover is not sold past 60 in this modelled market; you are ${age}. Cover bought earlier runs to its term or 70.` };
  const serious = unmanagedSeriousCondition(S);
  if (serious) return { ok: false, msg: `The insurer declined: ${String(serious.label || serious.id).toLowerCase()} is recorded and not under treatment, so new critical illness cover is not sold against it (modelled underwriting). Treatment first, then apply again.` };
  if (S.money.cash < quote.monthlyPremium)
    return { ok: false, msg: `${quote.label} costs ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, S.money.cash), S.country)} in cash.` };
  /* A named diagnosis already on the record is excluded by name: the
     policy can still be bought for the other named illnesses, and
     the exclusion is printed before the money moves. Raising cover
     is a new purchase: the waiting period and the exclusions are
     read again from today. */
  const excluded = (S.medical?.conditions || []).filter(c => CRITICAL_IDS.has(c.id));
  S.insurance.critical = { tier: tierKey, label: quote.label, sumAssured: quote.sumAssured,
    monthlyPremium: quote.monthlyPremium, termYears: quote.termYears, endsAge: quote.endsAge,
    sinceIdx: periodOf(S), paidThroughIdx: current?.paidThroughIdx || 0,
    premiumsPaid: current?.premiumsPaid || 0,
    excludedIds: excluded.map(c => c.id), seenDiagnoses: {}, paidClaim: null, modelled: true };
  const excludedWords = excluded.length
    ? ` ${excluded.map(c => String(c.label || c.id).toLowerCase()).join(' and ')} ${excluded.length === 1 ? 'is' : 'are'} already on your record, so ${excluded.length === 1 ? 'it is' : 'they are'} excluded: this policy never pays for ${excluded.length === 1 ? 'it' : 'them'}.`
    : '';
  const msg = `${quote.label}: ${formatMoney(quote.sumAssured, S.country)} paid to you on a named serious diagnosis — a cancer, a heart attack, a stroke or kidney failure — for ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled, priced for age ${age} and a ${quote.termYears}-year term in ${S.year}). A diagnosis in the first ${CRITICAL_WAITING_MONTHS} months pays nothing.${excludedWords} One payout ends the policy. Cover runs to age ${quote.endsAge}.`;
  recordJournal(S, `Took out ${quote.label.toLowerCase()} (modelled): ${formatMoney(quote.sumAssured, S.country)} for ${formatMoney(quote.monthlyPremium, S.country)} a month.${excludedWords}`, 'money');
  return { ok: true, msg };
}
/* The one claim quote: what the panel would print and what the
   settlement pays are this figure, and every refusal is plain.
   Pure read — quoting never stamps, pays or ends anything. The
   diagnosis month is the month the settlement first saw the
   condition on the record (seenDiagnoses), or this month where it
   has not been seen yet. */
export function criticalIllnessClaimQuote(S, conditionId) {
  const p = criticalPolicy(S);
  if (!p) return { ok: false, payout: 0, msg: 'You hold no critical illness cover; there is nothing to claim on.' };
  const cond = (S.medical?.conditions || []).find(c => c.id === conditionId);
  const label = String(cond?.label || conditionId).toLowerCase();
  if (!CRITICAL_IDS.has(conditionId))
    return { ok: false, payout: 0, msg: `${label} is not one of the named illnesses on this policy (modelled), so it pays nothing. The named illnesses are the cancers, a heart attack, a stroke and kidney failure.` };
  if (!cond)
    return { ok: false, payout: 0, msg: `${label} is not on your medical record, so there is no diagnosis to claim on.` };
  if (p.paidClaim)
    return { ok: false, payout: 0, msg: 'This policy already paid its one claim and ended (modelled).' };
  if ((Number(S.player?.age) || 0) > p.endsAge)
    return { ok: false, payout: 0, msg: `This cover ended at age ${p.endsAge} (modelled), so a diagnosis now pays nothing.` };
  if ((p.excludedIds || []).includes(conditionId))
    return { ok: false, payout: 0, preExisting: true,
      msg: `Claim refused: ${label} was already on your record when this policy started, so it is excluded as pre-existing (modelled). The policy still stands for the other named illnesses.` };
  const seenIdx = Number(p.seenDiagnoses?.[conditionId]);
  const diagnosisIdx = Number.isFinite(seenIdx) && seenIdx > 0 ? seenIdx : periodOf(S);
  const heldAtDiagnosis = diagnosisIdx - (Number(p.sinceIdx) || periodOf(S));
  if (heldAtDiagnosis < CRITICAL_WAITING_MONTHS)
    return { ok: false, payout: 0, waiting: true, heldAtDiagnosis,
      msg: `Claim refused: ${label} was diagnosed inside the first ${CRITICAL_WAITING_MONTHS} months of this policy, the waiting period, so it pays nothing and is excluded from here (modelled). The policy still stands for the other named illnesses.` };
  return { ok: true, payout: Math.round(p.sumAssured), conditionId, label, modelled: true,
    msg: `Critical illness claim (modelled): ${label} is a named illness diagnosed after the waiting period, so the policy pays ${formatMoney(p.sumAssured, S.country)} and ends.` };
}
/* Monthly settlement: stamp each named diagnosis the first month it
   is seen, refuse a waiting-period diagnosis once and exclude it,
   and pay the one claim the quote allows. A diagnosis the record
   held before purchase was excluded at purchase and is never
   re-read here. */
export function settleCriticalIllness(S) {
  const p = criticalPolicy(S);
  if (!p || p.paidClaim) return 0;
  if ((Number(S.player?.age) || 0) > p.endsAge) return 0;
  p.seenDiagnoses = p.seenDiagnoses || {};
  p.excludedIds = p.excludedIds || [];
  for (const cond of S.medical?.conditions || []) {
    if (!CRITICAL_IDS.has(cond.id) || p.excludedIds.includes(cond.id)) continue;
    if (!p.seenDiagnoses[cond.id]) p.seenDiagnoses[cond.id] = periodOf(S);
    const q = criticalIllnessClaimQuote(S, cond.id);
    if (q.waiting) {
      p.excludedIds.push(cond.id);
      recordJournal(S, q.msg, 'money');
      continue;
    }
    if (q.ok) {
      p.paidClaim = { conditionId: cond.id, amount: q.payout, year: S.year, month: S.month };
      walletMove(S, q.payout, `Critical illness payout, ${q.label} (modelled)`, 'money');
      recordJournal(S, q.msg, 'money');
      S.insurance.critical = null;
      return q.payout;
    }
  }
  return 0;
}

/* ------------------------------------------------------------------ *
   Income protection: a private policy that replaces a share of the
   recorded wage while a recorded condition stops work, after a
   deferred period. The benefit is locked to the wage at purchase
   (capped at twice the country's mid monthly salary, the disability
   wage-base shape); the premium is a modelled share of that benefit
   rising with age, cheaper for a longer deferred period. Modelled
   as reaching these markets in 1970. Cover runs to 65. */
export const INCOME_TIERS = {
  basic: { label: 'Basic income protection', share: 0.50, deferredMonths: 3 },
  standard: { label: 'Standard income protection', share: 0.60, deferredMonths: 1 },
  large: { label: 'Large income protection', share: 0.70, deferredMonths: 1 },
};
export const INCOME_FROM_YEAR = 1970;
export const INCOME_EPISODE_CAP_MONTHS = 24;
export function incomeProtectionQuote(S, tierKey) {
  const tier = INCOME_TIERS[tierKey];
  if (!tier) return null;
  const age = Number(S.player?.age) || 0;
  const wage = Math.round(Number(S.career?.job?.monthlyGross) || 0);
  const midMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year);
  const wageBase = Math.min(wage, Math.round(midMonthly * 2));
  const monthlyBenefit = Math.round(wageBase * tier.share);
  /* Modelled premium: 2.2% of the monthly benefit at 30, compounding
     4% a year of age, capped at 12%; a three-month deferred period
     prices at 55% of a one-month one; poor recorded health loads. */
  let rate = Math.min(0.12, 0.022 * Math.pow(1.04, Math.max(0, age - 30)));
  if (tier.deferredMonths >= 3) rate *= 0.55;
  const health = Number(S.player?.vitals?.health ?? 70);
  if (health < 50) rate *= 1.4;
  const monthlyPremium = Math.max(1, Math.round(monthlyBenefit * rate));
  return { tier: tierKey, label: tier.label, share: tier.share,
    deferredMonths: tier.deferredMonths, wageBase, monthlyBenefit,
    monthlyPremium, premiumRatePct: Math.round(rate * 10000) / 100, modelled: true };
}
export function incomePolicy(S) {
  const p = S.insurance?.income;
  return p && typeof p === 'object' && INCOME_TIERS[p.tier] ? p : null;
}
export function setIncomeProtection(S, tierKey) {
  S.insurance = S.insurance || {};
  const age = Number(S.player?.age) || 0;
  if (age < 18) return { ok: false, msg: 'Income protection is for an adult with a wage. Your parents hold what is yours until you are 18.' };
  const current = incomePolicy(S);
  if (tierKey === 'none' || tierKey === null) {
    if (!current) return { ok: false, msg: 'You hold no income protection to cancel.' };
    let note = '';
    if (current.sinceIdx === periodOf(S) && Number(current.paidThroughIdx || 0) < periodOf(S)) {
      walletMove(S, -current.monthlyPremium, 'Income protection premium for the month cover was held', 'money');
      current.paidThroughIdx = periodOf(S);
      note = ` The premium for the month cover was held, ${formatMoney(current.monthlyPremium, S.country)}, is charged now.`;
    }
    S.insurance.income = null;
    recordJournal(S, `Cancelled ${current.label.toLowerCase()} (modelled). No private pay stands behind a condition that stops you working now.${note}`, 'money');
    return { ok: true, msg: `Income protection: off.${note}` };
  }
  const quote = incomeProtectionQuote(S, tierKey);
  if (!quote) return { ok: false, msg: 'Unknown income protection level.' };
  if (current?.tier === tierKey)
    return { ok: false, msg: `You already hold ${quote.label.toLowerCase()}: ${formatMoney(current.monthlyBenefit, S.country)} a month after ${current.deferredMonths} deferred month${current.deferredMonths === 1 ? '' : 's'} for ${formatMoney(current.monthlyPremium, S.country)} a month (modelled).` };
  if (S.year < INCOME_FROM_YEAR)
    return { ok: false, msg: `Income protection is not sold here in ${S.year}; in this modelled market it arrives in ${INCOME_FROM_YEAR}.` };
  if (age > 60) return { ok: false, msg: `New income protection is not sold past 60 in this modelled market; you are ${age}. Cover bought earlier runs to 65.` };
  if (!S.career?.employed || !(quote.wageBase > 0))
    return { ok: false, msg: 'Income protection replaces a recorded wage, and no wage is on your record. It is sold while you are employed.' };
  if (S.money.cash < quote.monthlyPremium)
    return { ok: false, msg: `${quote.label} costs ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, S.money.cash), S.country)} in cash.` };
  /* An incapacity episode already running is excluded by its key:
     cover bought after the condition stopped work never pays for
     that episode, and the exclusion is printed before money moves. */
  const running = incapacityRecord(S);
  S.insurance.income = { tier: tierKey, label: quote.label, share: quote.share,
    deferredMonths: quote.deferredMonths, wageBase: quote.wageBase,
    monthlyBenefit: quote.monthlyBenefit, monthlyPremium: quote.monthlyPremium,
    sinceIdx: periodOf(S), paidThroughIdx: current?.paidThroughIdx || 0,
    premiumsPaid: current?.premiumsPaid || 0,
    excludedEpisodeKey: running.episodeKey, modelled: true };
  const excludedWords = running.episodeKey
    ? ` ${running.reason} already stops you working, so that episode is excluded: this policy never pays for it.`
    : '';
  const msg = `${quote.label}: ${formatMoney(quote.monthlyBenefit, S.country)} a month, ${Math.round(quote.share * 100)}% of your recorded wage, after ${quote.deferredMonths} deferred month${quote.deferredMonths === 1 ? '' : 's'} unable to work, for ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled, priced for age ${age} in ${S.year}). Wages, sick pay, disability benefit and unemployment benefit come off it, so it never pays in full beside full pay.${excludedWords} Cover runs to 65.`;
  recordJournal(S, `Took out ${quote.label.toLowerCase()} (modelled): ${formatMoney(quote.monthlyBenefit, S.country)} a month after ${quote.deferredMonths} deferred month${quote.deferredMonths === 1 ? '' : 's'}, for ${formatMoney(quote.monthlyPremium, S.country)} a month.${excludedWords}`, 'money');
  return { ok: true, msg };
}
/* The one quote for this month: the panel prints it and the
   settlement pays it. Pure read — the episode state it reads is
   stamped by the settlement, never by quoting. The offsets are the
   honest interaction: this month's earnings above a tenth of the
   benefit (the disability disregard shape — a wage still paid in
   full, sick pay included, leaves nothing to top up), plus the
   disability benefit and unemployment benefit the settlement paid,
   come off pound for pound. */
export function incomeProtectionQuoteMonth(S, opts = {}) {
  const p = incomePolicy(S);
  if (!p) return null;
  const age = Number(S.player?.age) || 0;
  const now = periodOf(S);
  const rec = incapacityRecord(S);
  const st = S.incomeProtectionClaim || {};
  const sameEpisode = !!rec.episodeKey && st.episodeKey === rec.episodeKey
    && now - (Number(st.lastIdx) || 0) <= 12;
  const firstIdx = sameEpisode ? Number(st.firstIdx) : now;
  const monthsUnable = rec.episodeKey ? now - firstIdx : 0;
  const monthsPaid = sameEpisode ? (Number(st.monthsPaid) || 0) : 0;
  const earnings = disabilityEarnings(S, opts.gigGrossThisMonth);
  const earningsOffset = Math.max(0, earnings - Math.round(p.monthlyBenefit * 0.10));
  const disabilityPaid = Math.max(0, Math.round(Number(opts.disabilityPaidThisMonth) || 0));
  const unemploymentPaid = Math.max(0, Math.round(Number(opts.unemploymentPaidThisMonth) || 0));
  const blockedBy = age >= 65 ? 'cover ended at 65'
    : !rec.episodeKey ? 'no recorded condition stops you working'
    : rec.episodeKey === p.excludedEpisodeKey ? 'pre-existing episode, excluded at purchase'
    : monthsUnable < p.deferredMonths ? 'deferred period'
    : monthsPaid >= INCOME_EPISODE_CAP_MONTHS ? 'episode cap'
    : null;
  const payable = blockedBy ? 0
    : Math.max(0, p.monthlyBenefit - earningsOffset - disabilityPaid - unemploymentPaid);
  return { monthlyBenefit: p.monthlyBenefit, deferredMonths: p.deferredMonths,
    reason: rec.reason, episodeKey: rec.episodeKey, monthsUnable, monthsPaid,
    earnings, earningsOffset, disabilityPaid, unemploymentPaid, blockedBy,
    payable, modelled: true };
}
/* Monthly settlement, called after the disability benefit so its
   figure can come off this one. The episode record is the
   anti-printer: first month unable, months paid and the cap are
   counted on the save, and an episode that ends and restarts
   inside a year keeps its count. */
export function settleIncomeProtection(S, opts = {}) {
  const p = incomePolicy(S);
  if (!p) return 0;
  const now = periodOf(S);
  const rec = incapacityRecord(S);
  const st = S.incomeProtectionClaim = S.incomeProtectionClaim || {};
  if (!rec.episodeKey) {
    if (st.active) {
      recordJournal(S, 'Your income protection (modelled) has stopped paying: the recorded condition no longer stops you working.', 'money');
      st.active = false;
    }
    return 0;
  }
  if (st.episodeKey !== rec.episodeKey || now - (Number(st.lastIdx) || 0) > 12) {
    st.episodeKey = rec.episodeKey;
    st.firstIdx = Math.max(now, Number(p.sinceIdx) || now);
    st.monthsPaid = 0;
    st.capNoted = false;
    st.deferredNoted = false;
    st.active = true;
    if (rec.episodeKey !== p.excludedEpisodeKey && (Number(S.player?.age) || 0) < 65)
      recordJournal(S, `Income protection (modelled) opens for ${rec.reason}: ${p.deferredMonths} deferred month${p.deferredMonths === 1 ? '' : 's'} unpaid, then up to ${formatMoney(p.monthlyBenefit, S.country)} a month while the record holds, reduced by wages, sick pay, disability benefit and unemployment benefit.`, 'money');
  }
  st.lastIdx = now;
  st.active = true;
  const quote = incomeProtectionQuoteMonth(S, opts);
  if (quote.blockedBy === 'episode cap' && !st.capNoted) {
    st.capNoted = true;
    recordJournal(S, `Your income protection (modelled) has reached its ${INCOME_EPISODE_CAP_MONTHS}-month episode cap and stops. The condition is still on your record; treatment is the road back.`, 'money');
  }
  if (quote.payable > 0) st.monthsPaid = (Number(st.monthsPaid) || 0) + 1;
  return quote.payable;
}

/* ------------------------------------------------------------------ *
   Death in service: the employer's benefit, not a bought policy.
   A modelled multiple of the recorded annual salary, by country —
   the shape of the scheme that country is known for (a pension
   scheme's lump sum in the UK, basic group life in the USA,
   prévoyance in France, end-of-service and death compensation in
   the Gulf) — scaled down in earlier eras when schemes were
   thinner. It stands only while employed, pays the family order
   the life policy prints, and falls into the estate with no living
   spouse or child. Every figure is modelled; no multiple here is
   a sourced scheme rule. */
export const DEATH_IN_SERVICE = {
  egy: { multiple: 2, note: 'modelled on Egyptian social-insurance and employer death benefits' },
  sau: { multiple: 2, note: 'modelled on Saudi GOSI and employer death compensation' },
  uae: { multiple: 2, note: 'modelled on UAE employer death compensation' },
  gbr: { multiple: 4, note: 'modelled on a UK pension scheme death-in-service lump sum' },
  usa: { multiple: 1, note: 'modelled on basic US employer group life cover' },
  deu: { multiple: 1, note: 'modelled on German employer death benefits' },
  fra: { multiple: 3, note: 'modelled on French prévoyance death cover' },
  nld: { multiple: 2, note: 'modelled on Dutch pension-scheme partner and death cover' },
  che: { multiple: 2, note: 'modelled on Swiss pension-fund death benefits' },
  swe: { multiple: 2, note: 'modelled on Swedish collectively agreed death cover' },
  can: { multiple: 2, note: 'modelled on Canadian employer group life cover' },
  aus: { multiple: 2, note: 'modelled on Australian superannuation death cover' },
  jpn: { multiple: 2, note: 'modelled on Japanese employer and pension death benefits' },
  ita: { multiple: 1, note: 'modelled on Italian employer death benefits' },
  bra: { multiple: 2, note: 'modelled on Brazilian employer group life cover' },
  ind: { multiple: 2, note: 'modelled on Indian employer and EDLI death cover' },
  tur: { multiple: 2, note: 'modelled on Turkish social-security and employer death benefits' },
  sgp: { multiple: 2, note: 'modelled on Singapore employer group term life cover' },
};
/* Era shape: schemes were thinner before 1970 and still building
   through the 1970s and 1980s, so the multiple scales down. */
export function deathInServiceEraFactor(year) {
  return year < 1970 ? 0.5 : year < 1990 ? 0.75 : 1;
}
/* The one quote: the job card chip, the insurance panel and the
   death settlement all read this figure. `job` lets a listing price
   its own salary; without one it reads the current job, and only
   while employed. */
export function deathInServiceQuote(S, job = null) {
  const rule = DEATH_IN_SERVICE[S.country];
  if (!rule) return null;
  const j = job || (S.career?.employed ? S.career?.job : null);
  const monthlyGross = Math.round(Number(j?.monthlyGross) || 0);
  if (!(monthlyGross > 0)) return null;
  const eraFactor = deathInServiceEraFactor(S.year);
  const amount = Math.round(monthlyGross * 12 * rule.multiple * eraFactor);
  return { amount, multiple: rule.multiple, eraFactor, monthlyGross,
    annualSalary: monthlyGross * 12, note: rule.note, modelled: true,
    words: `Death in service (${rule.note}): ${rule.multiple} time${rule.multiple === 1 ? '' : 's'} annual salary${eraFactor < 1 ? ', scaled down for this era' : ''}, ${formatMoney(amount, S.country)} to your spouse or eldest child if you die while in this job.` }; /* Weak29 integration: singular count, 1 time not 1 times */
}
/* Stamped once at death, beside the life payout, so the estate
   record and the hand-over pay the printed figure. */
export function settleDeathInServiceAtDeath(S) {
  if (S.deathInServicePayout) return S.deathInServicePayout;
  const q = deathInServiceQuote(S);
  if (!q || !(q.amount > 0)) return null;
  const ben = familyBeneficiary(S);
  S.deathInServicePayout = { amount: q.amount, multiple: q.multiple,
    beneficiaryId: ben?.id || null,
    beneficiaryName: ben ? (ben.fullName || ben.firstName) : null,
    employer: S.career?.job?.employer || null,
    country: S.country, year: S.year, month: S.month, modelled: true };
  recordJournal(S, ben
    ? `Death in service (modelled): your employer's benefit pays ${formatMoney(q.amount, S.country)}, ${q.multiple} time${q.multiple === 1 ? '' : 's'} your annual salary, to ${S.deathInServicePayout.beneficiaryName}. It is their money, outside the estate the will divides.`
    : `Death in service (modelled): your employer's benefit pays ${formatMoney(q.amount, S.country)}, ${q.multiple} time${q.multiple === 1 ? '' : 's'} your annual salary. No living spouse or child is recorded, so it falls into the estate.`, 'money');
  return S.deathInServicePayout;
}

/* ------------------------------------------------------------------ *
   Pet insurance: a monthly policy on one animal. The premium, the
   excess and the yearly limit all scale with the animal's recorded
   upkeep (a horse is not priced like a cat) in the era's money, and
   an older or already-unwell animal prices higher. Modelled as
   reaching these markets in 1980. The only claim there is, is a
   recorded vet bill: the vet stamps the bill on the animal, and
   the claim reads that stamp — no stamp, no claim, and a bill
   claimed more than a month after it was paid is late. */
export const PET_TIERS = {
  basic: { label: 'Basic pet insurance', paysShare: 0.70, premiumUpkeepShare: 0.35, limitUpkeepMonths: 40 },
  standard: { label: 'Standard pet insurance', paysShare: 0.85, premiumUpkeepShare: 0.55, limitUpkeepMonths: 80 },
};
export const PET_FROM_YEAR = 1980;
export const PET_CLAIMS_PER_YEAR = 2;
export function petAgeApprox(S, pt) {
  const adoptedYear = Number(pt?.adoptedYear) || S.year;
  return Math.max(0, (Number(pt?.adoptedAgeYears) || 1) + Math.max(0, S.year - adoptedYear));
}
export function petInsuranceQuote(S, pt, tierKey) {
  const tier = PET_TIERS[tierKey];
  if (!tier || !pt) return null;
  const upkeepUsd = Number(pt.upkeepUsd) || 25;
  const ageYears = petAgeApprox(S, pt);
  const health = Number(pt.health ?? 80);
  let loading = ageYears >= 10 ? 2 : ageYears >= 7 ? 1.5 : 1;
  if (health < 65) loading *= 1.3;
  const monthlyPremium = Math.max(1, Math.round(eraUsdCost(upkeepUsd * tier.premiumUpkeepShare, S.country, S.year) * loading));
  const excess = Math.max(1, Math.round(eraUsdCost(15 + upkeepUsd * 0.25, S.country, S.year)));
  const annualLimit = Math.max(excess + 1, Math.round(eraUsdCost(upkeepUsd * tier.limitUpkeepMonths, S.country, S.year)));
  return { tier: tierKey, label: tier.label, paysShare: tier.paysShare,
    monthlyPremium, excess, annualLimit, ageYears, modelled: true };
}
export function petPolicy(pt) {
  const p = pt?.insurance;
  return p && typeof p === 'object' && PET_TIERS[p.tier] ? p : null;
}
export function setPetInsurance(S, pt, tierKey) {
  if (!pt) return { ok: false, msg: 'Pet not found.' };
  if ((Number(S.player?.age) || 0) < 18)
    return { ok: false, msg: 'The family decides about a pet in their home until you are 18.' };
  const current = petPolicy(pt);
  if (tierKey === 'none' || tierKey === null) {
    if (!current) return { ok: false, msg: `${pt.name} holds no pet insurance to cancel.` };
    let note = '';
    if (current.sinceIdx === periodOf(S) && Number(current.paidThroughIdx || 0) < periodOf(S)) {
      walletMove(S, -current.monthlyPremium, `Pet insurance premium for ${pt.name}, the month cover was held`, 'money');
      current.paidThroughIdx = periodOf(S);
      note = ` The premium for the month cover was held, ${formatMoney(current.monthlyPremium, S.country)}, is charged now.`;
    }
    pt.insurance = null;
    recordJournal(S, `Cancelled ${pt.name}'s pet insurance (modelled). The next vet bill is yours in full.${note}`, 'money');
    return { ok: true, msg: `Pet insurance for ${pt.name}: off.${note}` };
  }
  const quote = petInsuranceQuote(S, pt, tierKey);
  if (!quote) return { ok: false, msg: 'Unknown pet insurance level.' };
  if (current?.tier === tierKey)
    return { ok: false, msg: `${pt.name} already holds ${quote.label.toLowerCase()}: ${Math.round(current.paysShare * 100)}% of a vet bill after a ${formatMoney(current.excess, S.country)} excess, to ${formatMoney(current.annualLimit, S.country)} a year, for ${formatMoney(current.monthlyPremium, S.country)} a month (modelled).` };
  if (S.year < PET_FROM_YEAR)
    return { ok: false, msg: `Pet insurance is not sold here in ${S.year}; in this modelled market it arrives in ${PET_FROM_YEAR}.` };
  if (quote.ageYears > 12)
    return { ok: false, msg: `New pet insurance is not sold for an animal over 12 in this modelled market; ${pt.name} is about ${Math.round(quote.ageYears)}. Cover bought earlier runs on.` };
  const health = Number(pt.health ?? 80);
  if (health < 40)
    return { ok: false, msg: `The insurer declined: ${pt.name}'s recorded health is ${Math.round(health)}%, so new pet insurance is not sold against an animal already this unwell (modelled underwriting). Vet care first, then apply again.` };
  if (S.money.cash < quote.monthlyPremium)
    return { ok: false, msg: `${quote.label} for ${pt.name} costs ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled). You hold ${formatMoney(Math.max(0, S.money.cash), S.country)} in cash.` };
  /* An animal already unwell at purchase carries a longer waiting
     period, printed before the money moves: the signs already there
     are the pre-existing condition, in the only words the record
     keeps for an animal. */
  const waitingMonths = health < 65 ? 6 : 1;
  pt.insurance = { tier: tierKey, label: quote.label, paysShare: quote.paysShare,
    monthlyPremium: quote.monthlyPremium, excess: quote.excess,
    annualLimit: quote.annualLimit, sinceIdx: periodOf(S),
    paidThroughIdx: current?.paidThroughIdx || 0,
    premiumsPaid: current?.premiumsPaid || 0,
    waitingMonths, claimsYear: S.year, claimsThisYear: 0, claimedThisYear: 0,
    modelled: true };
  const waitingWords = waitingMonths > 1
    ? ` ${pt.name} is already unwell on the record, so the waiting period is ${waitingMonths} months: a vet bill before then pays nothing.`
    : ` A vet bill in the first month pays nothing, the waiting period.`;
  const msg = `${quote.label} for ${pt.name}: ${Math.round(quote.paysShare * 100)}% of a vet bill after a ${formatMoney(quote.excess, S.country)} excess, to ${formatMoney(quote.annualLimit, S.country)} a year and ${PET_CLAIMS_PER_YEAR} claims a year, for ${formatMoney(quote.monthlyPremium, S.country)} a month (modelled, priced for ${pt.name}'s upkeep and age in ${S.year}).${waitingWords}`;
  recordJournal(S, `Took out ${quote.label.toLowerCase()} for ${pt.name} (modelled): ${formatMoney(quote.monthlyPremium, S.country)} a month.${waitingWords}`, 'money');
  return { ok: true, msg };
}
/* The one claim quote, read off the vet bill stamped on the animal.
   `billLocal` lets the vet price the claim before the bill is paid;
   without it the stamp is the bill. Pure read. */
export function petInsuranceClaimQuote(S, pt, billLocal = null) {
  const p = petPolicy(pt);
  if (!p) return { ok: false, payout: 0, msg: `${pt?.name || 'This animal'} holds no pet insurance; there is nothing to claim on.` };
  const stamp = pt.lastVetBill || null;
  const bill = billLocal == null ? Math.round(Number(stamp?.amount) || 0) : Math.round(Number(billLocal) || 0);
  if (!(bill > 0))
    return { ok: false, payout: 0, msg: `No vet bill is recorded for ${pt.name}, so there is nothing to claim. The claim reads the bill the vet charged.` };
  if (billLocal == null && stamp) {
    if (stamp.claimed)
      return { ok: false, payout: 0, msg: `That vet bill for ${pt.name} was already claimed (modelled). One claim per bill.` };
    if (periodOf(S) - (Number(stamp.idx) || periodOf(S)) > 1)
      return { ok: false, payout: 0, late: true,
        msg: `Claim refused: that vet bill for ${pt.name} was paid more than a month ago, so the claim is late (modelled). Claims are made with the bill, not months after it.` };
  }
  const heldMonths = periodOf(S) - (Number(p.sinceIdx) || periodOf(S));
  if (heldMonths < (Number(p.waitingMonths) || 1))
    return { ok: false, payout: 0, waiting: true,
      msg: `Claim refused: this policy is inside its ${p.waitingMonths}-month waiting period, so ${pt.name}'s vet bill pays nothing yet (modelled).` };
  const claimsThisYear = p.claimsYear === S.year ? (Number(p.claimsThisYear) || 0) : 0;
  if (claimsThisYear >= PET_CLAIMS_PER_YEAR)
    return { ok: false, payout: 0, msg: `Claim refused: ${pt.name}'s policy has paid its ${PET_CLAIMS_PER_YEAR} claims this year (modelled).` };
  const claimedThisYear = p.claimsYear === S.year ? (Number(p.claimedThisYear) || 0) : 0;
  const limitLeft = Math.max(0, p.annualLimit - claimedThisYear);
  const payout = Math.max(0, Math.min(limitLeft,
    Math.round(Math.max(0, bill - p.excess) * p.paysShare)));
  return { ok: true, payout, bill, excess: p.excess, paysShare: p.paysShare,
    limitLeft, modelled: true,
    msg: payout > 0
      ? `Pet insurance claim for ${pt.name} (modelled): vet bill ${formatMoney(bill, S.country)}, excess ${formatMoney(p.excess, S.country)}, the policy pays ${Math.round(p.paysShare * 100)}% of the rest, ${formatMoney(payout, S.country)} exactly.`
      : `Pet insurance claim for ${pt.name} (modelled): the vet bill of ${formatMoney(bill, S.country)} does not pass the ${formatMoney(p.excess, S.country)} excess${limitLeft <= 0 ? ' and the yearly limit is used up' : ''}, so the policy pays nothing.` };
}
/* Settles the stamped bill's claim exactly as quoted, once. */
export function claimPetInsurance(S, pt) {
  const q = petInsuranceClaimQuote(S, pt);
  if (!q.ok) return q;
  const p = petPolicy(pt);
  if (p.claimsYear !== S.year) { p.claimsYear = S.year; p.claimsThisYear = 0; p.claimedThisYear = 0; }
  p.claimsThisYear = (Number(p.claimsThisYear) || 0) + 1;
  p.claimedThisYear = (Number(p.claimedThisYear) || 0) + q.payout;
  if (pt.lastVetBill) pt.lastVetBill.claimed = true;
  if (q.payout > 0) walletMove(S, q.payout, `Pet insurance claim for ${pt.name} (modelled)`, 'money');
  recordJournal(S, q.msg, 'money');
  return { ok: true, msg: q.msg, payout: q.payout };
}
