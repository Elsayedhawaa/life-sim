/* Weak26-D: funeral and advance wishes.
   Before (measured on weak25 5f8466b4): cremation, organ donor,
   advance directive, living will and prepaid funeral matched zero
   files in src and tests. The player could record no wishes, prepay
   nothing, buy no grave plot, register as no donor, name nobody for
   care decisions, and no funeral cost reached their own estate.
   All figures added here are modelled and labelled so on screen. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const fw = await import('../src/systems/funeralWishes.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1980, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 45; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000;
  if (opts.religion) S.player.religion = opts.religion;
  return S;
};

/* 1. Availability by country, religion and era, modelled and said. */
{
  const egy = mk('egy');
  assert.equal(fw.funeralQuote(egy, 'burial').total, 23145, 'a standard burial in Egypt is 23,145 EGP at 2025 modelled prices');
  assert.equal(fw.recordFuneralWish(egy, 'cremation').msg,
    'Cremation is not offered in Egypt (modelled): there is no crematorium service here for residents to buy, so burial is the choice recorded.',
    'the Egypt cremation refusal names the modelled availability whole');
  assert.equal(egy.funeralWishes?.wish ?? null, null, 'the refused cremation recorded no wish');
  for (const c of ['sau', 'uae', 'tur'])
    assert.equal(fw.cremationAvailability(mk(c)).ok, false, `cremation is not offered in ${c} (modelled)`);
  const gbr = mk('gbr');
  assert.equal(fw.funeralQuote(gbr, 'burial').total, 3580, 'a standard burial in the UK is 3,580 GBP modelled');
  assert.equal(fw.funeralQuote(gbr, 'cremation').total, 2327, 'a standard cremation in the UK is 2,327 GBP modelled, 65% of burial');
  assert.equal(fw.funeralQuote(mk('gbr', { year: 1900 }), 'cremation').ok, false, 'no UK cremation service in 1900 (modelled era gate)');
  assert.equal(fw.funeralQuote(mk('bra', { year: 1970 }), 'cremation').ok, false, 'no Brazil cremation service in 1970 (modelled era gate)');
  assert.equal(fw.funeralQuote(mk('bra', { year: 2025 }), 'cremation').ok, true, 'Brazil offers cremation in 2025 (modelled)');
  const muslimInUk = mk('gbr', { religion: 'muslim' });
  assert.equal(fw.recordFuneralWish(muslimInUk, 'cremation').msg,
    'Cremation is not recorded for a muslim funeral (modelled): burial is the custom of your faith, and the record keeps to it.',
    'the faith refusal is plain and respectful, whole');
  assert.equal(fw.recordFuneralWish(mk('ind'), 'cremation', 'simple').ok, true, 'cremation records in India, where it is the usual custom');
  assert.equal(fw.recordFuneralWish(mk('gbr', { age: 17 }), 'burial').msg,
    'Recording funeral wishes opens at 18.', 'a minor records no funeral wishes');
}

/* 2. Recording wishes is free; tiers price from the one quote. */
{
  const S = mk('gbr');
  const cash = S.money.cash;
  assert.equal(fw.recordFuneralWish(S, 'cremation', 'standard').msg,
    "Your wishes are recorded: a standard cremation in the United Kingdom, about 2,327 GBP at today's modelled prices. Recording wishes is free, and you can change them any time.",
    'the recorded-wish sentence is whole');
  assert.equal(S.money.cash, cash, 'recording wishes charged nothing');
  assert.equal(fw.funeralQuote(S, 'burial', 'simple').total, 2148, 'a simple UK burial is 60% of standard, modelled');
  assert.equal(fw.funeralQuote(S, 'burial', 'grand').total, 6444, 'a grand UK burial is 180% of standard, modelled');
}

