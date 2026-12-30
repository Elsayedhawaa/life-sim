/* Weak28-B — co-parenting and stepfamily depth after divorce/separation.
 *
 * What already existed (verified, not rebuilt): per-country support
 * tables with age limits and the UK education extension
 * (data/childSupportTables.js), divorce settlement with a binary
 * shared/sole custody label and fixed 7/11/3 nights, monthly support
 * both ways through one ledger with arrears, arrears as a claim on a
 * dead ex's estate, and a manual support review (systems/divorceModel.js).
 * Food already follows recorded nights (systems/custodyCosts.js).
 *
 * What was thin (co-parent / stepfamily: 0 files) and is built here:
 * an exact nights-per-14 schedule that prices support continuously in
 * both directions, arrears enforcement by wage garnishment, recalculation
 * triggers (income change, remarriage, a new child), relocation with a
 * child only by consent or court, a holiday split with its cost split,
 * a teenager's voice in custody, the step-parent role (no legal duty
 * unless adoption), blended-household costs, and the ex's new partner.
 *
 * Every number here is modelled and the screens say so. No line claims
 * sourced law; the support amount itself still comes from the labelled
 * per-country table. Quote = charge: every fee and monthly amount a
 * quote prints is the amount the action then takes.
 */
import { recordJournal, walletMove, moveBalance } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { childSupportQuote, supportEligible, supportDurationText } from '../data/childSupportTables.js';
import { childFoodAgeShare } from './custodyCosts.js';

/* Per-country co-parenting rules, all modelled. garnishCap is the most
   of a payer's gross monthly pay enforcement may take for arrears;
   garnishAfterMonths is how long arrears must stand first. teenVoiceAge
   is when a child's own preference is heard in a schedule/relocation
   decision. stepAdoptionConsent: the other birth parent must consent
   unless dead or absent on the record. */
const R = (garnishCap, garnishAfterMonths, teenVoiceAge, note) =>
  ({ garnishCap, garnishAfterMonths, teenVoiceAge, stepAdoptionConsent: true, label: 'modelled', note });
export const COPARENT_RULES = {
  egy: R(.25, 3, 15, 'Family court enforcement; wages can be attached for nafaqa arrears (modelled).'),
  sau: R(.33, 2, 15, 'Enforcement court can deduct maintenance from salary (modelled).'),
  uae: R(.25, 3, 15, 'Court can order salary deduction for maintenance arrears (modelled).'),
  gbr: R(.40, 2, 12, 'CMS deduction from earnings order (modelled cap).'),
  usa: R(.50, 1, 14, 'Income withholding is the normal road; cap varies by state (modelled).'),
  deu: R(.35, 2, 14, 'Wage garnishment with a protected minimum (modelled).'),
  can: R(.50, 2, 12, 'Provincial enforcement garnishes wages (modelled cap).'),
  aus: R(.30, 2, 12, 'Services Australia employer withholding (modelled cap).'),
  nld: R(.30, 3, 12, 'LBIO collection and wage attachment (modelled).'),
  fra: R(.35, 2, 13, 'Direct payment and wage seizure for pension alimentaire (modelled).'),
  jpn: R(.25, 3, 15, 'Court enforcement against salary is slow and capped (modelled).'),
  ita: R(.33, 3, 12, 'Court can assign part of salary to the child (modelled).'),
  sgp: R(.30, 2, 14, 'Maintenance enforcement through the family courts (modelled).'),
  bra: R(.50, 1, 12, 'Payroll deduction for pensao alimenticia is common (modelled cap).'),
  ind: R(.33, 3, 14, 'Court execution against salary (modelled).'),
  che: R(.30, 2, 12, 'Debt enforcement office wage attachment (modelled).'),
  swe: R(.35, 2, 12, 'Enforcement Authority wage garnishment (modelled).'),
  tur: R(.25, 3, 12, 'Enforcement office salary attachment for nafaka (modelled).'),
};
export function coparentRule(countryId) {
  const row = COPARENT_RULES[countryId];
  if (!row) throw new Error(`No co-parenting rule for ${countryId}; refusing to copy another country`);
  return row;
}

