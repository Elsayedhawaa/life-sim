/* Batch 12 wealth playtest: ultra-rich / rich / middle / poor lives.
   Parents are one household with one answer. Trust funds scale by class
   and pay out in full. Ultra-rich money is never the refusal, even in a
   tight year or with an empty cash fund. Middle help is limited, poor
   help is small and runs out. The preview never promises what the ask
   refuses, and a refusal reason carries true figures. The trust fund
   card lives in the Finance (Bank/Money) tab, not in People. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { askParentsHousehold, askPreview, familyTrustRecord, familyAllowanceMonthly,
  ensureFamilyFortune, tickFamilyFortuneMonthly, tickFamilyFortuneYearly } from '../src/systems/familyFortune.js';
import { childPocketMoneyMonthly, settleHouseholdMonth, HARDSHIP_HAPPINESS_FLOOR,
  HARDSHIP_STRESS_CEILING } from '../src/systems/economyEngine.js';
import { renderPeopleTabHtml, renderFinanceTabHtml } from '../src/ui/views.js';
import { formatMoney } from '../src/data/countries.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(country, birthYear, year, cls = 'rich', seed = 9) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: cls });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly';
  S.player.age = year - birthYear; S.age = S.player.age;
  S.activeScene = null; S.sceneQueue = [];
  const f = S.people[S.relations.fatherId], m = S.people[S.relations.motherId];
  if (f) f.alive = true;
  if (m) m.alive = true;
  return S;
}
const parents = (S) => [S.people[S.relations.fatherId], S.people[S.relations.motherId]];

/* One answer, honest preview, in every class, country and era played. */
for (const country of ['egy', 'usa', 'gbr', 'sau', 'deu']) {
  for (const [birth, year] of [[1944, 1970], [1970, 1996], [1998, 2024]]) {
    for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
      const S = life(country, birth, year, cls);
      S.money.cash = 500; S.money.savings = 0;
      const [father, mother] = parents(S);
      const preview = askPreview(S, mother);
      const a = askParentsHousehold(S, mother);
      const b = askParentsHousehold(S, father);
      ok(a.ok === b.ok && b.alreadyDecided, `${country} ${year} ${cls}: mother then father, one answer`);
      if (a.ok) ok(a.amount >= preview.low && a.amount <= preview.high,
        `${country} ${year} ${cls}: amount ${a.amount} inside preview ${preview.low}-${preview.high}`);
      else ok(preview.high === 0 && /\d/.test(a.msg),
        `${country} ${year} ${cls}: preview promised nothing, refusal carries figures: ${a.msg}`);
      if (cls === 'ultra_rich') ok(a.ok && a.amount === preview.high,
        `${country} ${year} ultra-rich: full fair ask, no money refusal`);
    }
  }
}

/* Poor help is small, middle help is real but limited, ultra is another scale. */
{
  const amounts = {};
  for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life('egy', 1970, 1996, cls);
    S.money.cash = 500;
    amounts[cls] = askParentsHousehold(S, parents(S)[1]).amount || 0;
  }
  ok(amounts.poor > 0 && amounts.poor < amounts.middle,
    `egypt 1996: poor parents help a little (${amounts.poor}), middle parents help more (${amounts.middle})`);
  ok(amounts.middle < amounts.rich && amounts.rich * 10 < amounts.ultra_rich,
    `egypt 1996: help scales middle ${amounts.middle} < rich ${amounts.rich} << ultra ${amounts.ultra_rich}`);
}

/* Asking every month: middle and rich stop after six granted asks, with
   true figures, preview at zero, and can ask again next year. Ultra does not stop. */
for (const cls of ['middle', 'rich', 'ultra_rich']) {
  const S = life('usa', 1998, 2024, cls);
  S.money.cash = 500;
  const mother = parents(S)[1];
  let granted = 0, refusedMsg = '';
  for (let month = 1; month <= 12; month++) {
    S.month = month;
    const preview = askPreview(S, mother);
    const a = askParentsHousehold(S, mother);
    if (a.ok) { granted++; ok(a.amount <= preview.high, `${cls} month ${month}: preview covered the ask`); }
    else { refusedMsg = a.msg; ok(preview.high === 0, `${cls} month ${month}: preview promised nothing`); }
  }
  if (cls === 'ultra_rich') ok(granted === 12, 'ultra-rich: twelve monthly asks, twelve times covered');
  else {
    ok(granted === 6, `${cls}: six granted asks in a year, then a limit (got ${granted})`);
    ok(/helped you 6 times this year and given/.test(refusedMsg),
      `${cls}: limit reason carries true figures: ${refusedMsg}`);
    S.year = 2025; S.month = 1; S.player.age = 27;
    ok(askParentsHousehold(S, mother).ok, `${cls}: can ask again next year, no three-month wait`);
  }
}
/* Six refusals are not six helps: they do not block a later ask. */
{
  const S = life('egy', 1970, 1996, 'middle');
  S.money.cash = 500;
  S.parentsHousehold = { lastDecision: null, asksByYear: { 1996: 6 }, grantedByYear: { 1996: 0 }, misuse: false };
  const a = askParentsHousehold(S, parents(S)[1]);
  ok(a.ok && a.amount > 0, 'six past refusals with nothing given do not block help: ' + a.msg);
}

