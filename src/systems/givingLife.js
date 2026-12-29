/* Weak25-D — charity, a family foundation, and volunteering with a
 * named cause: ONE owner.
 *
 * Audit (2026-12-23): giving was a will percentage and a doorstep
 * event. Measured before this slice: no player foundation existed at
 * all (zero exports), a direct donation had no action, no cause, no
 * tax relief and no record the player could read back, and
 * volunteering was one free generic habit button whose hours,
 * cause and streak were recorded nowhere (only a skill level the
 * council-odds formula read). The monthly money-sink charity line
 * totalled into S.money.charityGivenTotal, which no screen showed.
 *
 * This module owns the record (S.giving) and every quote, so the
 * button, the charge and the journal cannot disagree: each action
 * charges exactly its quote function. Everything priced here is
 * MODELLED and labelled so on screen: the foundation's minimum
 * endowment (two years of entry wages), its setup fee, the 5%-a-year
 * grant payout with 1% admin and a 4% modelled endowment return,
 * donation tax relief by country, and the bus fare to a volunteer
 * shift. An endowment is given away for good — there is no
 * withdrawal, and the refusal says why — so a foundation is a legacy
 * sink, never a savings account with a halo. Reputation moves at
 * most once a month for donations and only at volunteering
 * milestones, through the civic owner, so giving cannot be farmed
 * into fame by splitting one gift into fifty.
 */
import { ensureExtendedState, recordJournal, walletMove } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { getCountry, countryNameInSentence, formatMoney, cashHoldWords } from '../data/countries.js';
import { eraSalary, eraUsdCost, convertCurrency } from '../data/economy.js';
import { adjustReputation } from './civicLife.js';
import { isInJail } from './jail.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);
const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);

export const GIVING_CAUSES = [
  { id: 'children_health', label: "Children's health", grant: 'a children\'s hospital ward', shift: 'reading to children on a hospital ward' },
  { id: 'food', label: 'Food for families', grant: 'a food bank\'s winter stock', shift: 'packing food parcels at the food bank' },
  { id: 'education', label: 'Schooling and scholarships', grant: 'scholarships for students who could not otherwise go', shift: 'tutoring schoolchildren after class' },
  { id: 'water', label: 'Clean water', grant: 'wells and water filters for villages without clean water', shift: 'helping a clean-water crew survey a village supply' },
  { id: 'disaster', label: 'Disaster relief', grant: 'emergency shelter and supplies after a disaster', shift: 'sorting donated supplies at a relief depot' },
  { id: 'animals', label: 'Animal shelter', grant: 'an animal shelter\'s vet bills and food', shift: 'walking and feeding dogs at the animal shelter' },
];
export const givingCause = id => GIVING_CAUSES.find(c => c.id === id) || null;

/* Modelled donation tax relief, credited back as a tax refund: the
   shape is real (relief where there is income tax to relieve, none
   in the no-income-tax Gulf), the flat rate is not a statute. */
export const DONATION_RELIEF_RATE = {
  usa: 0.22, gbr: 0.25, deu: 0.25, fra: 0.25, can: 0.25, aus: 0.20,
  nld: 0.20, ita: 0.20, che: 0.20, swe: 0.15, jpn: 0.15, sgp: 0.15,
  bra: 0.10, ind: 0.10, tur: 0.10, egy: 0.10, sau: 0, uae: 0,
};

/* Old-save repair: a save from before this slice has no S.giving; a
   malformed one (string, negative endowment, foundation with no
   cause) is restored to the shell a new life starts with. Nothing
   is invented: no foundation appears that was never founded, and a
   recorded total is kept. */