const nowOf = S => S.year * 12 + (S.month || 1);
const clampNights = n => Math.max(0, Math.min(14, Math.round(Number(n) || 0)));
export function orderOf(S, orderId) {
  return (S.marriage?.divorceOrders || []).find(o => o.id === orderId) || null;
}
export function eligibleChildren(S, order) {
  return (order.childIds || []).map(id => S.people[id]).filter(ch => {
    try { return supportEligible(order.country, ch, { year: S.year, month: S.month }); }
    catch { return !!ch?.alive && ch.age < (order.supportAgeLimit ?? 18); }
  });
}
export function playerMonthlyIncome(S) {
  return Math.max(0, S.career?.retired ? S.career.monthlyPension || 0 : S.career?.job?.monthlyGross || 0);
}
export function exMonthlyIncome(S, ex, toCountry) {
  return Math.max(0, convertCurrency(Number(ex?.career?.monthlyIncomeNative) || 0,
    ex?.residenceCountry || S.country, toCountry || S.country, S.year));
}
/* Other minor children a parent now supports reduce the income assessed
   for this order (modelled 12% each, at most three). A new spouse's
   income is NOT counted: a step-parent owes no support unless they
   adopt. That is the truthful rule and the journal says it. */
export function otherMinorChildren(S, who, order) {
  const inOrder = new Set(order?.childIds || []);
  return Object.values(S.people || {}).filter(p => p?.alive && p.age < 18
    && !inOrder.has(p.id) && (p.parentIds || []).includes(who)).length;
}
const assessed = (income, others) => income * Math.pow(0.88, Math.min(3, Math.max(0, others)));

/* Signed monthly transfer for an exact schedule, in order-country
   money. Positive: the player pays the ex. Negative: the ex pays the
   player. Both parents are priced by the same table at their own
   nights share and netted, so a richer parent with more nights can
   still be the payer, and equal nights with equal incomes move
   nothing. */
export function supportTransferQuote(S, order, playerNightsPer14) {
  const nights = clampNights(playerNightsPer14);
  const kids = eligibleChildren(S, order).length || (order.childIds || []).length;
  const ex = S.people[order.spouseId];
  const pInc = assessed(convertCurrency(playerMonthlyIncome(S), S.country, order.country, S.year),
    otherMinorChildren(S, 'player', order));
  const eInc = assessed(exMonthlyIncome(S, ex, order.country),
    otherMinorChildren(S, order.spouseId, order));
  const mine = childSupportQuote({ country: order.country, year: S.year, children: kids,
    custody: 'shared', payerIncome: pInc, recipientIncome: eInc, payerCareShare: nights / 14 });
  const theirs = childSupportQuote({ country: order.country, year: S.year, children: kids,
    custody: 'shared', payerIncome: eInc, recipientIncome: pInc, payerCareShare: (14 - nights) / 14 });
  const signed = mine.monthly - theirs.monthly;
  return { signed, monthly: Math.abs(signed), payer: signed > 0 ? 'player' : signed < 0 ? 'spouse' : 'none',
    playerNightsPer14: nights, children: kids, basisLabel: mine.basisLabel,
    playerAssessed: Math.round(pInc), exAssessed: Math.round(eInc) };
}

function applySchedule(S, order, nights, how) {
  const q = supportTransferQuote(S, order, nights);
  order.schedule = { playerNightsPer14: nights, pricedByNights: true, how,
    setAt: { year: S.year, month: S.month } };
  order.custody = nights >= 6 && nights <= 8 ? 'shared' : nights > 8 ? 'player' : 'spouse';
  order.payer = q.payer === 'none' ? order.payer : q.payer;
  /* monthlySupport is stored for the whole order; the monthly settle
     prorates by children still eligible, as before. */
  const total = Math.max(1, (order.childIds || []).length);
  order.monthlySupport = q.monthly * total / Math.max(1, q.children);
  order.pricedIncomes = { player: playerMonthlyIncome(S), ex: exMonthlyIncome(S, S.people[order.spouseId]) };
  for (const id of order.childIds || []) {
    const ch = S.people[id]; if (!ch) continue;
    ch.custody = { ...(ch.custody || {}), orderId: order.id, arrangement: order.custody,
      otherParentId: order.spouseId, playerNightsPer14: nights };
    ch.householdWith = nights >= 7 ? 'player' : order.spouseId;
  }
  return q;
}

/* A teenager's own preference, from the recorded relationship with
   each parent. Heard from the country's modelled teen-voice age;
   younger children are not asked to choose. */