/* Ultra-rich: tight year, empty cash fund and a broken relationship are
   still not a money refusal, and the amount stays a fair ask. */
{
  const S = life('usa', 1970, 1996, 'ultra_rich');
  S.money.cash = 500;
  const f = ensureFamilyFortune(S);
  f.yearState = { year: 1996, kind: 'tight' };
  f.fundLocal = 0;
  for (const p of parents(S)) { p.rel.affection = 5; p.rel.trust = 5; p.rel.resentment = 95; }
  const preview = askPreview(S, parents(S)[1]);
  const a = askParentsHousehold(S, parents(S)[1]);
  ok(a.ok && a.amount === preview.high && a.amount > 0,
    `ultra-rich tight year, empty fund, cut off: still covered, preview exact (${a.amount})`);
  ok(a.amount < f.netWorthLocal * 0.01, 'ultra-rich fair ask is not a slice of the whole estate');
  const child = life('usa', 2010, 2024, 'ultra_rich');
  child.player.age = 14;
  const cf = ensureFamilyFortune(child);
  const calm = familyAllowanceMonthly(child);
  cf.yearState = { year: 2024, kind: 'tight' };
  ok(familyAllowanceMonthly(child) === calm, 'ultra-rich child allowance is not cut in a tight year');
}

/* Cut off and strained refusals are plain English with no broken spacing. */
for (const [label, set] of [
  ['cut off', (p) => { p.rel.affection = 10; p.rel.trust = 10; p.rel.resentment = 90; }],
  ['strained', (p) => { p.rel.affection = 30; p.rel.trust = 30; p.rel.resentment = 40; }]]) {
  const S = life('egy', 1970, 1996, 'middle');
  S.money.cash = 500;
  parents(S).forEach(set);
  const a = askParentsHousehold(S, parents(S)[1]);
  ok(!a.ok && !/ ,| \./.test(a.msg), `${label}: plain refusal, clean spacing: ${a.msg}`);
}

/* Trust funds scale by class and pay out in full by 25, nothing stranded. */
for (const country of ['egy', 'usa']) {
  const totals = {};
  for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life(country, 1990, 1990, cls);
    for (let age = 0; age <= 26; age++) {
      S.year = 1990 + age; S.month = 6; S.player.age = age; S.age = age;
      parents(S).forEach(p => { p.alive = true; });
      S.activeScene = null; S.sceneQueue = [];
      tickFamilyFortuneYearly(S);
      tickFamilyFortuneMonthly(S);
    }
    const tr = familyTrustRecord(S);
    totals[cls] = tr.payouts.reduce((n, x) => n + x.amountLocal, 0);
    ok(tr.fundedLocal === 0, `${country} ${cls}: no trust money stranded after 25`);
    if (cls === 'poor') ok(tr.kind === 'none' && totals.poor === 0 && /No trust fund/.test(tr.conditions),
      `${country} poor: no trust fund, said plainly`);
    else ok(tr.payouts.length === 3, `${country} ${cls}: trust pays at 18, 21 and 25`);
  }
  ok(totals.middle > 0 && totals.middle < totals.rich && totals.rich * 10 < totals.ultra_rich,
    `${country}: trust totals scale middle ${totals.middle} < rich ${totals.rich} << ultra ${totals.ultra_rich}`);
}
/* A fall in the family fund after set-aside does not shrink the trust. */
{
  const S = life('usa', 2000, 2017, 'rich');
  S.player.age = 17;
  const f = ensureFamilyFortune(S);
  f.trust.fundedLocal = 100000; f.trust.totalLocal = 100000;
  f.trust.released = { at18: false, at21: false, at25: false };
  f.trust.payouts = []; f.trust.releasedTotal = 0;
  f.fundLocal = 10000;
  for (const age of [18, 21, 25]) {
    S.player.age = age; S.year = 2000 + age; S.month = 6;
    S.activeScene = null; S.sceneQueue = [];
    tickFamilyFortuneMonthly(S);
  }
  const paid = f.trust.payouts.reduce((n, x) => n + x.amountLocal, 0);
  ok(paid === 100000 && f.trust.fundedLocal === 0,
    `trust set aside pays in full even if the fund falls (${paid} of 100000)`);
}

/* Pocket money shown is pocket money paid, and it scales by class. */
{
  const pocket = {};
  for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life('egy', 2010, 2024, cls);
    S.player.age = 14;
    pocket[cls] = childPocketMoneyMonthly(S);
    if (cls === 'rich' || cls === 'ultra_rich') {
      ok(pocket[cls] === familyAllowanceMonthly(S),
        `${cls} child: pocket money shown equals the family allowance paid (${pocket[cls]})`);
    }
  }
  ok(pocket.poor < pocket.middle && pocket.middle < pocket.rich && pocket.rich < pocket.ultra_rich,
    `pocket money scales poor ${pocket.poor} < middle ${pocket.middle} < rich ${pocket.rich} < ultra ${pocket.ultra_rich}`);
}

