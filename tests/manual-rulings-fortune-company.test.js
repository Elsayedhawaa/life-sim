import assert from 'node:assert/strict';
/* Elsayed rulings relayed 2026-12-16, applied in manual integration:
   the family fortune follows the same inheritance law as the estate
   (not an equal split), company shares are split among the heirs at
   probate (not whole to one heir), and Qatar/Kuwait stay out plainly. */
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { handleNpcDeath, tickPendingEstates } = await import('../src/systems/soulEngine.js');
const { syncParentHoldings, payDividends, resolveSuccessionTalk } = await import('../src/systems/familyFortune.js');
const { gulfChannelLock } = await import('../src/systems/visaMigrationEngine.js');
const { formatMoney } = await import('../src/data/countries.js');

function build() {
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', seed: 77, religion: 'muslim' }));
  S.year = 2024; S.month = 6; S.player.age = 40; S.player.gender = 'm';
  if (S.people.player) { S.people.player.gender = 'm'; S.people.player.religion = 'muslim'; }
  S.money.cash = 500000; S.money.savings = 0; S.relations.childIds = [];
  const father = S.people[S.relations.fatherId];
  const mother = S.people[S.relations.motherId];
  for (const p of [father, mother]) {
    p.religion = 'muslim'; p.residenceCountry = 'egy'; p.nationality = 'egy';
    p.assets = undefined; p.career = p.career || {}; p.career.savingsLocal = 0;
    delete p.fortuneHoldLocal; delete p.ownedBusinesses; delete p.willPlan;
  }
  const sister = createPerson(S, { role: 'sibling', gender: 'f', age: 35, religion: 'muslim', residenceCountry: 'egy' });
  sister.career = sister.career || {}; sister.career.savingsLocal = 0;
  S.people[sister.id] = sister; S.relations.siblingIds = [sister.id];
  return { S, father, mother, sister };
}
const cardOf = S => {
  for (const x of [S.activeScene, ...S.sceneQueue]) {
    if (x && x.bereavementSnapshot && !x.key.startsWith('estate_beat_') && !S.legal.bereavementReplies?.[x.key]) x.choices[x.choices.length - 1].effect(S);
  }
  const beats = [S.activeScene, ...S.sceneQueue].filter(x => x && x.key.startsWith('estate_beat_'));
  return beats[beats.length - 1];
};

