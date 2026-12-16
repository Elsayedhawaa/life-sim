import assert from 'node:assert/strict';
/* Settlement truth leftovers: the alive will preview is the probate
   record, fortune charity and dead-heir shares settle once, an old
   save's fortune settles at the death happening now, funeral
   shortfalls are covered or named unpaid, and old probate records
   pay once or block without crashing. */
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { handleNpcDeath, tickPendingEstates } = await import('../src/systems/soulEngine.js');
const { syncParentHoldings, fortuneGrandfatherCheck } = await import('../src/systems/familyFortune.js');
const { renderWillHeirSection } = await import('../src/systems/businessLegacy.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const { setEstateWillPlan } = await import('../src/systems/completeLifeSystems.js');
const { formatMoney } = await import('../src/data/countries.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function build(country = 'egy') {
  const S = ensureExtendedState(createNewLifeState({ country, seed: 77, religion: 'muslim' }));
  S.year = 2024; S.month = 6; S.player.age = 40; S.player.gender = 'm'; S.player.religion = 'muslim';
  if (S.people.player) { S.people.player.gender = 'm'; S.people.player.religion = 'muslim'; }
  S.money.cash = 500000; S.money.savings = 0; S.relations.childIds = [];
  const father = S.people[S.relations.fatherId];
  const mother = S.people[S.relations.motherId];
  for (const p of [father, mother]) {
    p.religion = 'muslim'; p.residenceCountry = country; p.nationality = country;
    p.assets = undefined; p.career = p.career || {}; p.career.savingsLocal = 0;
    delete p.fortuneHoldLocal; delete p.ownedBusinesses; delete p.willPlan;
  }
  const sister = createPerson(S, { role: 'sibling', gender: 'f', age: 35, religion: 'muslim', residenceCountry: country });
  sister.career = sister.career || {}; sister.career.savingsLocal = 0;
  S.people[sister.id] = sister; S.relations.siblingIds = [sister.id];
  return { S, father, mother, sister };
}
function fortune(S, over = {}) {
  S.familyFortune = {
    schemaVersion: 1, tier: 'wealthy', inherited: false,
    fundLocal: 900000, otherLocal: 0, companyLocal: 1000000, company: { name: 'Family Co' },
    netWorthLocal: 1900000, yearlyInflowLocal: 0, grants: [],
    trust: { fundedLocal: 0, releasedTotal: 0, released: {}, payouts: [] },
    own: { parents: 90, heirs: 0, pool: 0, player: 10, siblings: {} }, ...over
  };
  syncParentHoldings(S, S.familyFortune);
  return S.familyFortune;
}

/* 1. The alive preview prints the probate record: UK tax and the
   named company in kind, line for line. */
{
  const { S } = build('gbr');
  S.player.religion = 'christian'; S.money.cash = 2000000; S.money.loans = [];
  const wife = createPerson(S, { role: 'wife', gender: 'f', age: 38, residenceCountry: 'gbr' });
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  const kid = createPerson(S, { role: 'child', gender: 'm', age: 20, residenceCountry: 'gbr' });
  S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  S.career.businesses = [{ id: 'co1', name: 'Preview Co', typeId: 'kiosk', country: 'gbr', figuresCurrency: 'gbr', capitalInvested: 900000, equityOwned: 100, debtLocal: 0, staff: [], monthlyRev: 10000, monthlyCost: 1000, heirId: kid.id }];
  S.career.business = S.career.businesses[0];
  S.willPlan = { charityPct: 10, primaryHeirId: kid.id };
  const record = buildPlayerEstateRecord(S);
  const text = plain(renderWillHeirSection(S));
  assert.ok(record.tax > 0, 'the record charges UK tax');
  assert.ok(text.includes(`Inheritance tax of ${formatMoney(record.tax, 'gbr')} comes off, so ${formatMoney(record.settlement.distributable, 'gbr')} is divided.`),
    'the preview prints the tax sentence whole: ' + text.slice(0, 600));
  for (const line of record.settlement.lines) {
    assert.ok(text.includes(`${line.name}, ${line.relation} (${(line.fraction * 100).toFixed(2)}%)`),
      'the preview names the record line: ' + line.name + ' ' + line.relation);
    assert.ok(text.includes(formatMoney(line.amount, 'gbr')),
      'the preview prints the record amount for ' + line.name);
  }
  const companyLine = record.settlement.companyLines[0];
  assert.ok(text.includes(`after an estate charge of ${formatMoney(companyLine.charge, 'gbr')}`),
    'the preview names the company estate charge');
  assert.equal(S.playerEstateRecord, undefined, 'a living preview freezes nothing');
}

/* 2. Turkey is civil law in the preview and in the will message. */
{
  const { S } = build('tur');
  S.money.cash = 800000; S.money.loans = [];
  const wife = createPerson(S, { role: 'wife', gender: 'f', age: 38, religion: 'muslim', residenceCountry: 'tur' });
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  const son = createPerson(S, { role: 'child', gender: 'm', age: 20, religion: 'muslim', residenceCountry: 'tur' });
  const daughter = createPerson(S, { role: 'child', gender: 'f', age: 18, religion: 'muslim', residenceCountry: 'tur' });
  S.people[son.id] = son; S.people[daughter.id] = daughter; S.relations.childIds = [son.id, daughter.id];
  S.willPlan = { charityPct: 0, primaryHeirId: null };
  const record = buildPlayerEstateRecord(S);
  assert.equal(record.settlement.law, 'turkey_civil');
  const sonLine = record.settlement.lines.find(l => l.id === son.id);
  const daughterLine = record.settlement.lines.find(l => l.id === daughter.id);
  assert.equal(sonLine.amount, daughterLine.amount, 'a daughter takes the same as a son under Turkish civil law');
  assert.equal(setEstateWillPlan(S, 10).msg, 'Will updated (10% charitable bequest)!',
    'the Turkey will message does not call it Wasiyyah');
}

/* 3. A fortune heir who dies in the wait: cash and stake go to their
   own heirs once. The fund pays its payable and no more. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false; fortune(S);
  const cash0 = S.money.cash;
  handleNpcDeath(S, father);
  const niece = createPerson(S, { role: 'niece', gender: 'f', age: 20, religion: 'muslim', residenceCountry: 'egy' });
  niece.career = niece.career || {}; niece.career.savingsLocal = 0; niece.parentIds = [sister.id];
  S.people[niece.id] = niece;
  S.month = 7; handleNpcDeath(S, sister);
  S.month = 8; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 600000, 'probate pays the player his printed fortune share only');
  assert.equal(S.familyFortune.own.heirStakes[niece.id], 15, 'the dead sister stake half is held by her daughter by name');
  assert.equal(S.familyFortune.own.player, 85, 'the player holds his stake and his half of his dead sister stake');
  assert.ok(S.journal.some(j => j.text === `${sister.fullName}\u2019s 30% of Family Co went to their own heirs, because they died before it was paid.`),
    'the dead heir stake sentence is journalled whole');
  S.month = 10; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 750000, 'the supplemental probate pays the player half of his sister fortune cash');
  assert.equal(niece.career.savingsLocal, 150000, 'the supplemental probate pays the niece half of her mother fortune cash');
  assert.equal((S.money.cash - cash0) + niece.career.savingsLocal, 900000,
    'the fortune cash paid in all is the payable, paid once');
}

/* 4. An old save with no inherited flag settles at the death happening
   now; a death already over at load still grandfathers. */
{
  const { S, father, mother } = build();
  mother.alive = false;
  fortune(S); delete S.familyFortune.inherited;
  handleNpcDeath(S, father);
  assert.ok(father.estateRecord.fortune, 'the fortune is frozen into the death record');
  assert.equal(father.estateRecord.fortune.playerCash, 600000);
  assert.equal(S.familyFortune.grandfathered, undefined, 'a death happening now is not grandfathered');
}
{
  const { S, father, mother } = build();
  father.alive = false; mother.alive = false;
  fortune(S); delete S.familyFortune.inherited;
  assert.equal(fortuneGrandfatherCheck(S), true, 'both parents already dead at load grandfathers');
  assert.equal(S.familyFortune.inherited, true);
  assert.equal(S.familyFortune.grandfathered, true);
}

/* 5. The will charity share reaches the fortune. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false; father.willPlan = { charityPct: 33 };
  fortune(S, { company: null, companyLocal: 0, netWorthLocal: 900000, own: { parents: 100, heirs: 0, pool: 0, player: 0, siblings: {} } });
  father.career.savingsLocal = 0;
  const cash0 = S.money.cash;
  handleNpcDeath(S, father);
  const record = father.estateRecord;
  assert.equal(record.charity, 297000, 'charity is 33% of the whole estate including the fortune');
  assert.equal(record.fortune.charity, 297000, 'the fortune bears its charity share');
  assert.equal(record.fortune.payable, 603000, 'the fortune payable is after charity');
  S.month = 8; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 402000, 'the player takes two thirds of the fortune after charity');
  assert.equal(sister.career.savingsLocal, 201000, 'the sister takes one third of the fortune after charity');
}

/* 6. Funeral shortfalls: a sister who could pay nothing is covered by
   the surviving parent when the player pays his own share. */
{
  const { S, father, mother, sister } = build();
  delete S.familyFortune;
  handleNpcDeath(S, father);
  const scene = [S.activeScene, ...S.sceneQueue].find(x => x && x.bereavementSnapshot && !x.key.startsWith('estate_beat_'));
  const notice = scene.bereavementSnapshot;
  const shortfall = notice.payers.reduce((n, x) => n + Math.max(0, x.shareNative - x.paidNative), 0);
  assert.ok(shortfall > 0, 'the sister could pay none of her funeral share');
  mother.career.savingsLocal = 10000000;
  const choice = scene.choices.find(c => c.label.startsWith('Go to the burial and pay your share'));
  choice.effect(S);
  const reply = S.legal.bereavementReplies['bereavement_' + father.id];
  assert.equal(reply.funeralCovered, shortfall, 'the surviving parent covers the sister shortfall');
  assert.equal(reply.funeralUnpaid, 0);
  assert.equal(mother.career.savingsLocal, 10000000 - shortfall, 'the cover comes out of the surviving parent savings');
  assert.ok(S.journal.some(j => j.text === `${mother.firstName} covered ${formatMoney(shortfall, 'egy')} of the funeral costs that were still unpaid.`),
    'the funeral cover sentence is journalled whole');
}

/* 7. A child is not charged: the adults cover the child share and the
   sister shortfall. */
{
  const { S, father, mother } = build();
  delete S.familyFortune;
  S.player.age = 10;
  handleNpcDeath(S, father);
  const scene = [S.activeScene, ...S.sceneQueue].find(x => x && x.bereavementSnapshot && !x.key.startsWith('estate_beat_'));
  const notice = scene.bereavementSnapshot;
  const owed = notice.funeralShareNative
    + notice.payers.reduce((n, x) => n + Math.max(0, x.shareNative - x.paidNative), 0);
  mother.career.savingsLocal = 10000000;
  const cash0 = S.money.cash;
  scene.choices[0].effect(S);
  const reply = S.legal.bereavementReplies['bereavement_' + father.id];
  assert.equal(reply.funeralCovered, owed, 'the adults cover the child share and the shortfall');
  assert.equal(reply.funeralUnpaid, 0);
  assert.equal(S.money.cash, cash0, 'the child pays nothing');
  assert.equal(mother.career.savingsLocal, 10000000 - owed);
}

/* 8. The home kept for a spouse who dies in the wait goes to her own
   estate, beside her cash share, as its own supplemental probate. */
{
  const { S, father, mother, sister } = build();
  delete S.familyFortune;
  father.career.savingsLocal = 900000;
  father.assets = { home: { kind: 'apartment', tier: 'standard', price: 600000, country: 'egy' } };
  mother.assets = {};
  const cash0 = S.money.cash;
  handleNpcDeath(S, father);
  assert.equal(father.estateRecord.estate.homeToSpouse.amount, 600000);
  S.month = 7; handleNpcDeath(S, mother);
  S.month = 8; tickPendingEstates(S);
  const motherPending = S.money.pendingEstates.filter(e => e.personId === mother.id && e.supplementalFrom === father.id);
  assert.equal(motherPending.length, 1, 'her cash share goes to her own estate on a supplemental probate');
  S.month = 10; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 1000000, 'the player takes his share and two thirds of his mother share and home');
  assert.equal(sister.career.savingsLocal, 500000, 'the sister takes her share and one third of her mother share and home');
}

