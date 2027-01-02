/* Weak35-C — flatshare / housemates, the tenant side: ONE owner.
 *
 * Before (measured on weak34 dc8f3366, grep-verified):
 * "flatshare" and "housemate" in zero files under src/,
 * "roommate" only in one university event card, "bedspace"
 * only as a word the Saudi family-sponsorship check refuses.
 * Weak32-A built the owner side (a lodger in your spare room);
 * the tenant side — a room in a house other people live in,
 * the normal young-adult, student and migrant home — did not
 * exist. You rented a whole home, lived with parents, owned,
 * or were homeless.
 *
 * Now, extending those owners and duplicating none:
 *  - three honest forms: a private flatshare, student halls
 *    (bills in the one payment, term minimum, students only),
 *    and a bedspace where that is the real shape (Gulf,
 *    Singapore dormitories, Indian PG beds) — a bed in a
 *    shared room, named as such. Room tiers single / double /
 *    ensuite (bed / partition in a bedspace), rent share
 *    exact, and the household bills — utilities, the
 *    council-tax-equivalent where tenants carry one,
 *    broadband (a landline share before the broadband era,
 *    nothing before that) — split so the shares sum to the
 *    household bill to the unit.
 *  - joint liability where the local form is joint (a
 *    housemate's unpaid rent can land on you, bounded at one
 *    month of your own share, and what you cover is owed back
 *    to you) and several liability where each room is its own
 *    agreement (only your share is yours). The words say
 *    which, plainly, before you sign.
 *  - a deposit in weeks of the rent share, capped where a cap
 *    is real, held as the playerLease deposit weak33-C's
 *    scheme table protects and adjudicates: leaving reuses
 *    closePlayerLease, with the adjudication cap stamped
 *    where a scheme adjudicates. Notice by country, an
 *    early-exit fee quoted and charged to the unit.
 *  - housemates as recorded people (createPerson on a
 *    stand-in stream, so the life's seeded rolls never move):
 *    they leave and are replaced, fall into arrears, make
 *    noise and kitchen friction both ways, can become
 *    friends; a partner moving in needs consent and re-splits
 *    the bills exactly; subletting needs consent where it is
 *    allowed at all and is refused where it is banned.
 *  - move-out truth: joining ends the old lease (deposit
 *    back), stops parents' board, and leaves an owned home
 *    standing as a second home with its own costs — never
 *    two rents for one life. The monthly share is the
 *    housing.monthlyRent the settlement already charges, so
 *    settlement = quoted share exactly, and the basket's
 *    utilities leave while the bills share carries them.
 *
 * Money rules, the same as every weak slice: quote = charge
 * to the unit, every figure labelled modelled where printed,
 * era gates named in the words, outcomes hashed from the
 * record and the date, never the life's seeded stream. No
 * money printer: a room costs its share every month, joint
 * cover is bounded and owed back, a sublet only ever returns
 * your own share while you stay liable for it. */
import { ensureExtendedState, recordJournal, walletMove, createPerson, nextId } from '../core/schema.js';
import { formatMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { eraLocalCost, eraLocalRentCost } from '../data/economy.js';
import { hashSeed, clamp } from '../core/rng.js';
import {
  FLATSHARE_COUNTRY, flatshareProfile, depositWeeksFor, depositCapInForce,
  localTaxStands, ensureFlatshareRecord
} from '../data/flatshareData.js';
import { homeRetrofitProfile } from '../data/homeRetrofitData.js';
import { closePlayerLease, playerLeaseRefundPreview } from './playerTenancy.js';
import { childFoodEquivalent } from './custodyCosts.js';

export { FLATSHARE_COUNTRY, ensureFlatshareRecord };
const round = v => Math.round(Number(v) || 0);
const num = v => Math.max(0, Number(v) || 0);
const money = (S, v) => formatMoney(round(v), S.country);
const absIdx = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const weeksWord = n => `${n} week${n === 1 ? '' : 's'}`;
const peopleWord = n => `${n} ${n === 1 ? 'person' : 'people'}`;
export const ensureFlatshare = S => ensureFlatshareRecord(S);
const adult = S => (Number(S.player?.age) || 0) >= 18;
const isStudent = S => !!(S.education && S.education.university);
const basketOf = S => getCountry(S.country)?.monthlyBasket2026 || {};
function vitalsMove(S, key, delta) {
  const v = S.player?.vitals;
  if (v) v[key] = clamp((Number(v[key]) || 0) + delta);
}
function cashRefusal(S, what, costLocal) {
  return { ok: false,
    msg: `${what} costs ${money(S, costLocal)} and you hold ${money(S, S.money.cash)} in cash. Nothing was charged.` };
}
/* Split a household bill by weights so the shares sum to the
   bill to the unit (largest remainder). */
export function splitExact(total, weights) {
  const t = round(total);
  const w = weights.map(x => Math.max(0, Number(x) || 0));
  const sumW = w.reduce((a, b) => a + b, 0) || 1;
  const raw = w.map(x => t * x / sumW);
  const shares = raw.map(x => Math.floor(x));
  let left = t - shares.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i])
    .sort((a, b) => b[0] - a[0]).map(x => x[1]);
  for (let i = 0; left > 0; i = (i + 1) % order.length) { shares[order[i]] += 1; left -= 1; }
  return shares;
}

export const FLATSHARE_KINDS = {
  flatshare: { label: 'private flatshare', tiers: ['single', 'double', 'ensuite'],
    baseShare: 0.62, billsIncluded: false },
  halls: { label: 'student halls', tiers: ['single', 'ensuite'],
    baseShare: 0.55, billsIncluded: true },
  bedspace: { label: 'bedspace', tiers: ['bed', 'partition'],
    baseShare: 0.34, billsIncluded: true }
};
const TIER_WEIGHT = { bed: 1, partition: 1.3, single: 1, double: 1.25, ensuite: 1.45 };
const TIER_WORDS = {
  bed: 'a bed in a shared room', partition: 'a partitioned corner of a shared room',
  single: 'a single room', double: 'a double room', ensuite: 'an ensuite room'
};
/* The household on offer this month: size and the other rooms'
   tiers, hashed from place and date so the quote you read is
   the house you join. */
