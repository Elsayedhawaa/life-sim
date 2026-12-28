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
import { eraSalary, eraLocalCost, convertCurrency } from '../data/economy.js';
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
/* The beneficiary on the policy, else the living spouse, else the
   eldest living child — the order the purchase message prints. */
export function lifeBeneficiary(S) {
  const p = lifePolicy(S);
  if (!p) return null;
  const named = p.beneficiaryId && S.people?.[p.beneficiaryId];
  if (named?.alive) return named;
  const spouse = (S.relations?.spouseIds || []).map(id => S.people?.[id]).find(x => x?.alive);
  if (spouse) return spouse;
  const kids = (S.relations?.childIds || []).map(id => S.people?.[id]).filter(x => x?.alive);
  kids.sort((a, b) => (b.age || 0) - (a.age || 0));
  return kids[0] || null;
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
  if (!p) return null;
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
  S.lifeInsurancePayout = { amount: pay.amount, premiumsOnly: !!pay.premiumsOnly,
    beneficiaryId: ben?.id || null, beneficiaryName: ben ? (ben.fullName || ben.firstName) : null,
    country: S.country, year: S.year, month: S.month, modelled: true };
  recordJournal(S, ben
    ? `Life insurance (modelled) pays ${formatMoney(pay.amount, S.country)} to ${S.lifeInsurancePayout.beneficiaryName}${pay.premiumsOnly ? ', premiums returned only because the policy was inside its first three months' : ''}. It is the beneficiary's money, outside the estate the will divides.`
    : `Life insurance (modelled) pays ${formatMoney(pay.amount, S.country)}${pay.premiumsOnly ? ', premiums returned only because the policy was inside its first three months' : ''}. No living beneficiary is recorded, so it falls into the estate.`, 'money');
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
   condition with fair health opens nothing. */
export function disabilityEligibility(S) {
  if ((Number(S.player?.age) || 0) < 18 || (Number(S.player?.age) || 0) >= 67) return null;
  if (S.career?.retired) return null;
  const rule = DISABILITY_BENEFIT[S.country];
  if (!rule) return null;
  if (rule.fromYear && S.year < rule.fromYear) return null;
  if (rule.citizenOnly && !(S.legal?.citizenships || []).includes(S.country)) return null;
  const workMonths = recordedWorkMonths(S);
  if (rule.basis === 'contributory' && workMonths < DISABILITY_CONTRIBUTION_MONTHS) return null;
  const health = Number(S.player?.vitals?.health ?? 70);
  const incapacity = (S.medical?.conditions || []).find(c =>
    (SERIOUS_IDS.has(c.id) || ['severe', 'critical'].includes(severityOf(c)))
    && ((!c.managed && c.treatmentStatus !== 'treated') || health < 45));
  const now = periodOf(S);
  const injury = (S.carCrashes || []).some(c => c.injury
    && now - ((Number(c.year) || 0) * 12 + (Number(c.month) || 0)) <= 6) && health < 60;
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
      recordJournal(S, 'Your disability benefit has ended: the recorded condition no longer stops you working.', 'money');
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