/* Happiness and money: hardship bites to a floor, not to nothing; a high
   stretch settles; recovery follows when money is back above zero. */
{
  const poor = life('egy', 1970, 1996, 'poor');
  poor.player.vitals.happiness = 80; poor.player.vitals.stress = 20;
  poor.money.cash = -5000; poor.housing.mode = 'rent'; poor.housing.monthlyRent = 2000;
  for (let i = 0; i < 6; i++) { poor.month = 3 + i; settleHouseholdMonth(poor); }
  ok(poor.player.vitals.happiness < 80 && poor.player.vitals.happiness >= HARDSHIP_HAPPINESS_FLOOR,
    `poor and in the red: happiness falls to ${poor.player.vitals.happiness}, not to nothing`);
  ok(poor.player.vitals.stress <= HARDSHIP_STRESS_CEILING,
    `poor and in the red: stress stops at the ceiling (${poor.player.vitals.stress})`);
  const ultra = life('egy', 1970, 1996, 'ultra_rich');
  ultra.player.vitals.happiness = 100; ultra.money.cash = 1000000; ultra.housing.monthlyRent = 0;
  for (let i = 0; i < 6; i++) { ultra.month = 3 + i; settleHouseholdMonth(ultra); }
  ok(ultra.player.vitals.happiness < 100 && ultra.player.vitals.happiness > 70,
    `ultra-rich cash does not pin happiness at 100, it settles (${ultra.player.vitals.happiness})`);
  const recovering = life('egy', 1970, 1996, 'middle');
  recovering.player.vitals.happiness = 30; recovering.money.cash = 100000; recovering.housing.monthlyRent = 0;
  for (let i = 0; i < 6; i++) { recovering.month = 3 + i; settleHouseholdMonth(recovering); }
  ok(recovering.player.vitals.happiness > 30,
    `money back above zero: happiness recovers (${recovering.player.vitals.happiness})`);
}

/* Exact tab placement (Elsayed ruling): trust fund amount, payouts and
   conditions in Finance (Bank/Money), never in People. People keeps the
   parents themselves and the relationship. */
for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
  const S = life('egy', 1970, 1996, cls);
  S.money.cash = 500;
  tickFamilyFortuneMonthly(S);
  const people = renderPeopleTabHtml(S, {});
  const finance = renderFinanceTabHtml(S, {});
  const banks = renderFinanceTabHtml(S, { finSub: 'banks' });
  const cards = renderFinanceTabHtml(S, { finSub: 'cards' });
  const [father, mother] = parents(S);
  ok(people.includes(father.firstName) && people.includes(mother.firstName),
    `${cls}: People still shows mother and father`);
  ok(!people.includes('family-ledger') && !people.includes("Parents' money") && !people.includes('Your trust fund'),
    `${cls}: People has no trust fund card`);
  ok(finance.includes('family-ledger') && finance.includes("Parents' money"),
    `${cls}: Finance (Money in and out) has the trust fund card`);
  ok(banks.includes('family-ledger'), `${cls}: Finance Banks subtab has the trust fund card`);
  ok(!cards.includes('family-ledger'), `${cls}: Finance Cards subtab does not repeat the trust fund card`);
  const tr = familyTrustRecord(S);
  if (cls === 'poor') {
    ok(finance.includes('No trust fund'), 'poor: Finance says plainly there is no trust fund');
  } else {
    ok(finance.includes('Your trust fund') && !finance.includes('0 EGP still set aside'),
      `${cls}: Finance shows the trust fund, never 0 still set aside`);
    if (tr.fundedLocal > 0) ok(finance.includes(formatMoney(Math.round(tr.fundedLocal), S.country)),
      `${cls}: Finance shows the trust amount set aside (${formatMoney(Math.round(tr.fundedLocal), S.country)})`);
    else ok(finance.includes('paid out in full'), `${cls}: Finance says the trust paid out in full`);
    ok(finance.includes('25%') && finance.includes('18') && finance.includes('21') && finance.includes('25'),
      `${cls}: Finance shows the payout stages and conditions`);
    if (tr.payouts.length) ok(finance.includes('Paid so far:'),
      `${cls}: Finance shows trust payouts already paid`);
  }
}
/* A child sees the amount still set aside, in Finance, before any payout. */
{
  const S = life('egy', 2010, 2024, 'rich');
  S.player.age = 14;
  for (let age = 10; age <= 14; age++) {
    S.year = 2010 + age; S.month = 6; S.player.age = age;
    parents(S).forEach(p => { p.alive = true; });
    S.activeScene = null; S.sceneQueue = [];
    tickFamilyFortuneYearly(S); tickFamilyFortuneMonthly(S);
  }
  const tr = familyTrustRecord(S);
  const finance = renderFinanceTabHtml(S, {});
  ok(tr.fundedLocal > 0 && finance.includes(formatMoney(Math.round(tr.fundedLocal), S.country)),
    `rich child: Finance shows ${formatMoney(Math.round(tr.fundedLocal), S.country)} still set aside`);
  ok(!renderPeopleTabHtml(S, {}).includes('family-ledger'), 'rich child: People has no trust fund card');
}
console.log('batch12 wealth playtest: all assertions passed');
