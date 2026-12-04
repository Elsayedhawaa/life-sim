/* v648 - ONE RULE EVERYWHERE: "about" is followed by a figure of at most three
   significant figures, through aboutMoney. v646 did the People card, v647 the
   screens named then. This covers the leave cards, the everyday, family and
   money events, the savings-yield
   row, the failing-item card and the "sent home" milestone.
   Birth years set: 1990 for the events (age 34, Egypt 2024); 1980 for the leave
   cards (Egypt 2024); 1990 USA for the failing item. Never the age. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx } from '../src/systems/eventEngine.js';
import { leavePreview } from '../src/systems/careerActions.js';
import { savingsRateCauseRows } from '../src/systems/economyEngine.js';
import { achievementDescFor } from '../src/systems/progressEngine.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem } from '../src/systems/completeLifeSystems.js';
import { tickShopWearOut } from '../src/systems/shopWearOut.js';

const sigFigs = (txt) => {
  const [int, frac = ''] = String(txt).replace(/[^\d.]/g, '').split('.');
  const whole = int.replace(/^0+/, ''); const kept = frac.replace(/0+$/, '');
  if (kept) return (whole + kept).replace(/^0+/, '').length;
  return Math.max(1, whole.replace(/0+$/, '').length);
};
const figures = (text) => [...String(text).matchAll(/about\s+([\d][\d,]*(?:\.\d+)?M?\s*[A-Z]{3})/g)].map(m => m[1]);
const check = (text, label) => {
  const f = figures(text);
  assert.ok(f.length, `${label}: prints a figure after "about"`);
  for (const x of f) assert.ok(sigFigs(x.replace(/M/, '')) <= 3, `${label}: "about ${x}" has more than three significant figures`);
  return f;
};

/* 1. the events */
const keys = 'ev_money_eid_children ev_money_ramadan_food ev_money_spouse_family_gift ev_life_lost_parcel ev_life_wallet_stolen ev_family_coast_trip ev_marriage_anniversary_dinner ev_marriage_spouse_holiday ev_child_teen_driving_lessons ev_child_birthday_party ev_child_learn_instrument ev_friend_holiday_invite'.split(' ');
const mk = () => {
  const S = ensureExtendedState(createNewLifeState({ seed: 72, country: 'egy', birthYear: 1990 }));
  S.player.age = 34; S.year = 2024; S.month = 6;
  for (const [role, list] of [['friend', 'friendIds'], ['spouse', 'spouseIds'], ['sibling', 'siblingIds'], ['child', 'childIds']]) {
    const p = createPerson(S, { role, age: role === 'child' ? 15 : 30 }); S.people[p.id] = p; S.relations[list] = [p.id];
  }
  return S;
};
const seen = {};
for (const k of keys) {
  const e = ALL_RANDOM_LIFE_EVENTS.find(x => x.id === k || x.key === k);
  assert.ok(e, `${k} exists`);
  const S = mk(); const sc = e.build(S, resolveEventCtx(S));
  seen[k] = check([sc.text, ...(sc.choices || []).map(c => c.label)].join(' | '), k);
}
/* was 1,275 / 5,475 / 1,825 / 3,285 */
assert.deepEqual(seen.ev_marriage_anniversary_dinner, ['1,280 EGP'], 'anniversary dinner: 1,275 -> 1,280');
assert.deepEqual(seen.ev_marriage_spouse_holiday, ['5,480 EGP'], 'spouse holiday: 5,475 -> 5,480');
assert.deepEqual(seen.ev_child_birthday_party, ['1,830 EGP'], 'birthday party: 1,825 -> 1,830');
assert.deepEqual(seen.ev_friend_holiday_invite, ['3,290 EGP'], 'holiday invite: 3,285 -> 3,290');

/* 2. the leave cards */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 12345, weeklyHours: 40, track: 'business' };
  const lp = leavePreview(S);
  check(lp.parental, 'parental leave card'); check(lp.unpaid, 'unpaid leave card');
}

/* 3. savings yield row: 3,418,577 saved at the era rate, a month's interest */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44; S.money.savings = 3_418_577;
  const row = savingsRateCauseRows(S).find(r => r.label === 'Your rate');
  assert.ok(row, 'the rate row exists');
  check(row.detail, 'savings yield row');
}

/* 4. "sent home" milestone for a player outside Egypt */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'gbr', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44;
  check(achievementDescFor(S, 'helped_family'), 'sent-home milestone');
}

/* 5. the failing-item card */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' }));
  S.year = 2024; S.month = 6; S.player.age = 34; S.money.cash = 500000;
  const phone = SHOP_MEGA_CATALOG.find(i => i.subcat === 'smartphone' && i.durabilityMonths === 60 && i.yearFrom <= 2024 && i.yearTo >= 2024);
  {const _r=purchaseShopCatalogItem(S, phone.id, 'cash');assert.ok(_r.ok,"purchaseShopCatalogItem(S, phone.id, 'cash') refused: "+_r.msg);}
  let card = null;
  for (let m = 0; m < 62 && !card; m++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    S.sceneQueue = []; S.activeScene = null;
    tickShopWearOut(S);
    card = S.activeScene || S.sceneQueue[0];
  }
  assert.ok(card, 'the failing card fires');
  assert.equal(figures(card.text).length, 2, 'repair and resale both follow "about"');
  check(card.text, 'failing item card');
}
console.log('ok v648 about sentences everywhere');