export function ensureGiving(S) {
  if (!S.giving || typeof S.giving !== 'object' || Array.isArray(S.giving))
    S.giving = { foundation: null, donations: [], totalDonatedLocal: 0, volunteer: null, lastRepMonth: null };
  const g = S.giving;
  if (!Array.isArray(g.donations)) g.donations = [];
  g.donations = g.donations.filter(d => d && typeof d === 'object' && givingCause(d.cause) && num(d.amountLocal) > 0).slice(-60);
  g.totalDonatedLocal = round(num(g.totalDonatedLocal));
  if (g.foundation != null) {
    const f = g.foundation;
    if (!f || typeof f !== 'object' || !givingCause(f.cause) || !f.country) g.foundation = null;
    else {
      f.endowmentLocal = round(num(f.endowmentLocal));
      f.totalGrantedLocal = round(num(f.totalGrantedLocal));
      f.grantsCount = round(num(f.grantsCount));
      f.active = f.active !== false && f.endowmentLocal > 0;
      if (!f.name) f.name = 'Family Foundation';
    }
  }
  if (g.volunteer != null) {
    const v = g.volunteer;
    if (!v || typeof v !== 'object') g.volunteer = null;
    else {
      v.sessions = round(num(v.sessions));
      v.totalHours = round(num(v.totalHours));
      v.streakMonths = round(num(v.streakMonths));
      if (!givingCause(v.cause)) v.cause = null;
    }
  }
  return g;
}

function entryMonthlyLocal(S) {
  return eraSalary(getCountry(S.country).annualSalaryTiers2026.entry, S.country, S.year) / 12;
}

/* ---- Direct donation ---- */
export function donationQuote(S, causeId, amountLocal) {
  ensureGiving(S);
  const cause = givingCause(causeId);
  const amount = Math.floor(Number(amountLocal) || 0);
  const reliefRate = DONATION_RELIEF_RATE[S.country] ?? 0;
  const relief = round(amount * reliefRate);
  const q = { ok: false, cause, amount, relief, reliefRate, netCost: amount - relief, lock: '' };
  if (!cause) q.lock = 'Choose a cause first.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 18) q.lock = 'Donating your own money opens at 18.';
  else if (amount <= 0) q.lock = 'Choose an amount above zero.';
  else if (num(S.money?.cash) < amount)
    q.lock = `A donation of ${formatMoney(amount, S.country)} needs that much cash in hand. ${cashHoldWords(S.money?.cash ?? 0, S.country, true)}.`;
  q.ok = !q.lock;
  return q;
}

export function donateToCharity(S, causeId, amountLocal) {
  ensureExtendedState(S);
  const q = donationQuote(S, causeId, amountLocal);
  if (!q.ok) return { ok: false, msg: q.lock };
  const g = ensureGiving(S);
  walletMove(S, -q.amount, `Donation: ${q.cause.label}`, 'charity');
  if (q.relief > 0)
    walletMove(S, q.relief, `Tax relief on your ${q.cause.label} donation (modelled)`, 'charity');
  g.donations.push({ abs: absMonth(S), year: S.year, month: S.month, cause: q.cause.id, amountLocal: q.amount, country: S.country });
  g.totalDonatedLocal = round(g.totalDonatedLocal + q.amount);
  S.money.charityGivenTotal = round(num(S.money.charityGivenTotal) + q.amount);
  /* Standing moves once a month at most, and only for a gift that
     costs something real (a fifth of an entry month's wage). */
  let repNote = '';
  if (g.lastRepMonth !== absMonth(S) && q.amount >= entryMonthlyLocal(S) * 0.2) {
    g.lastRepMonth = absMonth(S);
    if (adjustReputation(S, 1) > 0) repNote = ' People noticed.';
  }
  const reliefNote = q.relief > 0
    ? ` Tax relief of ${formatMoney(q.relief, S.country)} came back (modelled ${Math.round(q.reliefRate * 100)}% here), so it cost you ${formatMoney(q.netCost, S.country)} net.`
    : ' No tax relief here (modelled), so the whole amount is the cost.';
  recordJournal(S, `Donated ${formatMoney(q.amount, S.country)} to ${q.cause.label.toLowerCase()}.${reliefNote}${repNote}`, 'life');
  return { ok: true, msg: `Donated ${formatMoney(q.amount, S.country)} to ${q.cause.label}.${reliefNote}` };
}