function householdOnOffer(S, kind) {
  const h = hashSeed(`flatshare:${S.country}:${kind}:${S.year}:${S.month}`);
  const size = kind === 'flatshare' ? 3 + (h % 2)
    : kind === 'halls' ? 4 + (h % 3) : 4 + (h % 5);
  const tiers = [];
  for (let i = 1; i < size; i++) {
    const r = hashSeed(`flatshare-room:${S.country}:${kind}:${S.year}:${S.month}:${i}`) % 100;
    tiers.push(kind === 'bedspace' ? 'bed'
      : kind === 'halls' ? 'single'
      : r < 55 ? 'single' : r < 85 ? 'double' : 'ensuite');
  }
  return { size, housemateTiers: tiers };
}
function billsHousehold(S, kind, size) {
  const p = flatshareProfile(S.country);
  const b = basketOf(S);
  const utilities = round(eraLocalCost((b.utilities || 0) * (1 + 0.25 * (size - 1)), S.country, S.year));
  const exempt = kind === 'halls' && isStudent(S) && p.studentTaxExempt;
  const localTax = !exempt && localTaxStands(S.country, S.year)
    ? round(eraLocalCost((b.rentModest || 0) * p.localTaxPct, S.country, S.year)) : 0;
  const netName = S.year >= 2000 ? 'broadband' : S.year >= 1970 ? 'landline' : '';
  const net = netName
    ? round(eraLocalCost((b.phoneInternet || 0) * (S.year >= 2000 ? 0.8 : 0.4), S.country, S.year)) : 0;
  /* Era name: British council tax was rates before 1990. */
  const localTaxName = S.country === 'gbr' && S.year < 1990 ? 'rates' : p.localTaxName;
  return { utilities, localTax, localTaxName, exempt,
    net, netName, total: utilities + localTax + net };
}
const incomeOf = S => round(num(S.career?.employed ? S.career?.job?.monthlyGross : 0));
const parentAlive = S => [S.relations?.fatherId, S.relations?.motherId]
  .some(id => id && S.people?.[id]?.alive);

export function flatshareQuote(S, kind, tier) {
  const p = flatshareProfile(S.country);
  const k = FLATSHARE_KINDS[kind];
  const q = { ok: false, kind, tier, prof: p, lock: '', modelled: true };
  if (!k || !k.tiers.includes(tier)) { q.lock = 'That room is not on offer (modelled). Nothing is charged.'; return q; }
  if (!adult(S)) { q.lock = 'A shared house in your own name opens at 18 (modelled). Nothing is charged.'; return q; }
  const f = ensureFlatshare(S);
  if (f.tenancy) {
    q.lock = `You already live in ${f.tenancy.homeName} (modelled). Leave that shared house before joining another; nothing is charged.`;
    return q;
  }
  if (kind === 'halls' && !p.halls) {
    q.lock = `No student halls are modelled in ${countryNameInSentence(S.country)} (modelled). Nothing is charged.`;
    return q;
  }
  if (kind === 'bedspace' && !p.bedspace) {
    q.lock = `A bedspace is not the modelled shared form in ${countryNameInSentence(S.country)}: here it is ${p.name} (modelled). Nothing is charged.`;
    return q;
  }
  if (kind === 'bedspace' && S.year < 1970) {
    q.lock = `The migrant bedspace market is not modelled before 1970 in ${countryNameInSentence(S.country)} (modelled). Nothing is charged.`;
    return q;
  }
  if (kind === 'halls' && !isStudent(S)) {
    q.lock = `Student halls are for enrolled students (modelled): enrol first, or take ${p.name} instead. Nothing is charged.`;
    return q;
  }
  if (kind === 'halls' && tier === 'ensuite' && S.year < 1990) {
    q.lock = `Ensuite halls rooms are not modelled before 1990 (modelled): halls rooms then shared a bathroom down the corridor. Nothing is charged.`;
    return q;
  }
  if (childFoodEquivalent(S) > 0) {
    q.lock = `A shared house with housemates is not modelled while your children live with you (modelled): halls, a bedspace and a house share are adult households here. Nothing is charged.`;
    return q;
  }
  const { size, housemateTiers } = householdOnOffer(S, kind);
  const b = basketOf(S);
  const roomRent = t => Math.max(1, round(eraLocalRentCost(
    (b.rentModest || 0) * k.baseShare * TIER_WEIGHT[t], S.country, S.year)));
  const rentShareLocal = roomRent(tier);
  const housemateRentShares = housemateTiers.map(roomRent);
  const householdRentLocal = rentShareLocal
    + housemateRentShares.reduce((a, x) => a + x, 0);
  const bills = billsHousehold(S, kind, size);
  const splitBill = total => splitExact(total, Array(size).fill(1));
  const utilShares = splitBill(bills.utilities);
  const taxShares = splitBill(bills.localTax);
  const netShares = splitBill(bills.net);
  const billsShareLocal = utilShares[0] + taxShares[0] + netShares[0];
  const totalShareLocal = rentShareLocal + billsShareLocal;
  const depWeeks = kind === 'halls' ? Math.min(4, depositWeeksFor(S.country, S.year))
    : depositWeeksFor(S.country, S.year);
  const depositLocal = round(rentShareLocal * depWeeks * 12 / 52);
  const income = incomeOf(S);
  const guarantorNeeded = isStudent(S) || income < totalShareLocal * 2.5;
  const guarantorFeeLocal = guarantorNeeded && !parentAlive(S)
    ? round(rentShareLocal * 12 / 52) : 0;
  if (!isStudent(S) && income > 0 && totalShareLocal > income * 0.6) {
    q.lock = `The ${TIER_WORDS[tier]} in ${p.name} costs ${money(S, totalShareLocal)} a month all in (modelled), over 60% of your ${money(S, income)} monthly pay: no landlord or housemates modelled here take that risk. A cheaper room or more pay is the road. Nothing is charged.`;
    return q;
  }
  const scheme = homeRetrofitProfile(S.country).dep;
  const schemeStands = scheme.schemeFrom > 0 && S.year >= scheme.schemeFrom;
  Object.assign(q, { ok: true, size, housemateTiers, housemateRentShares,
    rentShareLocal, householdRentLocal, bills,
    utilShareLocal: utilShares[0], taxShareLocal: taxShares[0], netShareLocal: netShares[0],
    utilShares, taxShares, netShares, billsShareLocal, totalShareLocal,
    depositWeeks: depWeeks, depositLocal, income, guarantorNeeded, guarantorFeeLocal,
    liability: kind === 'flatshare' ? p.liability : 'several',
    noticeWeeks: p.noticeWeeks, minTermMonths: kind === 'halls' ? 9 : p.minTermMonths,
    schemeStands, schemeName: schemeStands ? scheme.scheme : '',
    adjudication: !!scheme.adjudication && schemeStands,
    dueNowLocal: depositLocal + guarantorFeeLocal });
  const billsWords = `The household bills are ${money(S, bills.total)} a month: utilities ${money(S, bills.utilities)}${bills.localTax > 0 ? `, ${bills.localTaxName} ${money(S, bills.localTax)}` : bills.exempt ? `, and no ${bills.localTaxName} because an all-student household is exempt (modelled)` : ', and no local tax bill lands on tenants here (modelled)'}${bills.net > 0 ? `, ${bills.netName} ${money(S, bills.net)}` : ', and no broadband or landline bill stands in this era (modelled)'}. Split ${size} ways the shares sum to each bill exactly; yours is ${money(S, billsShareLocal)} (utilities ${money(S, q.utilShareLocal)}${bills.localTax > 0 ? `, ${bills.localTaxName} ${money(S, q.taxShareLocal)}` : ''}${bills.net > 0 ? `, ${bills.netName} ${money(S, q.netShareLocal)}` : ''})`;
  const liabilityWords = q.liability === 'joint'
    ? `Liability is joint (modelled): each of you answers for the whole household rent of ${money(S, householdRentLocal)}, so a housemate's unpaid rent can land on you, bounded here at one month of your own share, and what you cover is owed back to you`
    : `Liability is several (modelled): your agreement is your room only, a housemate's unpaid rent are the landlord's problem with them, never a charge on you`;
  const moveWords = S.housing?.mode === 'parents'
    ? 'Moving out ends the board you pay your parents; you pay this share instead, never both'
    : S.housing?.mode === 'owned'
      ? 'Your owned home stays yours and its own costs stand as a second home; this share is the only rent you pay'
      : S.housing?.mode === 'rent'
        ? `Your current lease ends on the move and its deposit comes back (about ${money(S, playerLeaseRefundPreview(S).refundedLocal)} at today's preview); you never pay two rents`
        : 'This becomes your home; any shelter-bed charge stops';
  q.line = `Join ${kind === 'halls' ? 'student halls, a flat of student rooms' : kind === 'bedspace' ? `${p.name} in a bedspace house` : `${p.name}, a shared house`} of ${peopleWord(size)} in ${countryNameInSentence(S.country)} (modelled; ${p.note}). Your room is ${TIER_WORDS[tier]} at a rent share of exactly ${money(S, rentShareLocal)} a month; the whole household rent is ${money(S, householdRentLocal)}. ${billsWords}. ${k.billsIncluded
    ? `Bills are included in the one payment, so exactly ${money(S, totalShareLocal)} a month moves in the settlement, named room and bills inside it`
    : `So exactly ${money(S, totalShareLocal)} a month moves in the settlement, rent share and bills share together`}, and the basket's own utilities leave while this bills share carries them. ${liabilityWords}. The deposit is exactly ${money(S, depositLocal)} (${weeksWord(depWeeks)} of the rent share${depositCapInForce(S.country, S.year) && kind !== 'halls' ? `, capped by the modelled deposit cap in force in ${S.year}` : ''}), charged now and held as your money, not spent${schemeStands ? `, protected in ${scheme.scheme}` : ', with no deposit protection scheme modelled here'}. ${guarantorNeeded
    ? parentAlive(S)
      ? 'A guarantor is asked because you are a student or your income is thin against the share (modelled); a parent stands as guarantor, so no fee is charged'
      : `A guarantor is asked because you are a student or your income is thin against the share (modelled); with no parent to stand, a guarantor fee of exactly ${money(S, guarantorFeeLocal)} is charged now`
    : 'No guarantor is asked: your pay covers the share (modelled)'}. Notice to leave is ${weeksWord(p.noticeWeeks)} after a minimum stay of ${monthsWord(q.minTermMonths)} (modelled); leaving inside notice costs the share for the notice months left, capped at 2 months. ${moveWords}. Housing-cost support, where claimed on the Finance tab, reads this rent share like any rent and tapers against income (modelled); child benefit, where claimed, is per child and does not change with a shared house (modelled).`;
  return q;
}

