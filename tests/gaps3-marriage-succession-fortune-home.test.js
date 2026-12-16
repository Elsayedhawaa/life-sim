import assert from 'node:assert/strict';
/* Gaps3 slice C: a partner with no dating record cannot skip the
   wait or their own answer; a non-sibling owner is asked at the
   succession talk like anyone else; and the fortune home at probate
   is a keep, buy-out or sell choice whose printed figures are the
   figures paid, with a sensible default when nobody chooses. */
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const M = await import('../src/systems/marriageFamilyEngine.js');
const F = await import('../src/systems/familyFortune.js');
const { buildBereavementScene } = await import('../src/systems/soulEngine.js');
const { formatMoney } = await import('../src/data/countries.js');
const journalText = S => (S.journal || []).map(j => j.text).join('\n');

/* ---- 1. marriage: no dating record, no bypass ---- */
function partnerState(seed = 5) {
  const S = ensureExtendedState(createNewLifeState({ country: 'usa', seed }));
  S.year = 2024; S.month = 6; S.player.age = 30; S.money.cash = 1e7;
  M.introducePartnerProspect(S, 'social');
  const partner = S.people[S.relations.partnerId];
  delete partner.courtship; /* the old-save shape: no dating record at all */
  S.marriage.couples = [];
  partner.rel.memories = [];
  return { S, partner };
}
{
  const { S, partner } = partnerState();
  partner.rel.affection = 5; partner.rel.trust = 5;
  const res = M.proposeEngagement(S, 'standard', true);
  assert.equal(res.ok, false, 'a partner with no dating record is not engaged on the spot');
  assert.equal(res.msg, `You have only been seeing ${partner.firstName} for 0 months. Give it at least 3 months before proposing.`);
  assert.equal(partner.courtship.startedAt, 2024 * 12 + 6, 'the clock starts today and is written down');
  assert.equal(S.marriage.couples.length, 0, 'no couple record was advanced');
}
{
  /* After the wait, the partner still has their say: a cold partner
     can say not yet, and the cooldown is set. */
  let refused = null;
  for (let seed = 1; seed < 60 && !refused; seed++) {
    const { S, partner } = partnerState(seed);
    partner.rel.affection = 5; partner.rel.trust = 5;
    partner.courtship = { startedAt: 2024 * 12 + 1, lastTimeAt: 2024 * 12 + 6, deferrals: 0, history: [], serial: 0 };
    const res = M.proposeEngagement(S, 'standard', true);
    if (!res.ok) refused = { S, partner, res };
  }
  assert.ok(refused, 'a cold partner refuses after the wait');
  assert.equal(refused.res.msg, `${refused.partner.firstName} said not yet. Spend time together and ask again in a few months.`);
  assert.equal(refused.partner.proposalCooldownUntil, 2024 * 12 + 9, 'asking again waits three months');
  assert.ok(journalText(refused.S).includes(`You proposed to ${refused.partner.firstName}. ${refused.partner.gender === 'f' ? 'She' : 'He'} said not yet, and asked for more time together first.`), 'the refusal is in the journal as a whole sentence');
}
{
  /* Grandfathered: an old save whose memories show six months
     together is not made to wait again, and a warm partner agrees. */
  let engaged = null;
  for (let seed = 1; seed < 60 && !engaged; seed++) {
    const { S, partner } = partnerState(seed);
    partner.rel.affection = 95; partner.rel.trust = 95;
    partner.rel.memories = [{ id: 'm1', year: 2023, month: 12, kind: 'visited', summary: 'Time together.', weight: 1 }];
    const res = M.proposeEngagement(S, 'standard', true);
    if (res.ok) engaged = { S, partner, res };
  }
  assert.ok(engaged, 'a warm partner with six months of memories can be proposed to');
  assert.equal(engaged.partner.courtship.startedAt, 2023 * 12 + 12, 'the clock is read from the oldest memory, not reset');
  assert.equal(engaged.S.marriage.couples[0].stage, 'engaged', 'the engagement happens');
}