/* ---- Family foundation ---- */
export function foundationQuote(S, causeId, endowmentLocal) {
  ensureGiving(S);
  const cause = givingCause(causeId);
  const minEndowment = round(entryMonthlyLocal(S) * 24);
  const endowment = endowmentLocal == null ? minEndowment : Math.floor(Number(endowmentLocal) || 0);
  /* Registration/legal setup (modelled): heavier where an NGO/
     foundation registration is a real process (Egypt, the Gulf),
     lighter where a charitable trust is a form and a fee. */
  const setupRate = ['egy', 'sau', 'uae'].includes(S.country) ? 0.03 : 0.015;
  const setupFee = round(endowment * setupRate);
  const q = {
    ok: false, cause, endowment, minEndowment, setupFee, setupRate,
    totalCharge: endowment + setupFee, lock: '',
    annualGrant: round(endowment * 0.05), annualAdmin: round(endowment * 0.01),
  };
  if (!cause) q.lock = 'Choose what the foundation is for first.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if (ensureGiving(S).foundation?.active) q.lock = 'You already have a foundation. Add to its endowment instead of founding a second one.';
  else if ((S.player?.age ?? 0) < 18) q.lock = 'Founding a foundation opens at 18.';
  else if (endowment < minEndowment)
    q.lock = `A foundation here needs an endowment of at least ${formatMoney(minEndowment, S.country)} (modelled: two years of entry wages, so its grants are real money).`;
  else if (num(S.money?.cash) < q.totalCharge)
    q.lock = `Founding it costs ${formatMoney(q.totalCharge, S.country)} in cash (${formatMoney(endowment, S.country)} endowment plus ${formatMoney(setupFee, S.country)} registration, modelled). ${cashHoldWords(S.money?.cash ?? 0, S.country, true)}.`;
  q.ok = !q.lock;
  return q;
}

export function foundFoundation(S, causeId, endowmentLocal) {
  ensureExtendedState(S);
  const q = foundationQuote(S, causeId, endowmentLocal);
  if (!q.ok) return { ok: false, msg: q.lock };
  const g = ensureGiving(S);
  const family = S.player?.familyName || S.player?.firstName || 'Family';
  const name = `${family} Foundation for ${q.cause.label}`;
  walletMove(S, -q.totalCharge, `Founded the ${name}: ${formatMoney(q.endowment, S.country)} endowment and ${formatMoney(q.setupFee, S.country)} registration (modelled)`, 'charity');
  g.foundation = {
    name, cause: q.cause.id, country: S.country,
    foundedYear: S.year, foundedMonth: S.month,
    endowmentLocal: q.endowment, totalGrantedLocal: 0, grantsCount: 0,
    lastGrantYear: S.month > 6 ? S.year : null, active: true,
  };
  g.totalDonatedLocal = round(g.totalDonatedLocal + q.endowment);
  S.money.charityGivenTotal = round(num(S.money.charityGivenTotal) + q.endowment);
  recordJournal(S, `Founded the ${name} with an endowment of ${formatMoney(q.endowment, S.country)} (registration ${formatMoney(q.setupFee, S.country)}, modelled). The money is given away for good: each year it grants about 5% of the endowment to ${q.cause.grant}, and it can never be taken back.`, 'milestone');
  return { ok: true, msg: `The ${name} is founded. It grants about ${formatMoney(q.annualGrant, S.country)} a year (modelled), and the endowment can never be taken back.` };
}

export function foundationAddQuote(S, amountLocal) {
  const g = ensureGiving(S);
  const f = g.foundation;
  const amount = Math.floor(Number(amountLocal) || 0);
  const q = { ok: false, amount, lock: '' };
  if (!f?.active) q.lock = 'There is no active foundation to add to.';
  else if (amount <= 0) q.lock = 'Choose an amount above zero.';
  else if (num(S.money?.cash) < amount)
    q.lock = `Adding ${formatMoney(amount, S.country)} needs that much cash in hand. ${cashHoldWords(S.money?.cash ?? 0, S.country, true)}.`;
  q.ok = !q.lock;
  return q;
}