/* Housemates are recorded people, created on a stand-in
   stream (the careerMarket shape) so joining a house never
   moves the life's seeded rolls. */
function makeHousemate(S, tier, rentShareLocal, billsShareLocal) {
  const f = ensureFlatshare(S);
  const standIn = { ...S,
    rngState: typeof f.rngState === 'number' ? f.rngState
      : hashSeed(`${S.seed ?? 'world-life'}:flatshare`) };
  const age = isStudent(S) || S.player.age < 30
    ? 19 + (hashSeed(`hm-age:${standIn.rngState}`) % 12)
    : Math.max(19, S.player.age - 8 + (hashSeed(`hm-age:${standIn.rngState}`) % 16));
  const person = createPerson(standIn, { role: 'friend', relationLabel: 'Housemate',
    nationality: S.country, residenceCountry: S.country, city: S.city, age });
  f.rngState = standIn.rngState;
  S.seq = standIn.seq;
  S.personSeq = standIn.personSeq;
  S.people[person.id] = person;
  return { personId: person.id, name: person.fullName, tier,
    rentShareLocal, billsShareLocal, totalShareLocal: rentShareLocal + billsShareLocal,
    arrearsLocal: 0, owedToPlayerLocal: 0, sinceAbs: absIdx(S),
    reliability: person.traits?.reliability ?? 60, befriended: false };
}
const homeNameFor = (S, kind, tier) => kind === 'bedspace'
  ? `Shared bedspace house — ${TIER_WORDS[tier]}`
  : kind === 'halls' ? `Student halls — ${TIER_WORDS[tier]}`
  : `Shared house — ${TIER_WORDS[tier]} (flatshare)`;