/* ---- 2. succession talk: the non-sibling owner is asked ---- */
function fortuneState(mood) {
  const S = ensureExtendedState(createNewLifeState({ country: 'usa', seed: 5 }));
  S.year = 2024; S.month = 6; S.player.age = 50; S.money.cash = 1e9;
  S.activeScene = null; S.sceneQueue = [];
  const heir = createPerson(S, { role: 'uncle', gender: 'm', age: 70, residenceCountry: 'usa' });
  heir.rel = { affection: mood, trust: mood, resentment: mood > 50 ? 0 : 90 };
  heir.career = heir.career || {}; heir.career.savingsLocal = 0;
  S.people[heir.id] = heir;
  S.familyFortune = { schemaVersion: 1, tier: 'wealthy', inherited: true, fundLocal: 0, otherLocal: 0,
    companyLocal: 1000000, company: { name: 'Family Co' }, netWorthLocal: 1000000, grants: [],
    trust: { fundedLocal: 0, releasedTotal: 0, released: {}, payouts: [] },
    own: { parents: 0, heirs: 40, pool: 0, player: 60, siblings: {}, heirStakes: { [heir.id]: 40 } },
    successionTalk: { year: 2024 } };
  return { S, heir };
}
{
  const { S, heir } = fortuneState(5);
  const scene = F.buildSuccessionScene(S);
  assert.equal(scene.text, `With your parents gone, Family Co belongs to you and ${heir.fullName}: you hold 60%, worth about ${formatMoney(600000, 'usa')}, and ${heir.fullName} holds 40%, worth about ${formatMoney(400000, 'usa')} by the inheritance law. You sit down together to decide what comes next. Keeping it as it is changes nothing. Leading it alone means buying them out, about ${formatMoney(400000, 'usa')} in cash if everyone agrees. Selling it and splitting the money costs 4% in fees and needs every one of you to agree.`);
  assert.equal(scene.choices[1].label, `Offer to buy the other owners out (${formatMoney(400000, 'usa')})`, 'the buy-out label prices the heir stake too');
  assert.equal(F.buyoutCost(S), 400000, 'the buy-out cost is the heir stake value');
  const r = F.resolveSuccessionTalk(S, 'sell');
  assert.equal(r.sold, false, 'a cold non-sibling owner can refuse the sale');
  assert.equal(S.familyFortune.companyLocal, 1000000, 'the company is untouched');
  assert.equal(heir.career.savingsLocal, 0, 'the heir was not paid for a sale they refused');
  assert.ok(journalText(S).includes(`You proposed selling Family Co. ${heir.fullName} would not agree, so it stays in the family. It cost a little warmth.`), 'the refusal names the owner in a whole sentence');
}
{
  const { S, heir } = fortuneState(90);
  const cash0 = S.money.cash;
  const r = F.resolveSuccessionTalk(S, 'lead');
  assert.equal(r.bought, 1, 'a willing non-sibling owner can be bought out');
  assert.equal(r.paid, 400000, 'the heir is paid their stake value');
  assert.equal(cash0 - S.money.cash, 400000, 'the cash paid is the printed buy-out cost');
  assert.equal(heir.career.savingsLocal, 400000, 'the money reaches the heir');
  assert.equal(S.familyFortune.own.player, 100, 'the player holds the whole company');
  assert.equal(S.familyFortune.own.heirs, 0, 'no heir stake is left behind');
  assert.ok(journalText(S).includes(`You bought out 1 other owner for ${formatMoney(400000, 'usa')}. You now hold 100% of Family Co and lead it.`), 'the buy-out is journalled in a whole sentence');
}
{
  const { S, heir } = fortuneState(90);
  const r = F.resolveSuccessionTalk(S, 'sell');
  assert.equal(r.sold, true, 'a willing non-sibling owner agrees to the sale');
  assert.equal(heir.career.savingsLocal, Math.round(1000000 * 0.96 * 0.4), 'the heir gets their share of the net sale');
}
{
  const { S } = fortuneState(90);
  assert.equal(F.deliverSuccessionTalk(S, S.familyFortune), true, 'the talk happens even with no sibling at all');
  assert.ok(S.activeScene?.key === 'family_succession' || (S.sceneQueue || []).some(x => x?.key === 'family_succession'), 'the talk scene is queued');
}