export function addToFoundation(S, amountLocal) {
  ensureExtendedState(S);
  const q = foundationAddQuote(S, amountLocal);
  if (!q.ok) return { ok: false, msg: q.lock };
  const f = ensureGiving(S).foundation;
  /* The endowment is kept in the foundation's own country's money;
     a gift made abroad is converted once, at the modelled rate. */
  const credited = S.country === f.country ? q.amount
    : round(convertCurrency(q.amount, S.country, f.country, S.year));
  walletMove(S, -q.amount, `Added to the ${f.name} endowment`, 'charity');
  f.endowmentLocal = round(f.endowmentLocal + credited);
  const g = ensureGiving(S);
  g.totalDonatedLocal = round(g.totalDonatedLocal + q.amount);
  S.money.charityGivenTotal = round(num(S.money.charityGivenTotal) + q.amount);
  const convNote = credited !== q.amount
    ? ` It was converted to ${formatMoney(credited, f.country)} in the foundation's own money (modelled rate).` : '';
  recordJournal(S, `Added ${formatMoney(q.amount, S.country)} to the ${f.name} endowment, now ${formatMoney(f.endowmentLocal, f.country)}.${convNote} Given away for good, like the rest.`, 'life');
  return { ok: true, msg: `Added ${formatMoney(q.amount, S.country)} to the ${f.name}. Its endowment is now ${formatMoney(f.endowmentLocal, f.country)}.` };
}

/* The one refusal that keeps a foundation honest. */
export function withdrawFromFoundation(S) {
  const f = ensureGiving(S).foundation;
  if (!f) return { ok: false, msg: 'There is no foundation to take money from.' };
  return { ok: false, msg: `The ${f.name} endowment of ${formatMoney(f.endowmentLocal, f.country)} cannot be taken back. It was given away when the foundation was founded; that is what makes it a foundation and not a savings account.` };
}

/* December: the foundation grants about 5% of its endowment, pays
   about 1% in admin, and the rest stays invested at a modelled 4%.
   Once a year, stamped, so a second December tick cannot grant
   twice. An endowment too small to grant real money closes, with
   the remainder granted away — it does not dribble forever. */
export function tickFoundationDecember(S) {
  const g = ensureGiving(S);
  const f = g.foundation;
  if (!f?.active || S.month !== 12 || f.lastGrantYear === S.year) return 0;
  f.lastGrantYear = S.year;
  const cause = givingCause(f.cause);
  const grant = round(f.endowmentLocal * 0.05);
  const admin = round(f.endowmentLocal * 0.01);
  const growth = round(f.endowmentLocal * 0.04);
  f.endowmentLocal = Math.max(0, f.endowmentLocal + growth - grant - admin);
  f.totalGrantedLocal = round(f.totalGrantedLocal + grant);
  f.grantsCount += 1;
  const minGrant = round(eraSalary(getCountry(f.country).annualSalaryTiers2026.entry, f.country, S.year) / 12 * 0.5);
  if (f.endowmentLocal <= 0 || grant < minGrant) {
    const rest = f.endowmentLocal;
    f.totalGrantedLocal = round(f.totalGrantedLocal + rest);
    f.endowmentLocal = 0;
    f.active = false;
    recordJournal(S, `The ${f.name} made its last grant: ${formatMoney(grant + rest, f.country)} to ${cause.grant}, and closed. Over its life it granted ${formatMoney(f.totalGrantedLocal, f.country)} in ${f.grantsCount} grant${f.grantsCount === 1 ? '' : 's'}.`, 'milestone');
    return grant + rest;
  }
  recordJournal(S, `The ${f.name} granted ${formatMoney(grant, f.country)} this year to ${cause.grant} (modelled 5% of its endowment, after ${formatMoney(admin, f.country)} admin). The endowment stands at ${formatMoney(f.endowmentLocal, f.country)}; ${formatMoney(f.totalGrantedLocal, f.country)} granted in all.`, 'life');
  if (grant >= entryMonthlyLocal({ ...S, country: f.country }))
    adjustReputation(S, 1);
  return grant;
}

