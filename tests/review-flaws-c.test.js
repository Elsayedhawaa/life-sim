import assert from 'node:assert/strict';
/* Review slice C: four proven flaws.
   1. Two wives, no children, both parents alive (Egypt, fara'id): the
      mother takes a third of what is left after the wives' quarter
      together, not a third after one wife's half of it.
   2. Proposing again to the partner you are already engaged to charged
      the shabka and medical fee a second time and gave her the gold twice.
   3. The same enrichment club could be joined again and again in one
      month, charging every time and raising stats every time.
   4. A third marriage only ever told the first wife; the second wife
      never reacted, and the settlement choice charged two months of
      rent with no price on its label. */
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const E = await import('../src/systems/estateShares.js');
const M = await import('../src/systems/marriageFamilyEngine.js');
const { formatMoney } = await import('../src/data/countries.js');
const journalText = S => (S.journal || []).map(j => j.text).join('\n');

/* ---- 1. two wives and both parents, no children ---- */
{
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', seed: 5 }));
  S.year = 2024; S.month = 6; S.player.age = 50; S.player.gender = 'm';
  S.player.religion = 'muslim'; S.money.cash = 1200000; S.money.savings = 0;
  const mk = (role, g) => {
    const p = createPerson(S, { role, gender: g, age: 40, residenceCountry: 'egy' });
    p.religion = 'muslim'; S.people[p.id] = p; return p;
  };
  const w1 = mk('spouse', 'f'), w2 = mk('spouse', 'f');
  S.relations.spouseIds = [w1.id, w2.id];
  S.relations.childIds = []; S.relations.siblingIds = [];
  S.marriage.couples = [
    { id: 'c1', stage: 'married', partners: ['player', w1.id], money: {} },
    { id: 'c2', stage: 'married', partners: ['player', w2.id], money: {} }
  ];
  const st = E.estateSettlement(S, 'player', { pool: 1200000 });
  const by = r => st.lines.filter(l => l.relation === r);
  assert.equal(by('wife').reduce((n, l) => n + l.amount, 0), 300000,
    'the two wives share the quarter together: 300,000 of 1,200,000.');
  assert.equal(by('mother')[0].amount, 300000,
    'the mother takes a third of the 900,000 left after the wives: 300,000.');
  assert.equal(by('father')[0].amount, 600000,
    'the father takes the rest: 600,000.');
  assert.equal(E.faraidSentence(st),
    "The shares are Sharia Al-Fara'id: 1/4 together to the surviving wives, shared equally between them, the rest to the parents, a third to the mother and two thirds to the father.");
}

/* ---- 2 + 4. engagement and polygamy, one life ---- */
function engagedLife(seed = 7) {
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', seed }));
  S.year = 2024; S.month = 6; S.player.age = 30; S.money.cash = 1e7; S.housing.mode = 'rent';
  M.introducePartnerProspect(S, 'social');
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: 2024 * 12 + 1, lastTimeAt: 2024 * 12 + 6, deferrals: 0, history: [], serial: 0 };
  partner.rel.affection = 99; partner.rel.trust = 99;
  let r;
  for (let i = 0; i < 8; i++) { r = M.proposeEngagement(S, 'standard', true); if (r.ok) break; partner.proposalCooldownUntil = 0; }
  assert.equal(r.ok, true, 'the first proposal is accepted.');
  return { S, partner };
}
{
  const { S, partner } = engagedLife();
  const cash0 = S.money.cash, gold0 = partner.goldGrams21k;
  const again = M.proposeEngagement(S, 'standard', true);
  assert.equal(again.ok, false, 'proposing to your own fiancée again is refused.');
  assert.equal(again.msg, `You are already engaged to ${partner.firstName}. The shabka is presented and the terms are agreed.`);
  assert.equal(S.money.cash, cash0, 'the second proposal charges nothing.');
  assert.equal(partner.goldGrams21k, gold0, 'she does not receive the shabka twice.');
  assert.equal(journalText(S).split('Officially engaged').length - 1, 1,
    'the engagement is in the journal once.');
}