/* 8b. An old probate entry still holding the home for a spouse who
   has since died: the home value is its own supplemental probate,
   beside her cash share, not deleted with the record. */
{
  const { S, father, mother, sister } = build();
  delete S.familyFortune;
  father.alive = false; mother.alive = false;
  father.assets = { home: { kind: 'apartment', tier: 'standard', price: 600000, country: 'egy' } };
  const cash0 = S.money.cash;
  S.money.pendingEstates = [{
    personId: father.id, estateCountry: 'egy', dueYear: 2024, dueMonth: 6, assetChoice: 'sell', status: 'pending',
    settlement: {
      ok: true, charity: 0, estateTax: 0, disposition: 0, companies: [],
      estate: { total: 900000, debts: 0, parts: [{ kind: 'savings', label: 'savings', amount: 900000 }], country: 'egy',
        homeToSpouse: { kind: 'home', label: 'the standard apartment', amount: 600000, spouseId: mother.id, spouseName: mother.fullName } },
      lines: [
        { id: mother.id, name: mother.fullName, relation: 'wife', fraction: 0.125, amount: 112500 },
        { id: 'player', name: S.player.firstName, relation: 'son', fraction: 0.5833333333333334, amount: 525000 },
        { id: sister.id, name: sister.fullName, relation: 'daughter', fraction: 0.2916666666666667, amount: 262500 }
      ]
    }
  }];
  tickPendingEstates(S);
  const motherPending = S.money.pendingEstates.filter(e => e.personId === mother.id && e.supplementalFrom === father.id);
  assert.equal(motherPending.length, 2, 'her cash share and the home value are two supplemental probates');
  assert.deepEqual(motherPending.map(e => e.supplementalTag).sort(), ['home_to_spouse', null].sort());
  assert.equal(father.assets.home, undefined, 'the home leaves the dead record once, sold for her estate');
  S.month = 8; tickPendingEstates(S);
  assert.equal(S.money.cash - cash0, 1000000, 'the player takes his share and two thirds of his mother share and home');
  assert.equal(sister.career.savingsLocal, 500000, 'the sister takes her share and one third of her mother share and home');
}