/* Fortune by fara'id: son takes twice the daughter, cash and company. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false;
  S.familyFortune = {
    schemaVersion: 1, tier: 'wealthy', inherited: false,
    fundLocal: 900000, otherLocal: 0, companyLocal: 1000000, company: { name: 'Family Co' },
    netWorthLocal: 1900000, yearlyInflowLocal: 0, grants: [],
    trust: { fundedLocal: 0, releasedTotal: 0, released: {}, payouts: [] },
    own: { parents: 90, heirs: 0, pool: 0, player: 10, siblings: {} }
  };
  syncParentHoldings(S, S.familyFortune);
  const cash0 = S.money.cash;
  handleNpcDeath(S, father);
  const frozen = father.estateRecord.fortune;
  assert.equal(frozen.law, 'faraid');
  assert.equal(frozen.playerCash, 600000, 'son takes two thirds of the fortune cash, not half');
  assert.equal(frozen.heirShares.find(x => x.id === sister.id).cash, 300000, 'daughter takes one third');
  assert.equal(frozen.stakeEachPct, 60, 'son takes two thirds of the passing company stake');
  assert.equal(frozen.heirShares.find(x => x.id === sister.id).stakePct, 30);
  const text = cardOf(S).text;
  const sentence = `Separately, the family fortune is not in the probate lines above. Its fund and other assets (${formatMoney(900000, 'egy')}) are divided by the same inheritance law as the rest of the estate (Sharia Al-Fara'id shares) between 2 heirs — ${formatMoney(600000, 'egy')} to you in cash, and the rest to the other heirs by their shares under that law, and your share of Family Co rises by 60%. That settlement pays once, on its own, with probate in August 2024; it is not paid again here.`;
  assert.ok(text.includes(sentence), 'card prints the whole law sentence: ' + text);
  S.month = 8; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 600000, 'probate pays the printed law share');
  assert.equal(sister.career.savingsLocal, 300000, 'sister paid her law share');
  assert.equal(S.familyFortune.own.player, 70);
  assert.equal(S.familyFortune.own.siblings[sister.id], 30);
}

/* NPC company shares split among heirs in their law shares. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false; delete S.familyFortune;
  father.career.savingsLocal = 0;
  father.ownedBusinesses = [{ id: 'co9', name: 'Father Trading', typeId: 'kiosk', country: 'egy', figuresCurrency: 'egy', capitalInvested: 900000, equityOwned: 90, debtLocal: 0, staff: [], monthlyRev: 10000, monthlyCost: 1000, lastPL: { net: 0 }, history: [] }];
  handleNpcDeath(S, father);
  const rec = father.estateRecord;
  assert.equal(rec.companies.length, 2, 'one company, two heir share lines, not whole to one');
  const mine = rec.companies.find(c => c.heirId === 'player');
  const hers = rec.companies.find(c => c.heirId === sister.id);
  assert.equal(mine.equity, 60, 'son takes 60 of the 90 percent holding');
  assert.equal(hers.equity, 30, 'daughter takes 30 of the 90 percent holding');
  assert.equal(mine.value + hers.value, rec.estate.grossWithCompany, 'share values add to the company value in the estate');
  /* The death record names the shares; nothing transfers until probate. */
  assert.equal(S.career.businesses.find(b => b.id === 'co9'), undefined, 'company does not transfer at the death');
  assert.equal(father.ownedBusinesses.length, 1, 'company stays on the dead record through the wait');
  assert.equal(father.ownedBusinesses[0].equityOwned, 90, 'holding unsplit before probate');
  assert.equal(father.companyEstateSettlement, undefined, 'no company settlement before probate');
  const text = cardOf(S).text;
  assert.ok(text.includes(`60% of Father Trading passes to ${S.player.firstName} at probate`), 'card names the split share and its date: ' + text);
  assert.ok(text.includes(`30% of Father Trading passes to ${sister.fullName || sister.firstName} at probate`), 'card names the other share and its date: ' + text);
  S.month = 7; tickPendingEstates(S);
  assert.equal(S.career.businesses.find(b => b.id === 'co9'), undefined, 'company does not transfer before the probate date');
  S.month = 8; tickPendingEstates(S);
  const biz = S.career.businesses.find(b => b.id === 'co9');
  assert.ok(biz, 'player holds the company record at probate');
  assert.equal(biz.equityOwned, 60);
  assert.deepEqual(biz.familyCoOwners, [{ personId: sister.id, equityPercent: 30 }]);
  assert.equal(father.ownedBusinesses.length, 0, 'company leaves the dead record at probate');
  assert.ok(S.journal.some(j => j.text === `Probate finished on ${father.fullName}\u2019s estate. 60% of Father Trading passed to ${S.player.firstName}.`), 'probate transfer is journalled by share and heir');
  tickPendingEstates(S);
  assert.equal(S.career.businesses.filter(b => b.id === 'co9').length, 1, 'probate transfers the company once');
}

