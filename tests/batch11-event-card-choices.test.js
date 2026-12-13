/* Batch 11: event-card choices match the record, in simple English.
   No stat spoilers in a label, no dead locked choice without a plain
   reason, and no choice that needs a landlord / car / property / years
   the player does not have. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { getRandomLifeEventById, resolveEventCtx, eventGatePasses } from '../src/systems/eventEngine.js';
import { sceneChoiceLockReason } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const life = (age, cash = 0, country = 'egy') => {
  const S = createNewLifeState({ country, birthYear: 2026 - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};
const build = (id, S) => getRandomLifeEventById(id).build(S, resolveEventCtx(S, getRandomLifeEventById(id)));
const labels = (scene, S) => scene.choices.map(c => typeof c.label === 'function' ? c.label(S) : c.label);

/* ---- no stat spoiler in any event-card label, whole class ---- */
{
  const files = [
    ...readdirSync(new URL('../src/data/', import.meta.url)).filter(f => f.startsWith('events')).map(f => `../src/data/${f}`),
    '../src/systems/mortalityModel.js', '../src/systems/businessFate.js',
  ];
  const bad = [];
  for (const f of files) {
    const t = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const m of t.matchAll(/label:\s*'([^']+)'|label:\s*"([^"]+)"/g)) {
      const s = m[1] || m[2];
      if (/\(\s*[+\-−][^)]*(health|happiness|fitness|creativity|wasta|stress|affection|smarts|charisma|reputation|integrity|performance|pay|repeat customers|money taken in)/i.test(s)) bad.push(`${f}: ${s}`);
    }
  }
  ok(bad.length === 0, `no stat-spoiler choice labels outside storyLibrary (stat hints stay there by ruling) (found: ${bad.join('; ') || 'none'})`);
}

/* ---- a locked priced choice says the shortfall, not a vague line ---- */
{
  const S = life(35, 0, 'usa');
  const html = sceneChoiceLockReason(S, {}, 'Buy a new kettle (27 USD)');
  ok(html.includes('Not enough cash') && html.includes('27 USD') && html.includes('0 USD'),
    'locked kettle choice names the price and the cash on hand: ' + html);
  ok(!html.includes('needs something you do not have yet'), 'no vague lock line');
  const S2 = life(35, 100000); S2.housing.mode = 'owned';
  ok(sceneChoiceLockReason(S2, {}, 'Ask the landlord to pay for the lock').includes('no landlord'),
    'landlord lock reason matches an owner record');
}

/* ---- burglary: landlord choice only for a renter ---- */
{
  const owner = life(40, 500000); owner.housing.mode = 'owned';
  const ownLabels = labels(build('ev_hard_burglary', owner), owner);
  ok(!ownLabels.some(l => /landlord/i.test(l)), 'owner is not offered a landlord choice: ' + ownLabels.join(' | '));
  const renter = life(40, 500000); renter.housing.mode = 'rent'; renter.housing.monthlyRent = 8000;
  const rentLabels = labels(build('ev_hard_burglary', renter), renter);
  ok(rentLabels.some(l => /landlord/i.test(l)), 'renter keeps the landlord choice');
}

/* ---- friend's car: drive only with a car on record ---- */
{
  const S = life(35, 100000);
  const friend = createPerson(S, { age: 34, role: 'friend', residenceCountry: 'egy' });
  S.people[friend.id] = friend; S.relations.friendIds = [friend.id];
  S.cars = [];
  ok(labels(build('ev_friend_car_breaks', S), S)[0].startsWith('Go out to them'),
    'no car, no drive-out choice');
  S.cars = [{ id: 'c1', brand: 'Kia', model: 'Cerato', year: 2020 }];
  ok(labels(build('ev_friend_car_breaks', S), S)[0].startsWith('Drive out'),
    'car on record keeps the drive-out choice');
}

/* ---- pension gap: age, property and savings all match the record ---- */
{
  const old = life(80, 500000);
  old.career.employed = true; old.career.job = { title: 'Clerk', employer: 'Bank', monthlyGross: 30000 };
  ok(!eventGatePasses(getRandomLifeEventById('ev_career_pension_gap'), old, { ignoreHistory: true }),
    'pension-gap card does not fire at 80');
  const S = life(55, 500000);
  S.career.employed = true; S.career.job = { title: 'Clerk', employer: 'Bank', monthlyGross: 30000 };
  S.money.savings = 0; S.housing.properties = [];
  const scene = build('ev_career_pension_gap', S);
  const ls = labels(scene, S);
  ok(!ls.some(l => /sell a property/i.test(l)), 'no property, no sell-a-property choice');
  ok(/Move .* EGP from savings to your pension/.test(ls[0]), 'pension choice names the amount: ' + ls[0]);
  const reason = typeof scene.choices[0].lockReason === 'function'
    ? scene.choices[0].lockReason(S) : scene.choices[0].lockReason;
  ok(/in savings/.test(reason), 'locked pension choice says why: ' + reason);
  S.housing.properties = [{ id: 'h1', city: 'Cairo' }];
  ok(labels(build('ev_career_pension_gap', S), S).some(l => /sell a property/i.test(l)),
    'property on record keeps the sell choice');
}

/* ---- bank certificate: amount in the label, plain lock reason ---- */
{
  const S = life(35, 0);
  S.career.employed = true; S.career.job = { title: 'Clerk', employer: 'Bank', monthlyGross: 30000 };
  const scene = build('ev_money_bank_certificate', S);
  const ls = labels(scene, S);
  ok(/Lock .* EGP away for one year/.test(ls[0]), 'certificate choice names the amount: ' + ls[0]);
  ok(scene.choices[0].available(S) === false
    && /in cash/.test(scene.choices[0].lockReason(S)),
    'locked certificate choice says why: ' + scene.choices[0].lockReason(S));
}
console.log('batch11 event card choices: all ok');