export function teenPreference(S, order) {
  const rule = coparentRule(order.country);
  const ex = S.people[order.spouseId];
  const heard = eligibleChildren(S, order).filter(ch => ch.age >= rule.teenVoiceAge);
  if (!heard.length) return { heard: [], wants: null, age: rule.teenVoiceAge };
  let score = 0;
  for (const ch of heard) {
    const mine = (ch.rel?.affection ?? 65) + (ch.rel?.trust ?? 65);
    const theirs = (ex?.rel?.affection ?? 65) + (ex?.rel?.trust ?? 65) - (ch.rel?.resentment ?? 0);
    score += mine - theirs;
  }
  return { heard: heard.map(ch => ch.firstName), wants: score > 10 ? 'player' : score < -10 ? 'spouse' : 'either',
    age: rule.teenVoiceAge };
}

function courtFee(S, order) {
  const rent = getCountry(order.country).monthlyBasket2026.rentModest;
  return Math.round(convertCurrency(eraLocalCost(rent * 0.5, order.country, S.year), order.country, S.country, S.year));
}
function payFee(S, amount, label) {
  const pull = Math.min(Math.max(0, amount - S.money.cash), Math.max(0, S.money.savings || 0));
  if (pull) { moveBalance(S, 'savings', -pull, label, 'bank'); walletMove(S, pull, label, 'bank'); }
  walletMove(S, -amount, label, 'family');
}
const money = (S, amount, country) => formatMoney(amount, country || S.country);
const orderMoney = (S, order, amount) =>
  money(S, convertCurrency(amount, order.country, S.country, S.year));

/* Propose an exact schedule. By agreement the ex must consent
   (relationship, arrears and the teenager's voice decide); by court
   the player pays the modelled fee and the same factors decide.
   The quote prints the new support both ways before anything moves. */
export function scheduleQuote(S, orderId, nights, via = 'agree') {
  const order = orderOf(S, orderId);
  if (!order) return { ok: false, block: 'No such family agreement.' };
  const ex = S.people[order.spouseId];
  if (!ex?.alive) return { ok: false, block: 'The other parent has died, so there is no schedule to agree.' };
  if (!eligibleChildren(S, order).length) return { ok: false, block: 'No child on this agreement is still under the support age.' };
  const n = clampNights(nights);
  const q = supportTransferQuote(S, order, n);
  const teen = teenPreference(S, order);
  const fee = via === 'court' ? courtFee(S, order) : 0;
  const current = order.schedule?.playerNightsPer14
    ?? S.people[order.childIds[0]]?.custody?.playerNightsPer14 ?? 7;
  const consent = consentScore(S, order, n, teen);
  const line = `${n} of 14 nights with you, ${14 - n} with ${ex.firstName}. Support becomes `
    + (q.payer === 'none' ? 'nothing either way'
      : `${orderMoney(S, order, q.monthly)} a month from ${q.payer === 'player' ? 'you' : ex.firstName}`)
    + ` (modelled from the nights and both incomes; ${supportDurationText(order)}).`
    + (teen.heard.length ? ` ${teen.heard.join(' and ')} ${teen.heard.length === 1 ? 'is' : 'are'} old enough to be heard here (from ${teen.age}, modelled) and would choose ${teen.wants === 'player' ? 'more nights with you' : teen.wants === 'spouse' ? `more nights with ${ex.firstName}` : 'either home'}.` : '')
    + (fee ? ` Court fee ${money(S, fee)} (modelled), paid either way.` : ' Agreement costs nothing if the other parent consents.');
  return { ok: true, line, fee, nights: n, current, quote: q, teen, consent,
    likely: consent >= 50 };
}
function consentScore(S, order, nights, teen) {
  const ex = S.people[order.spouseId];
  let score = ((ex?.rel?.trust ?? 50) + (ex?.rel?.affection ?? 50)) / 2
    - (ex?.rel?.resentment ?? 0) * 0.5;
  if ((order.arrears || 0) > 0 && order.payer === 'player') score -= 20;
  if ((order.arrears || 0) > 0 && order.payer === 'spouse') score += 5;
  const current = order.schedule?.playerNightsPer14 ?? 7;
  score -= Math.abs(nights - current) * 3; /* big jumps are harder to agree */
  if (teen?.wants === 'player' && nights > current) score += 15;
  if (teen?.wants === 'spouse' && nights > current) score -= 15;
  if (teen?.wants === 'spouse' && nights < current) score += 15;
  return Math.round(score);
}
export function proposeSchedule(S, orderId, nights, via = 'agree') {
  const quote = scheduleQuote(S, orderId, nights, via);
  if (!quote.ok) return { ok: false, msg: quote.block };
  const order = orderOf(S, orderId);
  const ex = S.people[order.spouseId];
  if (via === 'court') payFee(S, quote.fee, 'Custody schedule court fee');
  if (!quote.likely) {
    recordJournal(S, via === 'court'
      ? `The court kept the current nights. ${ex.firstName} opposed ${quote.nights} of 14 nights with you and the factors did not favour a change (modelled). Fee ${money(S, quote.fee)} paid.`
      : `${ex.firstName} would not agree to ${quote.nights} of 14 nights with you. The current schedule stands; a court can still be asked (modelled).`, 'family');
    return { ok: false, msg: via === 'court' ? 'The court kept the current nights.' : `${ex.firstName} would not agree. The current schedule stands.` };
  }
  const q = applySchedule(S, order, quote.nights, via);
  recordJournal(S, `New custody schedule ${via === 'court' ? 'ordered by the court' : `agreed with ${ex.firstName}`}: `
    + `${quote.nights} of 14 nights with you. Support is now `
    + (q.payer === 'none' ? 'nothing either way' : `${orderMoney(S, order, q.monthly)} a month from ${q.payer === 'player' ? 'you' : ex.firstName}`)
    + `, priced from the nights and both incomes (modelled). Arrears already owed are unchanged.`, 'family');
  return { ok: true, msg: `Schedule set: ${quote.nights} of 14 nights with you.` };
}