/* An heir who dies during the probate wait: their company share goes
   in kind to their own heirs at probate, not onto their dead record.
   Sister's 30% divides by fara'id between her daughter and her
   brother, so the player ends holding 75% and the daughter 15%. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false; delete S.familyFortune;
  father.ownedBusinesses = [{ id: 'co9', name: 'Father Trading', typeId: 'kiosk', country: 'egy', figuresCurrency: 'egy', capitalInvested: 900000, equityOwned: 90, debtLocal: 0, staff: [], monthlyRev: 10000, monthlyCost: 1000, lastPL: { net: 0 }, history: [] }];
  handleNpcDeath(S, father);
  const niece = createPerson(S, { role: 'niece', gender: 'f', age: 20, religion: 'muslim', residenceCountry: 'egy' });
  niece.career = niece.career || {}; niece.career.savingsLocal = 0; niece.parentIds = [sister.id];
  S.people[niece.id] = niece;
  S.month = 7; handleNpcDeath(S, sister);
  S.month = 8; tickPendingEstates(S);
  const biz = S.career.businesses.find(b => b.id === 'co9');
  assert.equal(biz.equityOwned, 75, 'player holds his 60% plus half of his dead sister\u2019s 30%');
  assert.deepEqual(biz.familyCoOwners, [{ personId: niece.id, equityPercent: 15 }], 'niece holds the other half as co-owner');
  assert.ok(S.journal.some(j => j.text === `${sister.fullName}\u2019s share of Father Trading went to their own heirs, because they died before probate paid.`), 'redirected company share is journalled');
}

/* A non-sibling fortune heir (the father's father, 1/6 under fara'id)
   holds his company stake by name, journalled, and dividends and a
   sale reach him like every other owner. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false;
  const grandfather = createPerson(S, { role: 'paternalGrandfather', gender: 'm', age: 90, religion: 'muslim', residenceCountry: 'egy' });
  grandfather.career = grandfather.career || {}; grandfather.career.savingsLocal = 0;
  S.people[grandfather.id] = grandfather;
  S.familyFortune = {
    schemaVersion: 1, tier: 'wealthy', inherited: false,
    fundLocal: 900000, otherLocal: 0, companyLocal: 1000000, company: { name: 'Family Co' },
    netWorthLocal: 1900000, yearlyInflowLocal: 1000000, grants: [],
    trust: { fundedLocal: 0, releasedTotal: 0, released: {}, payouts: [] },
    own: { parents: 90, heirs: 0, pool: 0, player: 10, siblings: {} }
  };
  syncParentHoldings(S, S.familyFortune);
  handleNpcDeath(S, father);
  const frozen = father.estateRecord.fortune;
  assert.equal(frozen.heirShares.find(x => x.id === grandfather.id).stakePct, 15, 'grandfather takes 1/6 of the passing 90% stake');
  assert.equal(S.familyFortune.own.heirStakes?.[grandfather.id] || 0, 0, 'stake not held before probate');
  S.month = 8; tickPendingEstates(S);
  assert.equal(S.familyFortune.own.heirStakes[grandfather.id], 15, 'non-sibling heir stake held by name');
  assert.equal(S.familyFortune.own.heirs, 15, 'aggregate heirs share equals the named stakes');
  assert.equal(S.familyFortune.own.player, 60);
  assert.equal(S.familyFortune.own.siblings[sister.id], 25);
  const own = S.familyFortune.own;
  assert.equal(own.player + own.heirs + own.parents + own.pool + Object.values(own.siblings).reduce((a, b) => a + b, 0), 100, 'owners still sum to 100');
  assert.ok(S.journal.some(j => j.text === `${grandfather.fullName} holds 15% of Family Co by the same inheritance law.`), 'non-sibling heir stake journalled by name and amount');
  const gfBefore = grandfather.career.savingsLocal;
  payDividends(S, 0);
  assert.ok(grandfather.career.savingsLocal > gfBefore, 'dividends reach the non-sibling holder');
  assert.ok(S.familyFortune.lastDividend.rows.some(r => r.id === grandfather.id && r.amt > 0), 'dividend row names the non-sibling holder');
  sister.rel = { ...(sister.rel || {}), affection: 100, trust: 100, resentment: 0 };
  const gfSaleBefore = grandfather.career.savingsLocal;
  const sale = resolveSuccessionTalk(S, 'sell');
  assert.equal(sale.sold, true);
  assert.equal(grandfather.career.savingsLocal - gfSaleBefore, 144000, 'sale pays the non-sibling holder 15% of the net price');
  assert.equal(S.familyFortune.own.heirStakes[grandfather.id], 0, 'stake cleared by the sale, after payment');
  assert.equal(S.familyFortune.own.heirs, 0);
}

/* Qatar and Kuwait stay out, said plainly. */
{
  const { S } = build();
  S.legal.citizenships = ['egy']; S.legal.passports = [{ country: 'egy', expiresYear: 2036 }];
  assert.equal(gulfChannelLock(S, 'qat', 'whatever'),
    'Gulf work in this game is Saudi Arabia and the UAE only. Qatar and Kuwait are not in the game.');
  assert.equal(gulfChannelLock(S, 'kwt', 'whatever'),
    'Gulf work in this game is Saudi Arabia and the UAE only. Qatar and Kuwait are not in the game.');
}
console.log('manual-rulings-fortune-company: all checks passed');