/* 9. Old probate entries: no due date pays once; a damaged record
   blocks without crashing and is kept. */
{
  const { S, father } = build();
  father.alive = false;
  S.money.pendingEstates = [{
    personId: father.id, estateCountry: 'egy', assetChoice: 'sell', status: 'pending',
    settlement: {
      ok: true, estate: { total: 1000, debts: 0, parts: [], country: 'egy' },
      charity: 0, estateTax: 0, disposition: 0, companies: [],
      lines: [{ id: 'player', name: S.player.firstName, relation: 'son', fraction: 1, amount: 1000 }]
    }
  }];
  const cash0 = S.money.cash;
  assert.equal(tickPendingEstates(S), 1, 'an old entry with no due date pays now');
  assert.equal(S.money.cash - cash0, 1000);
  assert.equal(tickPendingEstates(S), 0, 'and never pays twice');
  assert.equal(S.money.cash - cash0, 1000);
}
{
  const { S, father } = build();
  father.alive = false;
  S.money.pendingEstates = [{ personId: father.id, estateCountry: 'egy', dueYear: 2024, dueMonth: 6, settlement: {} }];
  assert.equal(tickPendingEstates(S), 0, 'a damaged estate record does not crash probate');
  assert.equal(S.money.pendingEstates.length, 1, 'the damaged record is kept on file');
  assert.equal(S.money.pendingEstates[0].status, 'blocked');
  assert.ok(S.journal.some(j => j.text === 'Probate on an estate could not be paid: the record is incomplete in this save. It is kept on file, not dropped.'),
    'the blocked probate sentence is journalled whole');
}