export function joinFlatshare(S, kind, tier) {
  ensureExtendedState(S);
  const q = flatshareQuote(S, kind, tier);
  if (!q.ok) return { ok: false, msg: q.lock, quote: q };
  const refundComing = playerLeaseRefundPreview(S).refundedLocal;
  if (num(S.money.cash) + refundComing < q.dueNowLocal + q.totalShareLocal)
    return { ok: false, quote: q,
      msg: `Joining needs ${money(S, q.dueNowLocal)} charged now (deposit${q.guarantorFeeLocal ? ' and guarantor fee' : ''}) with the first month's ${money(S, q.totalShareLocal)} share held in reserve, ${money(S, q.dueNowLocal + q.totalShareLocal)} in all${refundComing ? `, counting the ${money(S, refundComing)} deposit coming back from your old lease` : ''}, and you hold ${money(S, S.money.cash)} in cash (modelled). Nothing was charged.` };
  closePlayerLease(S);
  if (q.depositLocal > 0)
    walletMove(S, -q.depositLocal, `Refundable flatshare deposit, ${homeNameFor(S, kind, tier)} (modelled)`, 'housing');
  if (q.guarantorFeeLocal > 0)
    walletMove(S, -q.guarantorFeeLocal, 'Guarantor fee for the shared house (modelled)', 'housing');
  const homeId = `flatshare_${absIdx(S)}_${kind}`;
  const housemates = q.housemateTiers.map((t, i) => makeHousemate(S, t,
    q.housemateRentShares[i],
    q.utilShares[i + 1] + q.taxShares[i + 1] + q.netShares[i + 1]));
  const tenancy = { id: nextId(S, 'flatshare'), kind, tier, homeId,
    homeName: homeNameFor(S, kind, tier), country: S.country,
    size: q.size, splitCount: q.size, liability: q.liability,
    rentShareLocal: q.rentShareLocal, billsShareLocal: q.billsShareLocal,
    utilShareLocal: q.utilShareLocal, taxShareLocal: q.taxShareLocal,
    netShareLocal: q.netShareLocal, totalShareLocal: q.totalShareLocal,
    householdRentLocal: q.householdRentLocal, bills: q.bills,
    depositLocal: q.depositLocal, noticeWeeks: q.noticeWeeks,
    minTermMonths: q.minTermMonths, startedAbs: absIdx(S),
    housemates, vacancies: [], partnerIn: false, partnerRentUpliftLocal: 0,
    sublet: null, noticeEndsAbs: null, coverArrearsLocal: 0,
    lastChoresAbs: null, lastPartnerAskAbs: null, lastSubletAskAbs: null,
    adjudication: q.adjudication, schemeName: q.schemeName, modelled: true };
  ensureFlatshare(S).tenancy = tenancy;
  S.housing.playerLease = { id: nextId(S, 'lease'), homeId, name: tenancy.homeName,
    country: S.country, deposit: q.depositLocal, status: 'active',
    startedAt: absIdx(S), flatshare: true,
    landlord: kind === 'halls' ? 'Student halls provider' : 'Landlord of the shared house' };
  S.housing.mode = 'rent';
  S.housing.currentHomeId = homeId;
  S.housing.currentHomeName = tenancy.homeName;
  S.housing.monthlyRent = q.totalShareLocal;
  S.housing.rentIndexedYear = S.year;
  S.housing.rentCountry = S.country;
  S.housing.landlordEntityId = null;
  vitalsMove(S, 'happiness', 2);
  vitalsMove(S, 'stress', 2);
  const names = housemates.map(h => h.name).join(', ');
  const msg = `You moved into ${tenancy.homeName} in ${countryNameInSentence(S.country)} (modelled): ${TIER_WORDS[tier]} in a household of ${peopleWord(q.size)} with ${names}. Exactly ${money(S, q.totalShareLocal)} a month moves in the settlement (${money(S, q.rentShareLocal)} rent share and ${money(S, q.billsShareLocal)} bills share), the ${money(S, q.depositLocal)} deposit is held as your money${q.guarantorFeeLocal ? `, and the ${money(S, q.guarantorFeeLocal)} guarantor fee was charged` : ''}. Liability is ${q.liability} (modelled) and notice is ${weeksWord(q.noticeWeeks)} after ${monthsWord(q.minTermMonths)}.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q, tenancy };
}

export function tenancyWords(S) {
  const t = ensureFlatshare(S).tenancy;
  if (!t) return '';
  const p = flatshareProfile(t.country);
  const names = t.housemates.map(h =>
    `${h.name} (${TIER_WORDS[h.tier]}, ${money(S, h.totalShareLocal)} a month${h.arrearsLocal > 0 ? `, ${money(S, h.arrearsLocal)} unpaid` : ''}${h.owedToPlayerLocal > 0 ? `, owes you ${money(S, h.owedToPlayerLocal)}` : ''})`).join('; ');
  return `You live in ${t.homeName} (modelled): ${TIER_WORDS[t.tier]} in a household of ${peopleWord(t.size)}${t.partnerIn ? ' with your partner moved in' : ''}. Exactly ${money(S, t.totalShareLocal)} a month moves in the settlement: ${money(S, t.rentShareLocal)} rent share and ${money(S, t.billsShareLocal)} bills share (utilities ${money(S, t.utilShareLocal)}${t.taxShareLocal > 0 ? `, ${t.bills.localTaxName} ${money(S, t.taxShareLocal)}` : ''}${t.netShareLocal > 0 ? `, ${t.bills.netName} ${money(S, t.netShareLocal)}` : ''}), the shares summing to the household bills of ${money(S, t.bills.total)} exactly. Liability is ${t.liability} (modelled)${t.liability === 'joint'
    ? ': a housemate\'s unpaid rent can land on you, bounded at one month of your share, and what you cover is owed back'
    : ': only your own share is ever yours to pay'}. The ${money(S, t.depositLocal)} deposit is held as your money${t.schemeName ? `, protected in ${t.schemeName}` : ', with no deposit protection scheme modelled here'}. Notice is ${weeksWord(t.noticeWeeks)} after a minimum stay of ${monthsWord(t.minTermMonths)}${t.noticeEndsAbs ? `; your notice runs out in ${monthsWord(Math.max(0, t.noticeEndsAbs - absIdx(S)))}` : ''} (modelled; ${p.note}). Housemates: ${names || 'none just now, a room stands empty'}.${t.sublet ? ` Your room is sublet for ${monthsWord(t.sublet.monthsLeft)} more; the subtenant's ${money(S, t.totalShareLocal)} a month comes back to you and you stay liable for the share (modelled).` : ''}${t.coverArrearsLocal > 0 ? ` Joint cover you could not pay stands at ${money(S, t.coverArrearsLocal)} (modelled).` : ''}`;
}

/* Leaving: notice first, or now for the quoted fee. The
   deposit settles through closePlayerLease, with weak33-C's
   adjudication cap stamped where a scheme adjudicates. */
const noticeMonths = t => Math.max(1, round(t.noticeWeeks * 12 / 52));
export function earlyExitQuote(S) {
  const t = ensureFlatshare(S).tenancy;
  if (!t) return { ok: false, lock: 'You do not live in a shared house (modelled). Nothing is charged.' };
  const minTermEnds = t.startedAbs + t.minTermMonths;
  const noticeEnds = Math.max(absIdx(S) + noticeMonths(t), minTermEnds);
  const monthsLeft = t.noticeEndsAbs != null
    ? Math.max(0, t.noticeEndsAbs - absIdx(S))
    : Math.max(0, noticeEnds - absIdx(S));
  const feeMonths = Math.min(2, monthsLeft);
  const feeLocal = t.totalShareLocal * feeMonths;
  return { ok: true, feeLocal, feeMonths, monthsLeft, noticeEnds,
    line: `Leave ${t.homeName} now (modelled): ${monthsWord(monthsLeft)} of notice and minimum stay stand, so the early-exit fee is exactly ${money(S, feeLocal)} (${monthsWord(feeMonths)} of your ${money(S, t.totalShareLocal)} share, capped at 2 months), charged now. The ${money(S, t.depositLocal)} deposit then settles itemised${t.adjudication ? ' with scheme adjudication capping any damage deduction' : ''} and the refund lands in your cash. You need a next home arranged: leaving puts you with no home until you rent, buy, or take a shelter bed.` };
}
function settleLeave(S, reason, feeLocal) {
  const f = ensureFlatshare(S);
  const t = f.tenancy;
  if (feeLocal > 0)
    walletMove(S, -feeLocal, `Early-exit fee, ${t.homeName} (modelled)`, 'housing');
  const lease = S.housing?.playerLease;
  let capWords = '';
  if (t.adjudication && lease?.status === 'active' && lease.homeId === t.homeId) {
    const damageTotal = (Array.isArray(lease.damage) ? lease.damage : [])
      .filter(x => x.status === 'open' && x.playerCaused && x.recorded)
      .reduce((n, x) => n + Math.max(0, Number(x.cost) || 0), 0);
    if (damageTotal > 0) {
      const allowedPct = 50 + (hashSeed(`${t.id}:deposit-adjudication`) % 41);
      lease.adjudicatedDamageCapLocal = Math.ceil(damageTotal * allowedPct / 100);
      capWords = ` Scheme adjudication allowed ${allowedPct}% of the ${money(S, damageTotal)} damage claim on the evidence, capping that deduction at ${money(S, lease.adjudicatedDamageCapLocal)} (modelled).`;
    }
  }
  const closed = closePlayerLease(S);
  for (const h of t.housemates) {
    const person = S.people?.[h.personId];
    if (person && person.relationLabel === 'Housemate')
      person.relationLabel = 'Former housemate';
  }
  f.past.push({ homeName: t.homeName, kind: t.kind, startedAbs: t.startedAbs,
    endedAbs: absIdx(S), depositLocal: t.depositLocal });
  f.tenancy = null;
  if (S.housing.mode === 'rent' && S.housing.currentHomeId === t.homeId) {
    S.housing.mode = 'homeless';
    S.housing.currentHomeId = null;
    S.housing.currentHomeName = 'No home';
    S.housing.monthlyRent = 0;
  }
  const msg = `${reason}${feeLocal > 0 ? ` The early-exit fee was exactly ${money(S, feeLocal)}.` : ''}${capWords} Deposit settled: ${money(S, closed.depositHeldLocal || 0)} held${closed.arrearsDeducted ? `, ${money(S, closed.arrearsDeducted)} against unpaid rent` : ''}${closed.damageDeducted ? `, ${money(S, closed.damageDeducted)} kept for damage` : ''}, ${money(S, closed.refundedLocal || 0)} refunded to your cash (modelled).`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, feeLocal, refundedLocal: closed.refundedLocal || 0 };
}
export function giveNotice(S) {
  ensureExtendedState(S);
  const t = ensureFlatshare(S).tenancy;
  if (!t) return { ok: false, msg: 'You do not live in a shared house (modelled). Nothing was charged.' };
  if (t.noticeEndsAbs != null)
    return { ok: false, msg: `Your notice on ${t.homeName} already runs out in ${monthsWord(Math.max(0, t.noticeEndsAbs - absIdx(S)))} (modelled). Nothing was charged.` };
  t.noticeEndsAbs = Math.max(absIdx(S) + noticeMonths(t), t.startedAbs + t.minTermMonths);
  const msg = `You gave ${weeksWord(t.noticeWeeks)} notice on ${t.homeName} (modelled): you leave in ${monthsWord(t.noticeEndsAbs - absIdx(S))} with no early-exit fee, the share running until then and the deposit settling itemised on the way out. Arrange the next home before the notice runs out.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
export function leaveFlatshareNow(S) {
  ensureExtendedState(S);
  const q = earlyExitQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const t = ensureFlatshare(S).tenancy;
  if (num(S.money.cash) < q.feeLocal)
    return cashRefusal(S, `Leaving ${t.homeName} now`, q.feeLocal);
  return settleLeave(S, `You left ${t.homeName} inside your notice (modelled).`, q.feeLocal);
}
export function payCoverArrears(S) {
  ensureExtendedState(S);
  const t = ensureFlatshare(S).tenancy;
  if (!t || !(t.coverArrearsLocal > 0))
    return { ok: false, msg: 'No joint-cover unpaid rent stand on the shared house (modelled). Nothing was charged.' };
  if (num(S.money.cash) < t.coverArrearsLocal)
    return cashRefusal(S, 'Clearing the joint-cover unpaid rent', t.coverArrearsLocal);
  const amount = t.coverArrearsLocal;
  walletMove(S, -amount, `Joint housemate unpaid-rent cover cleared, ${t.homeName} (modelled)`, 'housing');
  t.coverArrearsLocal = 0;
  const msg = `You cleared exactly ${money(S, amount)} of joint-cover unpaid rent on ${t.homeName} (modelled). What housemates owe you for cover still stands against them.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* Partner moving in: consent first, then the bills re-split
   over one more person and a single room carries a modelled
   double-occupancy uplift. Quote = the new share exactly. */
const partnerOf = S => {
  const id = (S.relations?.spouseIds || [])[0] || S.relations?.partnerId;
  const p = id ? S.people?.[id] : null;
  return p && p.alive ? p : null;
};
export function partnerMoveInQuote(S) {
  const t = ensureFlatshare(S).tenancy;
  if (!t) return { ok: false, lock: 'You do not live in a shared house (modelled). Nothing is charged.' };
  if (t.partnerIn) return { ok: false, lock: `Your partner already lives with you in ${t.homeName} (modelled). Nothing is charged.` };
  const partner = partnerOf(S);
  if (!partner) return { ok: false, lock: 'No partner is on your record to move in (modelled). Nothing is charged.' };
  if (t.kind === 'halls')
    return { ok: false, lock: `Student halls rooms are for the enrolled student alone here (modelled): ${partner.fullName} cannot move into ${t.homeName}. A private flatshare double room is the road. Nothing is charged.` };
  if (t.kind === 'bedspace')
    return { ok: false, lock: `A bedspace is one bed for one person (modelled): ${partner.fullName} cannot move into ${t.homeName}. Nothing is charged.` };
  const split = total => splitExact(total, Array(t.splitCount + 1).fill(1))[0];
  const utilShareLocal = split(t.bills.utilities);
  const taxShareLocal = split(t.bills.localTax);
  const netShareLocal = split(t.bills.net);
  const upliftLocal = t.tier === 'single' ? round(t.rentShareLocal * 0.2) : 0;
  const billsShareLocal = utilShareLocal + taxShareLocal + netShareLocal;
  const totalShareLocal = t.rentShareLocal + upliftLocal + billsShareLocal;
  return { ok: true, partner, utilShareLocal, taxShareLocal, netShareLocal,
    billsShareLocal, upliftLocal, totalShareLocal,
    line: `Ask the housemates and landlord for ${partner.fullName} to move into your ${TIER_WORDS[t.tier]} in ${t.homeName} (modelled consent, asked once a month). If they agree, the household bills of ${money(S, t.bills.total)} re-split ${t.splitCount + 1} ways, shares still summing to each bill exactly, your bills share falling to ${money(S, billsShareLocal)}${upliftLocal ? `, and a single room shared by two carries a modelled uplift of ${money(S, upliftLocal)} on the rent share` : ', with no rent uplift on a double or ensuite room'}, so exactly ${money(S, totalShareLocal)} a month moves instead of ${money(S, t.totalShareLocal)}. If they refuse, nothing changes and nothing is charged.` };
}
export function askPartnerMoveIn(S) {
  ensureExtendedState(S);
  const q = partnerMoveInQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const t = ensureFlatshare(S).tenancy;
  if (t.lastPartnerAskAbs === absIdx(S))
    return { ok: false, msg: `You already asked about ${q.partner.fullName} moving in this month (modelled). Nothing was charged.` };
  t.lastPartnerAskAbs = absIdx(S);
  const consent = (hashSeed(`${t.id}:partner-consent:${absIdx(S)}`) % 100) < 65;
  if (!consent) {
    const msg = `The housemates would not agree to ${q.partner.fullName} moving into ${t.homeName} (modelled consent refused): the house stays as it is at exactly ${money(S, t.totalShareLocal)} a month, and you can ask again next month. Nothing was charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, refused: true, msg };
  }
  const oldTotalLocal = t.totalShareLocal;
  t.partnerIn = true;
  t.splitCount += 1;
  t.partnerRentUpliftLocal = q.upliftLocal;
  t.utilShareLocal = q.utilShareLocal;
  t.taxShareLocal = q.taxShareLocal;
  t.netShareLocal = q.netShareLocal;
  t.billsShareLocal = q.billsShareLocal;
  t.totalShareLocal = q.totalShareLocal;
  if (S.housing.mode === 'rent' && S.housing.currentHomeId === t.homeId)
    S.housing.monthlyRent = q.totalShareLocal;
  vitalsMove(S, 'happiness', 3);
  const msg = `${q.partner.fullName} moved into your ${TIER_WORDS[t.tier]} in ${t.homeName} with the housemates' and landlord's consent (modelled). The bills now split ${t.splitCount} ways and exactly ${money(S, q.totalShareLocal)} a month moves in the settlement instead of ${money(S, oldTotalLocal)} before the re-split.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}

/* Sublet: consent where allowed, refused where banned. The
   subtenant returns your exact share; you stay liable. */
export function subletQuote(S) {
  const t = ensureFlatshare(S).tenancy;
  if (!t) return { ok: false, lock: 'You do not live in a shared house (modelled). Nothing is charged.' };
  if (t.sublet) return { ok: false, lock: `Your room in ${t.homeName} is already sublet for ${monthsWord(t.sublet.monthsLeft)} more (modelled). Nothing is charged.` };
  const p = flatshareProfile(t.country);
  if (t.kind !== 'flatshare' || p.sublet === 'ban')
    return { ok: false, lock: `Subletting is not allowed in ${t.homeName} (modelled: ${t.kind === 'halls' ? 'halls rooms cannot be sublet' : t.kind === 'bedspace' ? 'a bedspace cannot be sublet' : `the modelled form in ${countryNameInSentence(t.country)} bans it without the owner's written consent, which is not given here`}). Nothing is charged.` };
  return { ok: true, months: 3, monthlyLocal: t.totalShareLocal,
    line: `Ask to sublet your ${TIER_WORDS[t.tier]} in ${t.homeName} for 3 months while you are away (modelled consent, asked once a month). If agreed, the subtenant returns exactly ${money(S, t.totalShareLocal)} a month to you, your whole share, while the settlement still charges it and you stay liable for it if the subtenant does not pay. If refused, nothing changes and nothing is charged.` };
}
export function askSublet(S) {
  ensureExtendedState(S);
  const q = subletQuote(S);
  if (!q.ok) return { ok: false, msg: q.lock };
  const t = ensureFlatshare(S).tenancy;
  if (t.lastSubletAskAbs === absIdx(S))
    return { ok: false, msg: `You already asked to sublet this month (modelled). Nothing was charged.` };
  t.lastSubletAskAbs = absIdx(S);
  const consent = (hashSeed(`${t.id}:sublet-consent:${absIdx(S)}`) % 100) < 60;
  if (!consent) {
    const msg = `Consent to sublet your room in ${t.homeName} was refused (modelled): you keep paying exactly ${money(S, t.totalShareLocal)} a month and can ask again next month. Nothing was charged.`;
    recordJournal(S, msg, 'housing');
    return { ok: true, refused: true, msg };
  }
  t.sublet = { monthsLeft: q.months, monthlyLocal: q.monthlyLocal, startedAbs: absIdx(S) };
  const msg = `Your room in ${t.homeName} is sublet for 3 months with consent (modelled): exactly ${money(S, q.monthlyLocal)} a month comes back from the subtenant while the settlement charges your share, and you stay liable if they do not pay.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, quote: q };
}