/* ---- 3. one club term a year ---- */
{
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', seed: 3 }));
  S.year = 2024; S.month = 6; S.player.age = 40; S.money.cash = 1e6;
  const ch = createPerson(S, { role: 'child', gender: 'f', age: 8, residenceCountry: 'egy' });
  ch.parentIds = ['player']; S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  const first = M.enrollChildInProgram(S, ch.id, 'club', undefined);
  assert.equal(first.ok, true, 'the first club term is joined.');
  const cash0 = S.money.cash, smarts0 = ch.vitals.smarts;
  const second = M.enrollChildInProgram(S, ch.id, 'club', undefined);
  assert.equal(second.ok, false, 'the same club again this year is refused.');
  assert.equal(second.msg, `${ch.firstName} is already in Soccer Club this year. One term, paid once.`);
  assert.equal(S.money.cash, cash0, 'the refused term charges nothing.');
  assert.equal(ch.vitals.smarts, smarts0, 'the refused term raises no stats.');
  S.year = 2025;
  assert.equal(M.enrollChildInProgram(S, ch.id, 'club', undefined).ok, true,
    'next year the club can be joined again.');
}

/* ---- 4. every existing wife learns of the next marriage ---- */
{
  const { S, partner } = engagedLife(11);
  S.marriage.couples[0].engagementStartedAt = { year: 2024, month: 1 };
  assert.equal(M.celebrateWedding(S).ok, true, 'the first wedding happens.');
  const firstWife = partner;
  /* A second wife already on the record, then a third marriage. */
  const secondWife = createPerson(S, { role: 'spouse', gender: 'f', age: 28, residenceCountry: 'egy' });
  secondWife.relationLabel = 'Wife';
  secondWife.rel = { affection: 80, trust: 80, resentment: 0, memories: [], promises: [] };
  S.people[secondWife.id] = secondWife;
  S.relations.spouseIds.push(secondWife.id);
  S.marriage.couples.push({ id: 'cpl_second', stage: 'married', partners: ['player', secondWife.id], money: {} });

  M.introducePartnerProspect(S, 'social');
  const third = S.people[S.relations.partnerId];
  third.courtship = { startedAt: 2024 * 12 + 1, lastTimeAt: 2024 * 12 + 6, deferrals: 0, history: [], serial: 0 };
  third.rel.affection = 99; third.rel.trust = 99;
  let r;
  for (let i = 0; i < 8; i++) { r = M.proposeEngagement(S, 'standard', true); if (r.ok) break; third.proposalCooldownUntil = 0; }
  assert.equal(r.ok, true, 'the third engagement is accepted.');
  const couple = S.marriage.couples.find(c => c.partners.includes(third.id));
  couple.engagementStartedAt = { year: 2024, month: 1 };
  S.activeScene = null; S.sceneQueue = [];
  assert.equal(M.celebrateWedding(S).ok, true, 'the third wedding happens.');

  const scenes = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean);
  const titles = scenes.map(s => s.title);
  assert.ok(titles.includes(`${firstWife.firstName} Learns of Your Second Marriage`),
    'the first wife is told.');
  assert.ok(titles.includes(`${secondWife.firstName} Learns of Your Second Marriage`),
    'the second wife is told too; she is not silently passed over.');
  const secondScene = scenes.find(s => s.title.startsWith(secondWife.firstName));
  const settle = secondScene.choices[1];
  assert.match(settle.label, /· [\d,]+ EGP$/, 'the settlement choice prints its price.');
  const cash0 = S.money.cash;
  const printed = Number((settle.label.match(/([\d,]+) EGP/) || [])[1].replace(/,/g, ''));
  settle.effect(S);
  assert.equal(cash0 - S.money.cash, printed,
    'the settlement charges exactly the printed price, once.');
  assert.ok(journalText(S).includes(`${secondWife.firstName} remained married`),
    'her answer is in the journal as a whole sentence.');
}
console.log('review-flaws-c: all assertions passed');