/* 10. An old estate record with companies but no company list still
   transfers them in the law shares, with no second charge. */
{
  const { S, father, mother, sister } = build();
  mother.alive = false; delete S.familyFortune;
  father.ownedBusinesses = [{ id: 'co9', name: 'Father Trading', typeId: 'kiosk', country: 'egy', figuresCurrency: 'egy', capitalInvested: 900000, equityOwned: 90, debtLocal: 0, staff: [], monthlyRev: 10000, monthlyCost: 1000, lastPL: { net: 0 }, history: [] }];
  handleNpcDeath(S, father);
  delete father.estateRecord.companies;
  S.month = 8; tickPendingEstates(S);
  const biz = S.career.businesses.find(b => b.id === 'co9');
  assert.ok(biz, 'the company transfers at probate on an old record');
  assert.equal(biz.equityOwned, 60);
  assert.deepEqual(biz.familyCoOwners, [{ personId: sister.id, equityPercent: 30 }]);
  assert.equal(father.ownedBusinesses.length, 0, 'the company leaves the dead record');
  assert.ok(S.journal.some(j => j.text === `Probate finished on ${father.fullName}\u2019s estate. 60% of Father Trading passed to ${S.player.firstName}.`),
    'the old-record company transfer is journalled whole');
}

console.log('gaps2-settlement: all checks passed');