/* Light-touch house life: a chores rota you can agree. */
export function agreeChores(S) {
  ensureExtendedState(S);
  const t = ensureFlatshare(S).tenancy;
  if (!t) return { ok: false, msg: 'You do not live in a shared house (modelled). Nothing was charged.' };
  if (t.lastChoresAbs === absIdx(S))
    return { ok: false, msg: `The chores rota in ${t.homeName} is already agreed this month (modelled). Nothing was charged.` };
  t.lastChoresAbs = absIdx(S);
  for (const h of t.housemates) {
    const person = S.people?.[h.personId];
    if (person?.rel) person.rel.affection = clamp(person.rel.affection + 2);
  }
  vitalsMove(S, 'stress', -1);
  const msg = `You agreed a chores rota in ${t.homeName} (modelled): kitchen, bathroom and bins take turns, the friction eases, and nobody's share changes by a unit.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}

/* ================= Monthly tick =================
   After the settlement's wallet moves, beside the nomad tick.
   The share itself was charged by the settlement as
   housing.monthlyRent; this tick runs the house: arrears,
   joint cover bounded, leavers and replacements, friction
   and friendship, sublet returns, notice running out, and
   move-out truth if the player left by another road. */
export function tickFlatshareAfterSettlement(S) {
  if (!S || !adult(S)) return;
  const f = ensureFlatshare(S);
  const idx = absIdx(S);
  if (f.lastTickAbs === idx) return;
  f.lastTickAbs = idx;
  const t = f.tenancy;
  if (!t) return;
  /* Move-out truth: another road took the player out of this
     house (bought, rented elsewhere, evicted, left the
     country). The deposit was that road's to settle; this
     record just ends, honestly. */
  if (S.housing?.mode !== 'rent' || S.housing?.currentHomeId !== t.homeId
      || S.country !== t.country) {
    for (const h of t.housemates) {
      const person = S.people?.[h.personId];
      if (person && person.relationLabel === 'Housemate')
        person.relationLabel = 'Former housemate';
    }
    f.past.push({ homeName: t.homeName, kind: t.kind, startedAbs: t.startedAbs,
      endedAbs: idx, depositLocal: t.depositLocal });
    f.tenancy = null;
    recordJournal(S, `You no longer live in ${t.homeName}, so the shared-house record ends (modelled): your housemates stay on your record as former housemates and no share is charged here again.`, 'housing');
    return;
  }
  /* Rent review sync: the settlement indexes monthlyRent
     yearly; the parts follow so the total stays exact. */
  if (round(S.housing.monthlyRent) !== t.totalShareLocal) {
    const delta = round(S.housing.monthlyRent) - t.totalShareLocal;
    t.rentShareLocal = Math.max(1, t.rentShareLocal + delta);
    t.totalShareLocal = round(S.housing.monthlyRent);
  }
  /* Notice ran out: leave with no fee, deposit itemised. */
  if (t.noticeEndsAbs != null && idx >= t.noticeEndsAbs) {
    settleLeave(S, `Your notice on ${t.homeName} ran out and you moved out (modelled).`, 0);
    return;
  }
  /* Sublet return: your exact share back, or not. */
  if (t.sublet) {
    const paid = (hashSeed(`${t.id}:sublet-pay:${idx}`) % 100) >= 15;
    if (paid) {
      walletMove(S, t.sublet.monthlyLocal, `Subtenant share returned, ${t.homeName} (modelled)`, 'housing');
      recordJournal(S, `The subtenant in ${t.homeName} returned exactly ${money(S, t.sublet.monthlyLocal)}, your whole share, this month (modelled).`, 'housing');
    }
    else
      recordJournal(S, `The subtenant in ${t.homeName} did not pay this month (modelled): the ${money(S, t.sublet.monthlyLocal)} share stayed yours to carry, as joint liability promised.`, 'housing');
    t.sublet.monthsLeft -= 1;
    if (t.sublet.monthsLeft <= 0) {
      t.sublet = null;
      recordJournal(S, `The sublet of your room in ${t.homeName} ended and the room is yours again (modelled).`, 'housing');
    }
  }
  /* Replacements for rooms left empty last month. */
  for (const v of [...t.vacancies]) {
    if (idx - v.sinceAbs < 1) continue;
    const billsShare = round(t.bills.total / t.splitCount);
    const h = makeHousemate(S, v.tier, v.rentShareLocal, billsShare);
    t.housemates.push(h);
    t.vacancies = t.vacancies.filter(x => x !== v);
    recordJournal(S, `${h.name} moved into the empty ${TIER_WORDS[v.tier]} in ${t.homeName} (modelled): the household is whole again at ${peopleWord(t.size)} and your share stays exactly ${money(S, t.totalShareLocal)} a month.`, 'housing');
  }
  /* Housemate arrears, joint cover bounded, repayment. */
  let coverBudget = t.totalShareLocal;
  for (const h of [...t.housemates]) {
    const roll = hashSeed(`${t.id}:arrears:${h.personId}:${idx}`) % 100;
    const arrearsChance = Math.max(2, round((100 - (h.reliability || 60)) / 4));
    if (roll < arrearsChance && h.arrearsLocal < h.totalShareLocal * 2) {
      h.arrearsLocal += h.totalShareLocal;
      if (t.liability === 'joint') {
        const cover = Math.min(h.totalShareLocal, coverBudget);
        coverBudget -= cover;
        h.owedToPlayerLocal += cover;
        if (cover > 0 && num(S.money.cash) >= cover) {
          walletMove(S, -cover, `Joint cover for ${h.name}'s unpaid rent, ${t.homeName} (modelled)`, 'housing');
          recordJournal(S, `${h.name} did not pay their ${money(S, h.totalShareLocal)} share in ${t.homeName} (modelled). Joint liability landed exactly ${money(S, cover)} of it on you, bounded at one month of your own share, and ${h.name} owes you ${money(S, h.owedToPlayerLocal)} in all.`, 'housing');
        } else if (cover > 0) {
          t.coverArrearsLocal += cover;
          recordJournal(S, `${h.name} did not pay their ${money(S, h.totalShareLocal)} share in ${t.homeName} (modelled). Joint liability put exactly ${money(S, cover)} on you that you could not pay, so joint-cover unpaid rent of ${money(S, t.coverArrearsLocal)} stand, and ${h.name} owes you ${money(S, h.owedToPlayerLocal)} in all.`, 'housing');
        } else {
          recordJournal(S, `${h.name} did not pay their ${money(S, h.totalShareLocal)} share in ${t.homeName} (modelled). Your joint cover this month is already at its bound of one month of your share, so no more lands on you; the rest is the landlord's claim on ${h.name}.`, 'housing');
        }
      } else {
        recordJournal(S, `${h.name} did not pay their ${money(S, h.totalShareLocal)} share in ${t.homeName} (modelled). Liability is several, so nothing lands on you: the landlord chases ${h.name}, whose arrears stand at ${money(S, h.arrearsLocal)}.`, 'housing');
      }
    } else if (h.owedToPlayerLocal > 0
        && (hashSeed(`${t.id}:repay:${h.personId}:${idx}`) % 100) < 40) {
      const repay = Math.min(h.owedToPlayerLocal,
        Math.max(1, round(h.owedToPlayerLocal / 2)));
      h.owedToPlayerLocal -= repay;
      h.arrearsLocal = Math.max(0, h.arrearsLocal - repay);
      walletMove(S, repay, `${h.name} repaid joint cover, ${t.homeName} (modelled)`, 'housing');
      recordJournal(S, `${h.name} repaid exactly ${money(S, repay)} of the joint cover you carried in ${t.homeName} (modelled)${h.owedToPlayerLocal > 0 ? `; ${money(S, h.owedToPlayerLocal)} is still owed to you` : '; nothing is owed to you now'}.`, 'housing');
    }
  }
  /* Leavers: arrears eviction or an ordinary move. */
  for (const h of [...t.housemates]) {
    const evicted = h.arrearsLocal >= h.totalShareLocal * 2;
    const leaves = evicted
      || (idx - h.sinceAbs >= 3
        && (hashSeed(`${t.id}:leaves:${h.personId}:${idx}`) % 100) < 3);
    if (!leaves) continue;
    t.housemates = t.housemates.filter(x => x !== h);
    const person = S.people?.[h.personId];
    if (person && person.relationLabel === 'Housemate')
      person.relationLabel = 'Former housemate';
    t.vacancies.push({ tier: h.tier, rentShareLocal: h.rentShareLocal, sinceAbs: idx });
    if (t.liability === 'joint') {
      const remaining = t.size - t.vacancies.length;
      const cover = Math.min(coverBudget,
        splitExact(h.totalShareLocal, Array(Math.max(1, remaining)).fill(1))[0]);
      coverBudget -= cover;
      if (cover > 0 && num(S.money.cash) >= cover) {
        walletMove(S, -cover, `Joint cover for the empty room, ${t.homeName} (modelled)`, 'housing');
        recordJournal(S, `${h.name} ${evicted ? 'was made to leave' : 'moved out of'} ${t.homeName}${evicted ? ` with ${money(S, h.arrearsLocal)} of arrears` : ''} (modelled). Under joint liability the empty room's share splits over the ${peopleWord(remaining)} who remain for one month: exactly ${money(S, cover)} lands on you, bounded as promised, and a replacement is sought.`, 'housing');
      } else if (cover > 0) {
        t.coverArrearsLocal += cover;
        recordJournal(S, `${h.name} ${evicted ? 'was made to leave' : 'moved out of'} ${t.homeName} (modelled). Your bounded share of the empty room, exactly ${money(S, cover)}, could not be paid, so joint-cover unpaid rent of ${money(S, t.coverArrearsLocal)} stand while a replacement is sought.`, 'housing');
      } else {
        recordJournal(S, `${h.name} ${evicted ? 'was made to leave' : 'moved out of'} ${t.homeName} (modelled). Your joint cover is already at its bound this month, so the empty room costs you nothing more while a replacement is sought.`, 'housing');
      }
    } else {
      recordJournal(S, `${h.name} ${evicted ? 'was made to leave' : 'moved out of'} ${t.homeName}${evicted ? ` with ${money(S, h.arrearsLocal)} of arrears` : ''} (modelled). Liability is several, so the empty room is the landlord's loss, not yours, and your share stays exactly ${money(S, t.totalShareLocal)} a month while a replacement is sought.`, 'housing');
    }
  }
  /* Friction and friendship, light-touch and both ways. */
  if (t.housemates.length) {
    const pick = t.housemates[hashSeed(`${t.id}:friction:${idx}`) % t.housemates.length];
    const person = S.people?.[pick.personId];
    const roll = hashSeed(`${t.id}:friction-roll:${idx}`) % 100;
    if (roll < 12) {
      const kinds = ['played music late into the night', 'left the kitchen sink full of dishes',
        'took the bathroom for an hour before work', 'left shared food to spoil in the fridge'];
      const what = kinds[hashSeed(`${t.id}:friction-kind:${idx}`) % kinds.length];
      vitalsMove(S, 'stress', 2);
      if (person?.rel) person.rel.affection = clamp(person.rel.affection - 3);
      recordJournal(S, `${pick.name} ${what} in ${t.homeName} (modelled shared-house friction). It costs sleep and goodwill, not money; a chores rota eases it.`, 'housing');
    } else if (roll < 18) {
      vitalsMove(S, 'stress', 1);
      recordJournal(S, `A housemate knocked about your noise in ${t.homeName} (modelled): shared walls cut both ways, and the house asked for quiet after eleven.`, 'housing');
    } else if (person?.rel) {
      person.rel.affection = clamp(person.rel.affection + 1);
      if (!pick.befriended && person.rel.affection >= 75) {
        pick.befriended = true;
        vitalsMove(S, 'happiness', 3);
        recordJournal(S, `${pick.name} has become a real friend, not just a housemate in ${t.homeName} (modelled): shared cooking, borrowed chargers returned, the house feeling like a home.`, 'housing');
      }
    }
  }
}