/* 3. Prepaid plan: instalments, locked share, cancellation, misses. */
{
  const S = mk('gbr');
  const q = fw.prepaidPlanQuote(S, 'cremation', 'standard', 36);
  assert.deepEqual([q.planPrice, q.instalment, q.lockedAmount], [2327, 65, 1862],
    'the plan quote is 2,327 GBP over 36 months at 65 GBP, 1,862 GBP locked (modelled)');
  const cash = S.money.cash;
  const r = fw.buyPrepaidFuneralPlan(S, 'cremation', 'standard', 36);
  assert.equal(r.msg,
    "Prepaid funeral plan started: a standard cremation at today's modelled price of 2,327 GBP, paid over 36 months at 65 GBP a month. 1,862 GBP of it (80%, modelled) is price-locked and will never rise; the rest is settled at the price of the day. Cancelling returns 90% of what you paid (modelled).",
    'the plan sentence states price, instalment, locked share and cancellation whole');
  assert.equal(cash - S.money.cash, q.firstCharge, 'the first charge equals the quote exactly');
  assert.equal(S.funeralWishes.wish.kind, 'cremation', 'buying a plan also records the wish it pays for');
  assert.equal(fw.buyPrepaidFuneralPlan(S, 'burial').ok, false, 'a second plan is refused while one is active');
  /* Monthly instalment through the tick, once per month. */
  S.month = 7; const before = S.money.cash;
  fw.tickFuneralWishesMonthly(S); fw.tickFuneralWishesMonthly(S);
  assert.equal(before - S.money.cash, 65, 'one instalment is charged in a month, never two');
  assert.equal(S.funeralWishes.plan.paidLocal, 130, 'two instalments are recorded as paid');
  /* Cancellation refunds 90% of paid, quote = credit. */
  const cq = fw.cancelPrepaidPlanQuote(S);
  assert.deepEqual([cq.paid, cq.refund, cq.kept], [130, 117, 13], 'cancellation returns 117 of 130 paid, modelled');
  const cash2 = S.money.cash;
  assert.equal(fw.cancelPrepaidFuneralPlan(S).msg,
    'Prepaid funeral plan cancelled. 117 GBP of the 130 GBP paid came back; 13 GBP was kept as the modelled cancellation charge. Your recorded wishes stay as they are.',
    'the cancellation sentence is whole');
  assert.equal(S.money.cash - cash2, cq.refund, 'the refund credited equals the quote exactly');
  assert.equal(S.funeralWishes.plan, null, 'the cancelled plan is gone');
  assert.equal(S.funeralWishes.wish.kind, 'cremation', 'the wish survives cancelling the plan');
  /* Three missed payments cancel with the same refund. */
  const S2 = mk('gbr');
  fw.buyPrepaidFuneralPlan(S2, 'burial', 'standard', 12);
  S2.money.cash = 0;
  for (const m of [7, 8, 9]) { S2.month = m; fw.tickFuneralWishesMonthly(S2); }
  assert.equal(S2.funeralWishes.plan, null, 'three missed instalments cancel the plan (modelled)');
  assert.equal(S2.money.cash, Math.round(Math.ceil(3580 / 12) * 0.9), 'the missed-payment cancellation refunds 90% of what was paid');
}

/* 4. Grave plot: price, upkeep once a December, burial saving. */
{
  const S = mk('egy');
  const q = fw.gravePlotQuote(S);
  assert.deepEqual([q.price, q.upkeepYearly], [14465, 289], 'an Egypt grave plot is 14,465 EGP with 289 EGP yearly upkeep, modelled');
  const cash = S.money.cash;
  assert.equal(fw.buyGravePlot(S).ok, true, 'the plot buys');
  assert.equal(cash - S.money.cash, q.price, 'the plot charge equals the quote exactly');
  assert.equal(fw.buyGravePlot(S).ok, false, 'a second plot is refused');
  assert.equal(fw.funeralQuote(S, 'burial').total, 15044, 'owning the plot takes its modelled share off a burial');
  assert.equal(fw.funeralQuote(S, 'burial').plotSaving, 8101, 'the plot saving is printed on the quote');
  S.month = 12; S.year = 2026; const before = S.money.cash;
  fw.tickFuneralWishesMonthly(S); fw.tickFuneralWishesMonthly(S);
  assert.equal(before - S.money.cash, 289, 'December upkeep is charged once, never twice');
}