/* ---- 3. fortune home: keep, buy out or sell at probate ---- */
function homeState({ livingThere = true, age = 40, cash = 100000, withSister = true, fund = 1000000, other = 3000000 } = {}) {
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', seed: 77, religion: 'muslim' }));
  S.year = 2024; S.month = 6; S.player.age = age; S.player.gender = 'm'; S.player.religion = 'muslim';
  S.money.cash = cash; S.housing.mode = livingThere ? 'parents' : 'rent';
  S.activeScene = null; S.sceneQueue = [];
  const father = S.people[S.relations.fatherId], mother = S.people[S.relations.motherId];
  for (const p of [father, mother]) {
    p.religion = 'muslim'; p.residenceCountry = 'egy';
    p.career = p.career || {}; p.career.savingsLocal = 0;
    delete p.fortuneHoldLocal; p.assets = undefined;
  }
  mother.alive = false;
  father.assets = { home: { id: 'x', kind: 'villa', tier: 'luxury', price: 2000000, country: 'egy', year: 2024, estate: true } };
  let sister = null;
  if (withSister) {
    sister = createPerson(S, { role: 'sibling', gender: 'f', age: 35, religion: 'muslim', residenceCountry: 'egy' });
    sister.career.savingsLocal = 0; S.people[sister.id] = sister; S.relations.siblingIds = [sister.id];
  } else S.relations.siblingIds = [];
  S.familyFortune = { schemaVersion: 1, tier: 'wealthy', inherited: false, fundLocal: fund, otherLocal: other,
    companyLocal: 0, company: null, netWorthLocal: fund + other, grants: [],
    trust: { fundedLocal: 0, releasedTotal: 0, released: {}, payouts: [] },
    own: { parents: 0, heirs: 0, pool: 0, player: 0, siblings: {} } };
  father.alive = false;
  const frozen = F.freezeSuccession(S, { deceasedId: father.id, dueYear: 2024, dueMonth: 8 });
  return { S, father, sister, frozen };
}
{
  /* Default: living there keeps it with the other heirs, paid as printed. */
  const { S, sister, frozen } = homeState();
  assert.equal(frozen.home.value, 2000000, 'the home value is frozen with the shares');
  assert.equal(frozen.home.defaultChoice, 'keep', 'living in the home makes keep the default');
  assert.equal(frozen.home.sellCash, frozen.playerCash, 'the sell figure is the share cash already printed');
  const cash0 = S.money.cash;
  F.payFrozenSuccession(S, frozen);
  assert.equal(S.money.cash - cash0, frozen.home.keepCashPlayer, 'the cash paid is the printed keep figure');
  assert.equal(sister.career.savingsLocal, frozen.home.keepCash[sister.id], 'the sister is paid her printed keep figure');
  const prop = S.housing.properties.find(x => x.id === 'prop_inherited_fortune_home');
  assert.ok(prop, 'the kept home is a real property record');
  assert.equal(prop.coOwners.length, 1, 'the sister is named as a co-owner');
  assert.equal(prop.coOwners[0].personId, sister.id, 'the co-owner is the sister');
  assert.equal(S.housing.mode, 'owned', 'the player still lives in the home, now as an owner');
  assert.ok(journalText(S).includes(`You kept the family home, the luxury villa, worth ${formatMoney(2000000, 'egy')}, with the other heirs. Your share is ${prop.ownershipSharePct}%.`), 'keeping the home is journalled in a whole sentence');
}
{
  /* Chosen sell: the printed sell figure is paid and the player rents. */
  const { S, sister, frozen } = homeState();
  S.money.pendingEstates = [{ personId: 'x', settlement: { fortune: JSON.parse(JSON.stringify(frozen)) } }];
  const scene = F.buildFortuneHomeScene(S);
  assert.ok(scene, 'the choice scene is built');
  assert.equal(scene.choices[2].label, `Sell it and split the money · your cash ${formatMoney(frozen.home.sellCash, 'egy')}`, 'the sell label prints the frozen figure');
  scene.choices[2].effect(S);
  assert.equal(frozen.home.choice, 'sell', 'the choice is written on the frozen record');
  assert.equal(S.money.pendingEstates[0].settlement.fortune.home.choice, 'sell', 'the choice is written on the probate copy too');
  const cash0 = S.money.cash;
  F.payFrozenSuccession(S, S.money.pendingEstates[0].settlement.fortune);
  assert.equal(S.money.cash - cash0, frozen.home.sellCash, 'the cash paid is the printed sell figure');
  assert.equal(S.housing.mode, 'rent', 'a sold home means renting from now');
  assert.ok(!S.housing.properties?.some(x => x.id === 'prop_inherited_fortune_home'), 'no property record for a sold home');
  assert.ok(sister.career.savingsLocal > 0, 'the sister got her share of the sale money');
}
{
  /* Buy-out needs the cash on top of the share, then the home is yours alone. */
  const { S, sister, frozen } = homeState({ cash: 5000000 });
  /* Make the buy-out cost real money: shrink the fund so the share
     alone does not cover the home. */
  assert.equal(F.chooseFortuneHome(S, 'buyout').ok, true, 'a funded buy-out is accepted');
  const cash0 = S.money.cash;
  F.payFrozenSuccession(S, frozen);
  assert.equal(S.money.cash - cash0, frozen.home.buyoutCashPlayer, 'the cash paid is the printed buy-out figure');
  const prop = S.housing.properties.find(x => x.id === 'prop_inherited_fortune_home');
  assert.equal(prop.ownershipSharePct, 100, 'the bought-out home is yours alone');
  assert.equal(prop.coOwners.length, 0, 'no co-owners after a buy-out');
  assert.ok(journalText(S).includes(`You bought the other heirs out of the family home, the luxury villa, worth ${formatMoney(2000000, 'egy')}. It is yours alone now.`), 'the buy-out is journalled in a whole sentence');
  assert.ok(sister.career.savingsLocal > 0, 'the sister was paid her full share');
}
{
  /* A buy-out the share does not cover needs real cash, and says so. */
  const { S, frozen } = homeState({ fund: 0, other: 2100000, cash: 100000 });
  assert.ok(frozen.home.buyoutPay > 100000, 'the buy-out needs money on top of the share');
  const scene = F.buildFortuneHomeScene(S);
  assert.equal(scene.choices[1].available(), false, 'the buy-out is locked without the cash');
  assert.equal(scene.choices[1].lockReason(), `You need ${formatMoney(frozen.home.buyoutPay, 'egy')} in cash to buy the other heirs out.`, 'the lock names the amount in a whole sentence');
  assert.equal(F.chooseFortuneHome(S, 'buyout'), null, 'an unaffordable buy-out is refused');
  S.money.cash = frozen.home.buyoutPay;
  assert.equal(F.chooseFortuneHome(S, 'buyout').ok, true, 'with the cash, the buy-out is accepted');
  const cash0 = S.money.cash;
  F.payFrozenSuccession(S, frozen);
  assert.equal(S.money.cash - cash0, frozen.home.buyoutCashPlayer, 'the cash paid is the printed buy-out figure');
}
{
  /* Default sell when the player does not live there; a child is not asked. */
  const a = homeState({ livingThere: false });
  assert.equal(a.frozen.home.defaultChoice, 'sell', 'not living there makes sell the default');
  const b = homeState({ age: 15 });
  assert.equal(b.frozen.home.defaultChoice, 'sell', 'a child sells by default');
  assert.equal(F.buildFortuneHomeScene(b.S), null, 'a child is not asked to choose');
  assert.equal(F.chooseFortuneHome(b.S, 'keep'), null, 'a child cannot choose keep');
  const c = homeState({ withSister: false });
  assert.equal(c.frozen.home.defaultChoice, 'keep', 'a sole heir keeps the home');
  assert.equal(F.buildFortuneHomeScene(c.S), null, 'a sole heir has nothing to decide');
  const cash0 = c.S.money.cash;
  F.payFrozenSuccession(c.S, c.frozen);
  assert.equal(c.S.money.cash - cash0, c.frozen.home.keepCashPlayer, 'the sole heir is paid the printed keep figure');
  assert.ok(c.S.housing.properties.some(x => x.id === 'prop_inherited_fortune_home'), 'the sole heir holds the home');
}
{
  /* The estate card prints the choice and its figures. */
  const { S, father, frozen } = homeState();
  const scene = buildBereavementScene(S, {
    personId: father.id, year: 2024, month: 6, estateBeat: true,
    funeralShare: 0, funeralCountry: 'egy', country: 'egy', estateCountry: 'egy',
    settlement: { ok: true, lawLabel: "Sharia Al-Fara'id shares", lines: [], estate: { total: 0, wholeTotal: 0, parts: [], country: 'egy' }, dueYear: 2024, dueMonth: 8 },
    fortuneSuccession: frozen, dueYear: 2024, dueMonth: 8, probateMonths: 2
  });
  assert.ok(scene.text.includes(`Inside the fortune, the family home, the luxury villa is worth ${formatMoney(2000000, 'egy')}. Keep it with the other heirs and your cash from the fortune is ${formatMoney(frozen.home.keepCashPlayer, 'egy')}.`), 'the card prints the keep figure');
  assert.ok(scene.text.includes('If you do not choose, you keep it with the other heirs, because you live there.'), 'the card prints the default');
  assert.equal(scene.choices.length, 3, 'the card carries the three choices');
  assert.equal(scene.choices[0].label, `Keep it with the other heirs · your cash ${formatMoney(frozen.home.keepCashPlayer, 'egy')}`, 'the keep label prints the frozen figure');
}
console.log('gaps3 marriage, succession consent and fortune home: pass');
