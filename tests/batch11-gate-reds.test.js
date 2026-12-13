/* Batch 11 gate reds: the behaviour behind the three known red files.
   - Skip receipt: no receipt when nothing moved and no card blocked it;
     a blocked skip still explains itself and names the card.
   - Family fortune: looking at the record never moves money. A child's
     trust is funded year by year, not taken out of the estate in one lump
     by a view; an old save upgrade keeps the estate total; an adult old
     save with no trust still gets it seeded once. Parents decide as one
     household: the second ask in a month is the same answer, paid once.
   - Shop shells: the owner does not choose the business or the tenure at
     build time. Old shopTrade/shopTenure fields change nothing in the
     quote; the tenant chooses the trade when the shell is let. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { skipReceiptText } from '../src/ui/views.js';
import { ensureFamilyFortune, ownershipView, askParentsHousehold } from '../src/systems/familyFortune.js';
import { normaliseSpec, specQuote } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

/* ---- skip receipt ---- */
ok(skipReceiptText(null) === null, 'no receipt without a run');
ok(skipReceiptText({ unit: 'month', span: 0, stop: 'cap' }) === null,
  'nothing moved and no card blocked it: no receipt, no invented reason');
{
  const blocked = skipReceiptText({ unit: 'month', span: 0, stop: 'scene', stopTitle: 'A real choice' });
  ok(/did not move time/.test(blocked.span) && /A real choice/.test(blocked.stop),
    'a card really blocked the skip: the strip says so and names it');
  const blockedNoTitle = skipReceiptText({ span: 0, stopTitle: 'A real choice' });
  ok(/did not move time/.test(blockedNoTitle.span), 'blocked with a title but no stop field still explains');
  ok(skipReceiptText({ unit: 'month', span: 1, stop: 'scene' }).stop === 'stopped at a decision',
    'plain stop wording: stopped at a decision');
  ok(skipReceiptText({ unit: 'month', span: 3, stop: 'cap' }).stop === 'no decision came up',
    'plain stop wording: no decision came up');
}

/* ---- family fortune: a view never moves money ---- */
function richLife(age) {
  const S = createNewLifeState({ seed: 10, country: 'usa', birthYear: 2000, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = age; S.age = age; S.year = 2000 + age;
  return S;
}
{
  const S = richLife(0);
  const f = ensureFamilyFortune(S);
  const nw = f.netWorthLocal;
  ensureFamilyFortune(S); ownershipView(S); ensureFamilyFortune(S);
  ok(f.netWorthLocal === nw, `child record looked at three times, estate unchanged (${nw})`);
  ok(!(f.trust.fundedLocal > 0), 'child trust not lump-funded by a view; the yearly tick funds it');
  /* old save without the estate split: upgrade keeps the total */
  delete f.companyLocal; delete f.otherLocal; delete f.own;
  const up = ownershipView(S);
  ok(up.sum === 100, 'upgrade keeps owners at 100');
  ok(Math.abs(f.netWorthLocal - nw) <= 1, `upgrade keeps the total (${f.netWorthLocal} vs ${nw})`);
}
{
  /* adult old save, trust never funded: seeded once, then stable */
  const S = richLife(30);
  const f = ensureFamilyFortune(S);
  f.trust.fundedLocal = 0; f.trust.totalLocal = null; f.trust.releasedTotal = 0;
  f.grants = (f.grants || []).filter(g => g.kind !== 'trust');
  f.trust.released = { at18: false, at21: false, at25: false };
  ensureFamilyFortune(S);
  ok(f.trust.fundedLocal > 0 || (f.grants || []).some(g => g.kind === 'trust'),
    'adult old save gets its trust seeded');
  const nw = f.netWorthLocal;
  ensureFamilyFortune(S); ownershipView(S);
  ok(f.netWorthLocal === nw, 'seeding happens once, later views move nothing');
}

/* ---- parents: one household, same answer, paid once ---- */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1970, seed: 11, familyTier: 'very_wealthy' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 3; S.player.age = 26; S.age = 26; S.money.cash = 500;
  const father = S.people[S.relations.fatherId], mother = S.people[S.relations.motherId];
  father.alive = mother.alive = true;
  const a = askParentsHousehold(S, mother);
  const cashAfterFirst = S.money.cash;
  const b = askParentsHousehold(S, father);
  ok(a.ok && b.ok && b.alreadyDecided, 'mother then father: same answer, not a refusal');
  ok(S.money.cash === cashAfterFirst, 'second ask does not pay twice');
  ok(b.amount === a.amount, 'same amount named to both parents');
}

/* ---- shop shells: owner chooses the room, tenant chooses the business ---- */
{
  const rates = { perM2: eraBuildCostPerM2('egy', 1998), convert: n => n, year: 1998, district: 'Nasr City' };
  const base = { typeId: 'apartment_building', fresh: true, catalogueYear: 1998, floors: 4, coverage: 40, shops: 2, shopFrontage: 5 };
  const plain = specQuote(base, 400, rates);
  const oldFields = specQuote({ ...base, shopTrade: 'pharmacy' }, 400, rates);
  ok(plain.shopRentMonthly > 0, 'empty shops carry a rent estimate');
  ok(oldFields.shopRentMonthly === plain.shopRentMonthly && oldFields.total === plain.total
    && oldFields.serviceMonthly === plain.serviceMonthly,
    'old owner shopTrade field changes nothing in the quote (shopTenure sell still zeroes rent: sold shop)');
  const norm = normaliseSpec({ ...base, shopTrade: 'mobile', shopTenure: 'sell' });
  ok(norm.shopTrade === undefined && norm.shopTenure === undefined,
    'no owner trade or tenure survives into the spec; the tenant chooses at letting');
}

console.log('batch11 gate reds: all assertions passed');