/* Holiday split: alternate years or half each. The modelled holiday
   cost (travel, gifts, days out) is split by income share and charged
   each December through the same ledger; the quote is that charge. */
export function holidayQuote(S, orderId, plan = 'alternate') {
  const order = orderOf(S, orderId);
  if (!order) return { ok: false, block: 'No such family agreement.' };
  const ex = S.people[order.spouseId];
  const kids = eligibleChildren(S, order).length;
  if (!kids) return { ok: false, block: 'No child on this agreement is still under the support age.' };
  const basket = getCountry(order.country).monthlyBasket2026;
  const total = Math.round(eraLocalCost((basket.foodChild || 0) * 1.5 * kids, order.country, S.year));
  const pInc = playerMonthlyIncome(S), eInc = exMonthlyIncome(S, ex);
  const share = pInc + eInc > 0 ? pInc / (pInc + eInc) : 0.5;
  const playerShare = Math.round(convertCurrency(total * share, order.country, S.country, S.year));
  const exShare = Math.round(convertCurrency(total * (1 - share), order.country, S.country, S.year));
  const line = plan === 'alternate'
    ? `Holidays alternate by year between the two homes. The modelled holiday cost is ${orderMoney(S, order, total)} a year, split by income: you pay ${money(S, playerShare)} each December, ${ex.firstName} pays ${money(S, exShare)}.`
    : `Each holiday is split half and half between the two homes. The modelled holiday cost is ${orderMoney(S, order, total)} a year, split by income: you pay ${money(S, playerShare)} each December, ${ex.firstName} pays ${money(S, exShare)}.`;
  return { ok: true, line, plan, total, playerShare, exShare };
}
export function setHolidaySplit(S, orderId, plan = 'alternate') {
  const quote = holidayQuote(S, orderId, plan);
  if (!quote.ok) return { ok: false, msg: quote.block };
  const order = orderOf(S, orderId);
  order.holidaySplit = { plan, setAt: { year: S.year, month: S.month } };
  recordJournal(S, `Holiday split agreed: ${plan === 'alternate' ? 'holidays alternate by year' : 'each holiday half in each home'}. ${quote.line}`, 'family');
  return { ok: true, msg: 'Holiday split set.' };
}

/* Relocation with a child: consent or court, never a unilateral move.
   Abroad is harder than across town; the teenager's voice, arrears and
   the current nights share all count (modelled). An approved move
   re-prices the schedule: long distance means fewer, longer stays. */