/* ---- Volunteering with a named cause ---- */
export function volunteerQuote(S, causeId) {
  ensureGiving(S);
  const cause = givingCause(causeId);
  const cost = Math.round(eraUsdCost(5, S.country, S.year)); /* bus fare and lunch, modelled */
  const v = ensureGiving(S).volunteer;
  const q = { ok: false, cause, cost, hours: 4, lock: '' };
  if (!cause) q.lock = 'Choose where to volunteer first.';
  else if (S.gameOver) q.lock = 'This life is over.';
  else if ((S.player?.age ?? 0) < 16) q.lock = 'Organised volunteering opens at 16 here (modelled).';
  else if (isInJail(S)) q.lock = 'Not available while you are inside.';
  else if ((S.player?.vitals?.health ?? 70) < 25) q.lock = 'Your health is too poor for a shift right now.';
  else if (v && v.lastAbs === absMonth(S)) q.lock = 'You already did a volunteer shift this month. The next one is next month.';
  else if (S.habitUse?.volunteer && S.habitUse.volunteer.year === S.year && S.habitUse.volunteer.month === S.month && S.pacing !== 'yearly')
    q.lock = 'You already volunteered this month. The next shift is next month.';
  else if ((S.player?.age ?? 0) >= 18 && num(S.money?.cash) < cost)
    q.lock = `Getting there costs about ${formatMoney(cost, S.country)} (modelled bus fare and lunch). Your cash does not cover it.`;
  q.ok = !q.lock;
  return q;
}

export function volunteerShift(S, causeId) {
  ensureExtendedState(S);
  const q = volunteerQuote(S, causeId);
  if (!q.ok) return { ok: false, msg: q.lock };
  const g = ensureGiving(S);
  if ((S.player?.age ?? 0) >= 18 && q.cost > 0)
    walletMove(S, -q.cost, `Volunteering: ${q.cause.label} (travel and lunch, modelled)`, 'charity');
  if (!g.volunteer) g.volunteer = { sessions: 0, totalHours: 0, streakMonths: 0, lastAbs: null, cause: null };
  const v = g.volunteer;
  v.streakMonths = v.lastAbs === absMonth(S) - 1 ? v.streakMonths + 1 : 1;
  v.sessions += 1;
  v.totalHours += q.hours;
  v.lastAbs = absMonth(S);
  v.cause = q.cause.id;
  /* The same skill the generic habit builds and council odds read. */
  if (!S.hobbySkills) S.hobbySkills = {};
  const rec = S.hobbySkills.volunteering || { level: 0 };
  const headroom = Math.max(0.15, Math.min(1, (100 - num(rec.level)) / 60));
  rec.level = clamp(num(rec.level) + Math.max(rec.level >= 99 ? 0 : 1, Math.round(4 * headroom)));
  rec.lastAbs = absMonth(S);
  S.hobbySkills.volunteering = rec;
  /* Stamp the generic habit too, so the two routes cannot both be
     taken in one month for double gains. */
  if (!S.habitUse) S.habitUse = {};
  const prev = S.habitUse.volunteer;
  S.habitUse.volunteer = { year: S.year, month: S.month, count: prev?.year === S.year ? (prev.count || 1) + 1 : 1, total: ((prev && prev.total) || 0) + 1 };
  S.player.vitals.happiness = clamp((S.player.vitals.happiness ?? 50) + 2);
  S.player.vitals.stress = clamp((S.player.vitals.stress ?? 50) - 3);
  const milestone = [12, 50, 100, 250].includes(v.sessions);
  if (milestone) adjustReputation(S, 2);
  recordJournal(S, `Volunteered ${q.hours} hours ${q.cause.shift} in ${S.city || countryNameInSentence(S.country)}${q.cost > 0 && (S.player?.age ?? 0) >= 18 ? `, ${formatMoney(q.cost, S.country)} in travel and lunch (modelled)` : ''}. That is ${v.sessions} shift${v.sessions === 1 ? '' : 's'} and ${v.totalHours} hours given in all${v.streakMonths > 1 ? `, ${v.streakMonths} months in a row` : ''}.${milestone ? ' People have started to know your face there.' : ''}`, 'life');
  return { ok: true, msg: `Volunteered ${q.hours} hours ${q.cause.shift}. ${v.sessions} shift${v.sessions === 1 ? '' : 's'}, ${v.totalHours} hours given in all.` };
}

/* What the giving card prints: the record, read back whole. */
export function givingSummary(S) {
  const g = ensureGiving(S);
  const f = g.foundation;
  const v = g.volunteer;
  return {
    totalDonatedLocal: g.totalDonatedLocal,
    donationsCount: g.donations.length,
    foundation: f ? { ...f, causeLabel: givingCause(f.cause)?.label } : null,
    volunteer: v ? { ...v, causeLabel: v.cause ? givingCause(v.cause)?.label : null } : null,
  };
}