/* 5. Organ donor: free, recorded, family told, withdrawable. */
{
  const S = mk('egy');
  const cash = S.money.cash;
  assert.equal(fw.registerOrganDonor(S).msg,
    'Registered as an organ donor. It is free, it is recorded, and you can withdraw any time. Tell your family: in practice they are asked, and knowing your wish makes a hard day easier for them.',
    'the donor sentence is whole');
  assert.equal(S.money.cash, cash, 'donor registration charged nothing');
  assert.equal(S.funeralWishes.organDonor.familyTold, false, 'the family is not told until the player tells them');
  assert.equal(fw.tellFamilyOrganDonor(S).ok, true, 'telling the family records');
  assert.equal(S.funeralWishes.organDonor.familyTold, true, 'family-told is on the record');
  assert.equal(fw.registerOrganDonor(S).ok, false, 'registering twice is refused');
  assert.equal(fw.withdrawOrganDonor(S).ok, true, 'withdrawal records');
  assert.equal(S.funeralWishes.organDonor, null, 'the withdrawn registration is gone');
  assert.equal(S.money.cash, cash, 'the whole donor path stayed free');
}

/* 6. Advance directive: care wish, named person, fee quote = charge. */
{
  const S = mk('egy');
  const q = fw.advanceDirectiveQuote(S, 'comfort');
  assert.equal(q.fee, 1535, 'recording a directive in Egypt is 1,535 EGP modelled paperwork');
  assert.ok(q.named && q.named.alive, 'a living adult is named to speak for the player');
  const cash = S.money.cash;
  const r = fw.recordAdvanceDirective(S, 'comfort');
  assert.equal(r.msg,
    `Advance directive recorded for 1,535 EGP (modelled paperwork): if you cannot speak for yourself, keep me comfortable and free of pain above all. ${q.named.fullName} is named to speak for you, and the record holds it where your family can find it.`,
    'the directive sentence names the care wish and the person, whole');
  assert.equal(cash - S.money.cash, q.fee, 'the directive charge equals the quote exactly');
  assert.equal(S.funeralWishes.directive.namedPersonId, q.named.id, 'the named person is on the record');
  const alone = mk('egy');
  for (const p of Object.values(alone.people)) if (p.id !== 'player') p.alive = false;
  assert.equal(fw.recordAdvanceDirective(alone, 'full').msg,
    'An advance directive names a person to speak for you. No living adult spouse, parent or child is on your record to name.',
    'with nobody to name, the refusal says why whole');
}