export function relocationQuote(S, orderId, { mover = 'player', toCountry = null, via = 'agree' } = {}) {
  const order = orderOf(S, orderId);
  if (!order) return { ok: false, block: 'No such family agreement.' };
  const ex = S.people[order.spouseId];
  if (!ex?.alive) return { ok: false, block: 'The other parent has died; there is nobody whose consent is needed.' };
  const kids = eligibleChildren(S, order);
  if (!kids.length) return { ok: false, block: 'No child on this agreement is still under the support age.' };
  const abroad = !!toCountry && toCountry !== order.country;
  const teen = teenPreference(S, order);
  const current = order.schedule?.playerNightsPer14 ?? 7;
  const newNights = abroad ? (mover === 'player' ? 11 : 3) : current;
  const q = supportTransferQuote(S, order, newNights);
  const fee = via === 'court' ? courtFee(S, order) * (abroad ? 2 : 1) : 0;
  let score = consentScore(S, order, current, teen) - (abroad ? 25 : 5); /* nights jump is the move itself, not counted twice */
  if (mover === 'ex') score += 20; /* the ex asking to move their own home */
  const who = mover === 'player' ? 'You move' : `${ex.firstName} moves`;
  const line = `${who} ${abroad ? `to ${getCountry(toCountry).name}` : 'to another town'} with the children. `
    + `This needs ${mover === 'player' ? `${ex.firstName}'s consent or a court order` : 'your consent or a court order'} (modelled); without it the children do not move. `
    + `Nights become ${newNights} of 14 with you and support becomes `
    + (q.payer === 'none' ? 'nothing either way' : `${orderMoney(S, order, q.monthly)} a month from ${q.payer === 'player' ? 'you' : ex.firstName}`)
    + ' (modelled).' + (fee ? ` Court fee ${money(S, fee)} (modelled), paid either way.` : '');
  return { ok: true, line, fee, abroad, newNights, quote: q, teen, likely: score >= 50, score };
}
export function requestRelocation(S, orderId, opts = {}) {
  const quote = relocationQuote(S, orderId, opts);
  if (!quote.ok) return { ok: false, msg: quote.block };
  const order = orderOf(S, orderId);
  const ex = S.people[order.spouseId];
  const mover = opts.mover || 'player';
  if (opts.via === 'court') payFee(S, quote.fee, 'Relocation court fee');
  if (!quote.likely) {
    recordJournal(S, `Relocation refused: ${mover === 'player' ? 'you' : ex.firstName} may not move `
      + `${quote.abroad ? 'abroad' : 'away'} with the children without consent or a court order in your favour (modelled). The children stay on the current schedule.`, 'family');
    return { ok: false, msg: 'Relocation refused. The children stay on the current schedule.' };
  }
  if (quote.abroad && opts.toCountry) {
    for (const ch of eligibleChildren(S, order)) ch.residenceCountry = opts.toCountry;
    order.relocatedTo = opts.toCountry;
  }
  applySchedule(S, order, quote.newNights, 'relocation');
  recordJournal(S, `Relocation approved ${opts.via === 'court' ? 'by the court' : 'by consent'}: `
    + `${mover === 'player' ? 'you move' : `${ex.firstName} moves`} ${quote.abroad ? `to ${getCountry(opts.toCountry).name}` : 'to another town'} with the children. `
    + `Nights are now ${quote.newNights} of 14 with you and support was re-priced from the new schedule (modelled).`, 'family');
  return { ok: true, msg: 'Relocation approved and the schedule re-priced.' };
}

/* ---- Stepfamily ---- */
export function stepchildrenOf(S) {
  const spouseIds = new Set(S.relations?.spouseIds || []);
  return Object.values(S.people || {}).filter(p => p?.alive && p.age < 18
    && !(p.parentIds || []).includes('player')
    && (p.parentIds || []).some(id => spouseIds.has(id)));
}
export function stepBond(S, childId) {
  S.family ??= {}; S.family.stepBonds ??= {};
  return S.family.stepBonds[childId] ?? 30;
}
function setStepBond(S, childId, value) {
  S.family ??= {}; S.family.stepBonds ??= {};
  S.family.stepBonds[childId] = Math.max(0, Math.min(100, Math.round(value)));
}
/* Blended-household cost: a stepchild living here eats and uses the
   home like any child, but no support order covers them and the food
   ledger only counts the player's own children — so this is the extra
   monthly cost, modelled from the child food basket and age share. */