/* ================= Actions and panel ================= */
export function flatshareAction(S, kind, id, arg) {
  switch (kind) {
    case 'join': { const [k, tier] = String(arg || '').split(':'); return joinFlatshare(S, k, tier); }
    case 'notice': return giveNotice(S);
    case 'leave-now': return leaveFlatshareNow(S);
    case 'cover-arrears': return payCoverArrears(S);
    case 'partner-in': return askPartnerMoveIn(S);
    case 'sublet': return askSublet(S);
    case 'chores': return agreeChores(S);
    default: return { ok: false, msg: 'Nothing to do there.' };
  }
}
export function renderFlatshareHtml(S, esc) {
  if (!S || !adult(S)) return '';
  const f = ensureFlatshare(S);
  const btn = (kind, label, arg = '') =>
    `<button class="btn btn-sm" data-action="flatshare" data-kind="${kind}"${arg ? ` data-arg="${arg}"` : ''}>${esc(label)}</button>`;
  const lines = []; const buttons = [];
  if (f.tenancy) {
    const t = f.tenancy;
    lines.push(tenancyWords(S));
    const eq = earlyExitQuote(S);
    if (eq.ok) lines.push(eq.line);
    const pq = partnerMoveInQuote(S);
    lines.push(pq.ok ? pq.line : pq.lock);
    const sq = subletQuote(S);
    lines.push(sq.ok ? sq.line : sq.lock);
    if (t.noticeEndsAbs == null)
      buttons.push(btn('notice', `Give ${weeksWord(t.noticeWeeks)} notice (modelled)`));
    buttons.push(btn('leave-now', `Leave now · ${money(S, eq.feeLocal || 0)} early-exit fee (modelled)`));
    if (pq.ok) buttons.push(btn('partner-in', `Ask for ${pq.partner.fullName} to move in (modelled)`));
    if (sq.ok) buttons.push(btn('sublet', `Ask to sublet for 3 months · ${money(S, sq.monthlyLocal)} a month back (modelled)`));
    buttons.push(btn('chores', 'Agree a chores rota (modelled)'));
    if (t.coverArrearsLocal > 0)
      buttons.push(btn('cover-arrears', `Clear joint-cover unpaid rent · ${money(S, t.coverArrearsLocal)} (modelled)`));
  } else {
    const p = flatshareProfile(S.country);
    lines.push(`Shared living here is ${p.name} (modelled; ${p.note}). A room costs its share every month, bills split exactly, and liability is ${p.liability} in the private form: ${p.liability === 'joint' ? 'a housemate\'s unpaid rent can land on you, bounded at one month of your share' : 'only your own share is ever yours'}.`);
    for (const kind of Object.keys(FLATSHARE_KINDS)) {
      for (const tier of FLATSHARE_KINDS[kind].tiers) {
        const q = flatshareQuote(S, kind, tier);
        lines.push(q.ok ? q.line : q.lock);
        if (q.ok) buttons.push(btn('join',
          `Join ${FLATSHARE_KINDS[kind].label}, ${TIER_WORDS[tier]} · ${money(S, q.totalShareLocal)} a month, ${money(S, q.dueNowLocal)} now (modelled)`,
          `${kind}:${tier}`));
      }
    }
  }
  const body = `<div class="ui-mb-2">${lines.map(l => `<p>${esc(l)}</p>`).join('')}${buttons.length ? `<div class="ui-cluster">${buttons.join('')}</div>` : ''}</div>`;
  /* No tenancy yet: the quote lines fold under the head, so My
     Home opens short; a live tenancy stays open, it is your home. */
  if (!f.tenancy)
    return `<details class="card"><summary><strong>Shared house and housemates</strong> (${buttons.length} choice${buttons.length === 1 ? '' : 's'}, modelled figures) · tap to open</summary>${body}</details>`;
  return `<div class="card"><div class="section-head"><h3>Shared house and housemates</h3><span class="muted">Modelled figures</span></div>${body}</div>`;
}