/* 7. Spouse/parent funeral choice and bereavement leave, once each. */
{
  const S = mk('egy');
  const father = S.people[S.relations.fatherId];
  assert.equal(fw.arrangeFuneralFor(S, father.id, 'burial').msg,
    `${father.firstName} is still living. There is no funeral to arrange.`,
    'arranging a living parent\'s funeral is refused whole');
  father.alive = false;
  const q = fw.arrangeFuneralQuote(S, father.id, 'burial', 'standard');
  assert.equal(q.total, 23145, 'the father\'s standard burial quotes the one funeral price');
  const cash = S.money.cash;
  assert.equal(fw.arrangeFuneralFor(S, father.id, 'burial', 'standard').msg,
    `You arranged a standard burial for ${father.fullName}, 23,145 EGP at modelled prices, paid in full. It is recorded, and it will not be charged again.`,
    'the arrangement sentence is whole and respectful');
  assert.equal(cash - S.money.cash, q.total, 'the arrangement charge equals the quote exactly');
  assert.equal(fw.arrangeFuneralFor(S, father.id, 'burial').ok, false, 'the same funeral is never charged twice');
  assert.equal(S.money.cash, cash - q.total, 'the refused second arrangement charged nothing');
  const lq = fw.bereavementLeaveQuote(S, father.id);
  assert.equal(lq.days, 3, 'bereavement leave in Egypt is 3 days modelled');
  assert.equal(fw.claimBereavementLeave(S, father.id).msg,
    `You took 3 days away after ${father.fullName} died (modelled for Egypt). With no employer, the days were unpaid, but the time was yours to grieve and to be with family.`,
    'the unpaid leave sentence is whole');
  assert.equal(fw.claimBereavementLeave(S, father.id).ok, false, 'leave for one death is granted once');
  const sau = mk('sau');
  const sauFather = sau.people[sau.relations.fatherId]; sauFather.alive = false;
  sau.career.employed = true; sau.career.job = { title: 'Clerk' };
  assert.equal(fw.bereavementLeaveQuote(sau, sauFather.id).days, 5, 'bereavement leave in Saudi Arabia is 5 days modelled');
  assert.ok(fw.claimBereavementLeave(sau, sauFather.id).msg.includes('5 days of paid bereavement leave'),
    'an employed player\'s leave is paid');
}

/* 8. Old-save safety: absent and malformed records repair, invent nothing. */
{
  const S = mk('gbr');
  delete S.funeralWishes;
  const w = fw.ensureFuneralWishes(S);
  assert.deepEqual([w.wish, w.plan, w.gravePlot, w.organDonor, w.directive, w.settled],
    [null, null, null, null, null, null], 'an old save gains an empty record, nothing invented');
  S.funeralWishes = 'junk';
  assert.equal(fw.ensureFuneralWishes(S).wish, null, 'a malformed record is restored to the shell');
  S.funeralWishes = { wish: { kind: 'rocket' }, plan: { kind: 'burial' }, arrangements: [], leaveClaims: null, settled: { due: 100 } };
  const w2 = fw.ensureFuneralWishes(S);
  assert.equal(w2.wish, null, 'an unknown wish kind is dropped');
  assert.equal(w2.plan, null, 'a plan with no locked price is dropped');
  assert.deepEqual(w2.arrangements, {}, 'malformed arrangements repair to empty');
  assert.equal(w2.settled.due, 100, 'a settled stamp is kept, so nothing charges twice after reload');
}

/* 9. Rendered card: buttons priced by the quotes, modelled said. */
{
  const S = mk('egy');
  fw.recordFuneralWish(S, 'burial', 'standard');
  const html = views.renderFinanceTabHtml(S, { finSub: 'cashflow' });
  const t = strip(html);
  assert.ok(t.includes('Funeral & Advance Wishes'), 'the card renders on the finance cashflow screen');
  assert.ok(t.includes("Your wishes are recorded: a standard burial in Egypt. At today's modelled prices that is about 23,145 EGP, charged to your estate when the time comes."),
    'the card reads the recorded wish back whole');
  assert.ok(t.includes('Cremation is not offered in Egypt (modelled)'), 'the card says why cremation is absent in Egypt');
  for (const action of ['funeral-wish', 'funeral-plan-buy', 'funeral-plot-buy', 'organ-donor-register', 'advance-directive'])
    assert.ok(html.includes(`data-action="${action}"`), `the ${action} button is rendered`);
  assert.ok(t.includes('Start a prepaid plan · 643 EGP a month for 36 months'), 'the plan button carries the quote instalment');
  const gbrHtml = views.renderFinanceTabHtml(mk('gbr'), { finSub: 'cashflow' });
  assert.ok(strip(gbrHtml).includes('Record standard cremation · about 2,327 GBP'), 'the UK card offers cremation at the quote price');
}
console.log('weak26-d funeral wishes: all assertions passed');