export function blendedHouseholdQuote(S) {
  const basket = getCountry(S.country).monthlyBasket2026;
  const rows = stepchildrenOf(S)
    .filter(ch => ch.residenceCountry === S.country
      && (!ch.householdWith || ch.householdWith === 'player' || (S.relations?.spouseIds || []).includes(ch.householdWith)))
    .map(ch => ({ id: ch.id, name: ch.firstName,
      monthly: Math.round(eraLocalCost((basket.foodChild || 0) * childFoodAgeShare(ch.age), S.country, S.year)) }));
  const total = rows.reduce((n, r) => n + r.monthly, 0);
  return { rows, total,
    line: total ? `Stepchildren living here cost ${money(S, total)} a month extra in food and home costs (modelled). A step-parent owes no legal support unless they adopt; this is household cost, not an order.`
      : 'No stepchildren live in this household.' };
}
export function stepParentQuote(S, childId, action = 'bond') {
  const ch = S.people[childId];
  if (!ch || !stepchildrenOf(S).some(p => p.id === childId))
    return { ok: false, block: 'That child is not your stepchild on this record.' };
  const basket = getCountry(S.country).monthlyBasket2026;
  if (action === 'bond') {
    const cost = Math.round(eraLocalCost((basket.foodChild || 0) * 0.25, S.country, S.year));
    return { ok: true, cost, line: `A day out and time together with ${ch.firstName} costs ${money(S, cost)} (modelled) and builds the step-parent bond, now ${stepBond(S, childId)} of 100. It creates no legal duty.` };
  }
  if (action === 'adopt') {
    const rule = coparentRule(S.country);
    const others = (ch.parentIds || []).filter(id => !(S.relations?.spouseIds || []).includes(id));
    const otherAlive = others.map(id => S.people[id]).find(p => p?.alive);
    const fee = Math.round(eraLocalCost(basket.rentModest * 0.75, S.country, S.year));
    return { ok: true, cost: fee, needsConsent: rule.stepAdoptionConsent && !!otherAlive,
      otherParentId: otherAlive?.id || null,
      line: `Adopting ${ch.firstName} costs ${money(S, fee)} in court and papers (modelled). `
        + (otherAlive ? `${otherAlive.firstName}, the other birth parent, must consent (modelled); adoption ends their support duty and makes you a legal parent with the same duty as a birth parent.`
          : 'The other birth parent is not alive on this record, so no consent is needed (modelled). Adoption makes you a legal parent with the same duty as a birth parent.') };
  }
  return { ok: false, block: 'Unknown step-parent action.' };
}
export function stepParentAction(S, childId, action = 'bond') {
  const quote = stepParentQuote(S, childId, action);
  if (!quote.ok) return { ok: false, msg: quote.block };
  const ch = S.people[childId];
  if (action === 'bond') {
    payFee(S, quote.cost, `Day out with stepchild ${ch.firstName}`);
    setStepBond(S, childId, stepBond(S, childId) + 8);
    if (ch.rel) { ch.rel.affection = Math.min(100, (ch.rel.affection ?? 65) + 4); ch.rel.trust = Math.min(100, (ch.rel.trust ?? 65) + 3); }
    recordJournal(S, `Time with your stepchild ${ch.firstName}: ${money(S, quote.cost)} spent, bond now ${stepBond(S, childId)} of 100 (modelled). No legal duty is created.`, 'family');
    return { ok: true, msg: `Bond with ${ch.firstName} is now ${stepBond(S, childId)} of 100.` };
  }
  /* Adoption: consent first, fee only on success so quote = charge. */
  if (quote.needsConsent) {
    const other = S.people[quote.otherParentId];
    const consent = ((other?.rel?.trust ?? 50) + (other?.rel?.affection ?? 50)) / 2 - (other?.rel?.resentment ?? 0) * 0.5;
    if (consent < 50) {
      recordJournal(S, `${other.firstName} would not consent to you adopting ${ch.firstName}. You remain a step-parent: close, but with no legal duty (modelled).`, 'family');
      return { ok: false, msg: `${other.firstName} would not consent to the adoption.` };
    }
  }
  payFee(S, quote.cost, `Step-parent adoption of ${ch.firstName}`);
  ch.parentIds = [...new Set([...(ch.parentIds || []), 'player'])];
  ch.adoptedByStepParent = true;
  if (!(S.relations.childIds || []).includes(ch.id)) S.relations.childIds.push(ch.id);
  /* The other birth parent's support duty for this child ends. */
  for (const order of S.marriage?.divorceOrders || []) {
    if ((order.childIds || []).includes(ch.id) && order.spouseId === quote.otherParentId) {
      order.childIds = order.childIds.filter(id => id !== ch.id);
      order.adoptionEndedSupport = { childId: ch.id, year: S.year, month: S.month };
    }
  }
  setStepBond(S, childId, stepBond(S, childId) + 15);
  recordJournal(S, `You adopted ${ch.firstName} for ${money(S, quote.cost)} (modelled). You are now a legal parent with the same support duty as a birth parent, and the other birth parent's support duty for ${ch.firstName} has ended.`, 'family');
  return { ok: true, msg: `${ch.firstName} is now your adopted child.` };
}

