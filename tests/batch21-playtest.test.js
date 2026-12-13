/* Batch21 slice B playtest: 24 lives (all 18 countries, 1960-2005 births,
   poor to ultra-rich, both genders) played to old age or death, every tab
   read on the way. No undefined/NaN, no dead scene, no empty button.
   Found and fixed at the root:
   - Turkey: a middle-class mother left a 37-billion-lira estate in 2029 and
     an ultra-rich life held quadrillions. Her holdings income, recorded
     home/car, the family fortune, trust and education reserve were never
     divided by a million at the 2005 redenomination, so savings kept
     accruing in old lira. Every lira container changes unit now.
   - "Japan Modest Apartment apartment" and "1 rooms" on the parents-home
     rows (and the same room count on deeds, leases, company space).
   - "Benefits" printed twice, as the section head and the card title.
   - A finished goal printed DONE on the chip and "Done" under it.
   - Mentor line said "1 introduction(s)"; a journal line said "Leveraged a
     competing offer into an immediate 14% keeping people counter-offer." */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { scaleStoredTurkishLira } from '../src/systems/economyEngine.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderWorkTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
function life(country, birthYear, tier, gender, seed, age, cash) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: tier, gender });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Every lira container changes unit at the crossing, not just the wallet. */
{
  const S = life('tur', 1995, 'middle', 'm', 10, 9, 2000000000);
  const mother = S.people[S.relations.motherId];
  mother.residenceCountry = 'tur';
  mother.career.savingsLocal = 7000000000;
  mother.career.holdingsIncomeLocal = 524000000;
  mother.assets = { home: { kind: 'apartment', price: 37000000000, country: 'tur' },
    car: { name: 'Car', price: 900000000, country: 'tur' } };
  S.familyFortune = { netWorthLocal: 500000000000, fundLocal: 100000000000,
    otherLocal: 200000000000, companyLocal: 200000000000, yearlyInflowLocal: 9000000000,
    trust: { fundedLocal: 3000000000, totalLocal: 4000000000, releasedTotal: 0 } };
  S.education.familyReserve = { local: 6000000000, country: 'tur' };
  S.investments = [{ valueLocal: 800000000 }];
  scaleStoredTurkishLira(S, 1 / 1000000);
  ok(mother.career.holdingsIncomeLocal === 524, 'holdings income divided by a million: ' + mother.career.holdingsIncomeLocal);
  ok(mother.assets.home.price === 37000 && mother.assets.car.price === 900,
    'recorded home and car divided: ' + mother.assets.home.price + ', ' + mother.assets.car.price);
  ok(S.familyFortune.netWorthLocal === 500000 && S.familyFortune.trust.fundedLocal === 3000,
    'family fortune and trust divided: ' + S.familyFortune.netWorthLocal);
  ok(S.education.familyReserve.local === 6000 && S.investments[0].valueLocal === 800,
    'education reserve and investments divided');
  ok(S.money.cash === 2000, 'wallet still divided: ' + S.money.cash);
}

/* The played Turkish life that exploded: mother stays in new lira after 2005. */
{
  const S = createNewLifeState({ country: 'tur', birthYear: 1995, seed: 10, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  let steps = 0;
  while (!S.gameOver && S.year < 2010 && steps++ < 600) {
    let guard = 0;
    while (S.activeScene && guard++ < 20) {
      let done = false;
      for (let k = 0; k < S.activeScene.choices.length; k++)
        if (resolveActiveSceneChoice(S, (steps + k) % S.activeScene.choices.length).ok) { done = true; break; }
      if (!done) { S.activeScene = null; S.sceneQueue = []; break; }
    }
    advanceSingleTurn(S);
  }
  const mother = S.people[S.relations.motherId];
  ok(S.year >= 2010 && mother.career.savingsLocal < 1000000,
    `mother's savings in 2010 are new lira, not billions: ${Math.round(mother.career.savingsLocal)}`);
  ok(Math.abs(S.money.cash) < 1000000, 'player cash sane in 2010: ' + Math.round(S.money.cash));
}

/* Parents-home rows: no doubled type word, no "1 rooms". */
{
  const S = life('jpn', 1975, 'poor', 'f', 109, 26, 50000000);
  const txt = strip(renderPeopleTabHtml(S, {}));
  ok(!/apartment apartment|house house|villa villa/i.test(txt), 'no doubled home type word');
  ok(!/\b1 rooms\b/.test(txt), 'no "1 rooms"');
}

/* Benefits printed once; finished goal prints DONE once. */
{
  const S = life('egy', 1990, 'middle', 'f', 12, 36, 500000);
  S.career.job = S.career.job || { title: 'Teacher', employer: 'School', monthlyGross: 20000, track: 'education', level: 1 };
  S.career.employed = true;
  const work = strip(renderWorkTabHtml(S, {}));
  ok(!/Benefits Benefits/.test(work), 'Benefits not doubled on the work tab');
  const done = S.goals.find(g => !(g.stages || []).length) || S.goals[0];
  done.done = true; done.stages = [];
  const lifeTxt = strip(renderLifeTabHtml(S, {}));
  ok(!/DONE Done\b/.test(lifeTxt), 'finished goal does not print DONE Done');
}
console.log('batch21 playtest: all ok');