/* ---- Monthly tick: enforcement, recalculation triggers, blended
   costs, holiday charge, ex's new partner. Runs after the household
   settlement, so arrears already reflect this month's support. ---- */
export function tickCoParentingMonthly(S) {
  const events = [];
  for (const order of S.marriage?.divorceOrders || []) {
    const ex = S.people[order.spouseId];
    if (!ex?.alive) continue;
    const kids = eligibleChildren(S, order).length;
    /* Recalculation triggers: income moved 20%+, either parent
       remarried, or a new minor child arrived. The ex files when the
       change favours the ex; otherwise it waits for the player. */
    const priced = order.pricedIncomes || { player: playerMonthlyIncome(S), ex: exMonthlyIncome(S, ex) };
    const pInc = playerMonthlyIncome(S), eInc = exMonthlyIncome(S, ex);
    const remarried = (S.relations?.spouseIds || []).some(id => id !== order.spouseId && S.people[id]?.alive)
      || ex.maritalStatus === 'married' && (ex.spouseIds || []).some(id => id !== 'player');
    const others = otherMinorChildren(S, 'player', order) + otherMinorChildren(S, order.spouseId, order);
    const trigger = kids && !order.reviewPending && (
      (priced.player > 0 && Math.abs(pInc - priced.player) / priced.player >= 0.2)
      || (priced.ex > 0 && Math.abs(eInc - priced.ex) / priced.ex >= 0.2)
      || (remarried && !order.remarriageReviewSeen)
      || (others !== (order.pricedOtherChildren ?? 0)));
    if (trigger) {
      order.reviewDue = { year: S.year, month: S.month,
        reason: others !== (order.pricedOtherChildren ?? 0) ? 'new_child'
          : remarried && !order.remarriageReviewSeen ? 'remarriage' : 'income_change' };
      if (remarried) order.remarriageReviewSeen = true;
      order.pricedOtherChildren = others;
      const nights = order.schedule?.playerNightsPer14 ?? 7;
      const q = supportTransferQuote(S, order, nights);
      const exGains = (order.payer === 'spouse' && q.signed > -order.monthlySupport)
        || (order.payer === 'player' && q.signed > order.monthlySupport);
      const now = nowOf(S);
      if (exGains && (order.lastReviewAt == null || now - order.lastReviewAt >= 6)) {
        order.reviewPending = { filedAt: now, dueAt: now + 1, filedBy: 'ex' };
        recordJournal(S, `${ex.firstName} asked for a support review after a change in circumstances (${order.reviewDue.reason.replace('_', ' ')}). A new spouse's income is not counted — a step-parent owes no support unless they adopt — but a new child and changed incomes are (modelled).`, 'family');
        events.push('ex-review');
      } else {
        recordJournal(S, `Circumstances changed (${order.reviewDue.reason.replace('_', ' ')}), so child support with ${ex.firstName} can be reviewed. A new spouse's income is not counted; a new child and changed incomes are (modelled).`, 'family');
        events.push('review-due');
      }
      order.pricedIncomes = { player: pInc, ex: eInc };
    }
    /* Ex's new partner: named once, cooperation shifts a little. */
    const exPartner = (ex.spouseIds || []).map(id => S.people[id]).find(p => p?.alive && p.id !== 'player');
    if (exPartner && !order.exPartnerSeen) {
      order.exPartnerSeen = exPartner.id;
      if (ex.rel) ex.rel.resentment = Math.max(0, (ex.rel.resentment ?? 0) - 5);
      recordJournal(S, `${ex.firstName} has a new partner, ${exPartner.firstName}. The children now have a step-parent in that home too; ${exPartner.firstName} owes them no legal support unless they adopt (modelled).`, 'family');
      events.push('ex-partner');
    }
    /* Arrears enforcement: wage garnishment after the modelled wait,
       capped as a share of the payer's gross pay, through the same
       ledger both ways. */
    const rule = coparentRule(order.country);
    const arrearsLocal = Math.round(convertCurrency(Math.max(0, order.arrears || 0), order.country, S.country, S.year));
    if (arrearsLocal > 0) {
      order.arrearsMonths = (order.arrearsMonths || 0) + 1;
      if (order.arrearsMonths > rule.garnishAfterMonths) {
        const payerIncome = order.payer === 'player' ? pInc : eInc;
        const taken = Math.min(arrearsLocal, Math.floor(payerIncome * rule.garnishCap));
        if (taken > 0) {
          if (order.payer === 'player') {
            payFee(S, taken, 'Child support arrears taken from wages');
            ex.career ??= {}; ex.career.savingsLocal = (Number(ex.career.savingsLocal) || 0)
              + convertCurrency(taken, S.country, ex.residenceCountry || S.country, S.year);
          } else {
            walletMove(S, taken, 'Child support arrears taken from other parent wages', 'family');
          }
          const left = arrearsLocal - taken;
          order.arrears = convertCurrency(left, S.country, order.country, S.year);
          order.lastGarnished = taken;
          recordJournal(S, `Enforcement took ${money(S, taken)} from ${order.payer === 'player' ? 'your' : `${ex.firstName}'s`} wages for support arrears (${Math.round(rule.garnishCap * 100)}% of gross pay at most, modelled). ${left > 0 ? `${money(S, left)} is still owed.` : 'The arrears are cleared.'}`, 'family');
          events.push('garnished');
          if (left <= 0) order.arrearsMonths = 0;
        }
      }
    } else order.arrearsMonths = 0;
    /* Holiday charge each December, exactly as quoted. */
    if (order.holidaySplit && S.month === 12 && kids) {
      const q = holidayQuote(S, order.id, order.holidaySplit.plan);
      if (q.ok && q.playerShare > 0) {
        payFee(S, q.playerShare, 'Holiday split share');
        ex.career ??= {}; ex.career.savingsLocal = Math.max(0, (Number(ex.career.savingsLocal) || 0)
          - convertCurrency(q.exShare, S.country, ex.residenceCountry || S.country, S.year));
        recordJournal(S, `Holiday split settled for the year: you paid ${money(S, q.playerShare)}, ${ex.firstName} paid ${money(S, q.exShare)} (modelled, split by income).`, 'family');
        events.push('holiday');
      }
    }
  }
  /* Blended household: stepchildren living here, charged monthly. */
  const blended = blendedHouseholdQuote(S);
  if (blended.total > 0) {
    payFee(S, blended.total, 'Stepchildren household costs');
    events.push('blended');
  }
  return events;
}

/* One plain summary for the family agreement card. */
export function coparentSummary(S, order) {
  const ex = S.people[order.spouseId];
  if (!ex?.alive) return null;
  const rawNights = order.schedule?.playerNightsPer14
    ?? S.people[order.childIds?.[0]]?.custody?.playerNightsPer14;
  const nights = Number.isFinite(Number(rawNights)) && rawNights != null
    ? Math.max(0, Math.min(14, Math.round(Number(rawNights)))) : null;
  const rule = coparentRule(order.country);
  const teen = teenPreference(S, order);
  return {
    nights: nights ?? null,
    line: [
      nights != null ? `${nights} of 14 nights with you, ${14 - nights} with ${ex.firstName}.` : null,
      order.holidaySplit ? `Holidays: ${order.holidaySplit.plan === 'alternate' ? 'alternate by year' : 'half in each home'}.` : 'No holiday split set.',
      (order.arrears || 0) > 0
        ? `Arrears can be taken from wages after ${rule.garnishAfterMonths} month${rule.garnishAfterMonths === 1 ? '' : 's'}, at most ${Math.round(rule.garnishCap * 100)}% of gross pay (modelled). ${rule.note}`
        : `If support falls behind, arrears can be taken from wages after ${rule.garnishAfterMonths} month${rule.garnishAfterMonths === 1 ? '' : 's'}, at most ${Math.round(rule.garnishCap * 100)}% of gross pay (modelled).`,
      teen.heard.length ? `${teen.heard.join(' and ')} can be heard on custody from age ${teen.age} here (modelled) and would choose ${teen.wants === 'player' ? 'more nights with you' : teen.wants === 'spouse' ? `more nights with ${ex.firstName}` : 'either home'}.` : null,
      order.reviewDue ? 'Circumstances changed, so support can be reviewed.' : null,
    ].filter(Boolean).join(' '),
  };
}
