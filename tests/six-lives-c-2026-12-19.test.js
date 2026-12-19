import assert from 'node:assert/strict';
/* Slice C (six-lives playtest 2026-12-19): family / estate / death.
   Four-lives C already fixed role-spouse wife omission, ex-spouse listing,
   agreement child count with support ended, fiancé label, NPC health 0;
   this file pins the remaining variants. Whole sentences where read. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson, computeNetWorthLocal } = await import('../src/core/schema.js');
const { estateValue, estateSettlement, heirsOf } = await import('../src/systems/estateShares.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const { legacyScoreFor, legacyScoreReasons, triggerPlayerDeath } = await import('../src/systems/healthDirectorEngine.js');
const { relationLabelText } = await import('../src/systems/soulEngine.js');
const { getCurrentChapter } = await import('../src/systems/storyLibrary.js');
const { parentsHousehold, askPreview } = await import('../src/systems/familyFortune.js');
const { cappedParentSavings } = await import('../src/systems/educationFunding.js');
const { correctFamilyName } = await import('../src/systems/familyName.js');
const { renderPeopleTabHtml, renderHudHtml, renderNavTabsHtml, renderFinanceTabHtml, renderLegacyScreenHtml } = await import('../src/ui/views.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* 1. Estate reconciles with net worth; Agami home named; pension out;
      negative estate, charity 33% willed but nothing to take. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 41, country: 'egy', birthYear: 1950 }));
  S.year = 2026; S.month = 6; S.player.age = 76; S.player.gender = 'm';
  S.money.cash = 100000; S.money.savings = 0; S.money.loans = [{ id: 'l1', balance: 3500000 }];
  S.housing.properties = [{ id: 'agami1', name: 'Agami Apartment', city: 'Alexandria', country: 'egy', rooms: 3, nativeValue: 900000 }];
  S.career.market = { pension: { pot: 200000 } };
  const wife = createPerson(S, { firstName: 'Alina', gender: 'f', role: 'partner', birthYear: 1955 });
  wife.maritalStatus = 'married'; delete wife.alive;
  S.people[wife.id] = wife; S.relations.spouseIds = []; S.relations.partnerId = wife.id;
  const elena = createPerson(S, { firstName: 'Elena', gender: 'f', role: 'daughter', birthYear: 1980 });
  elena.parentIds = ['player', wife.id]; delete elena.alive;
  S.people[elena.id] = elena; S.relations.childIds = [];
  const heirs = heirsOf(S, 'player');
  assert.ok(heirs.spouses.some(x => x.id === wife.id), 'wife Alina (partner role, married) is an heir');
  assert.ok(heirs.children.some(x => x.id === elena.id), 'daughter Elena is an heir');
  const ev = estateValue(S, 'player');
  assert.ok(ev.parts.some(p => p.label.includes('Agami Apartment') && p.amount === 900000), 'owned Agami home is a named estate part');
  assert.equal(ev.parts.reduce((n, p) => n + p.amount, 0), ev.net, 'estate parts add to the estate');
  assert.equal(ev.net, computeNetWorthLocal(S) - 200000, 'estate is net worth less the pension, nothing else');
  assert.ok(ev.net < 0 && ev.insolvent, 'negative estate reads negative');
  assert.ok(ev.gross > 0 && ev.debts > ev.gross, 'gross assets and debts are separate');
  S.willPlan = { charityPct: 33, primaryHeirId: null, draftedYear: 2020 };
  const st = estateSettlement(S, 'player');
  assert.equal(st.charity, 0, 'charity takes nothing from an insolvent estate');
  assert.equal(st.charityWilledPct, 33);
  assert.ok(st.charityNote.includes('The will leaves 33% to charity, but the debts are larger than the estate'), st.charityNote);
  const rec = buildPlayerEstateRecord(S);
  assert.equal(rec.settlement.estate.total, ev.net, 'death record estate equals estate value');
  assert.ok(rec.settlement.charityNote.includes('33% to charity'), 'death record says why charity is zero');
  assert.ok(rec.settlement.lines.some(l => l.id === wife.id), 'wife on the death lines');
  assert.ok(rec.settlement.lines.some(l => l.id === elena.id), 'Elena on the death lines');
  S.gameOver = true; S.player.alive = false; S.player.deathCause = 'natural causes';
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(!page.includes('0.00%'), 'no heir reads 0.00%');
  assert.ok(page.includes('no share: the debts are larger than the estate'), page.slice(0, 600));
  assert.ok(page.includes('The will leaves 33% to charity'), 'charity sentence on the last page');
  /* Legacy: 4 goals at -3.4M-ish net worth is not 78. */
  const score = legacyScoreFor(S, 4);
  assert.ok(score < 60, `legacy with huge debt is ${score}, not near 78`);
  assert.ok(legacyScoreReasons(S).some(r => r.points < 0 && r.text.startsWith('Debts left behind')), 'debt reason named');
}

/* 2. Partner labels, former partners, no-partner while dating. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 42, country: 'jpn', birthYear: 1980 }));
  S.year = 2026; S.month = 6; S.player.age = 46;
  const chihiro = createPerson(S, { firstName: 'Chihiro', gender: 'f', role: 'partner', birthYear: 1982 });
  chihiro.relationLabel = 'Your wife'; chihiro.maritalStatus = 'dating';
  S.people[chihiro.id] = chihiro; S.relations.partnerId = chihiro.id; S.relations.spouseIds = [];
  assert.equal(relationLabelText(S, chihiro), 'Partner', 'partner is not labelled wife before marriage');
  const chapter = getCurrentChapter(S);
  assert.ok(!chapter.beats.some(b => b.text === 'No partner right now'), 'dating life does not read No partner');
  chihiro.maritalStatus = 'married';
  assert.ok(heirsOf(S, 'player').spouses.some(x => x.id === chihiro.id), 'wife Chihiro is an heir once married');
  const ex = createPerson(S, { firstName: 'Yuki', gender: 'f', role: 'partner', birthYear: 1981 });
  ex.maritalStatus = 'divorced'; S.people[ex.id] = ex;
  const ex2 = createPerson(S, { firstName: 'Mika', gender: 'f', role: 'ex_partner', birthYear: 1983 });
  ex2.maritalStatus = 'married'; ex2.spouseIds = ['player']; S.people[ex2.id] = ex2;
  const html = plain(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html.includes('Yuki') && html.includes('Former spouse'), 'ex-spouse with stale partner role is listed');
  assert.ok(html.includes('Mika') && html.includes('Former partner'), 'former partner listed');
  assert.ok(!html.includes('Former partner · Married'), 'former partner is not labelled Married to the player');
}

/* 3. Family agreement counts children even with empty order childIds. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 43, country: 'bra', birthYear: 1970 }));
  S.year = 2026; S.month = 6; S.player.age = 56;
  const ex = createPerson(S, { firstName: 'Ana', gender: 'f', role: 'ex_spouse', birthYear: 1972 });
  S.people[ex.id] = ex;
  const kid = createPerson(S, { firstName: 'Lucas', gender: 'm', role: 'child', birthYear: 2015 });
  kid.age = 11; kid.parentIds = ['player', ex.id]; S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  S.marriage.divorceOrders = [{ id: 'o9', spouseId: ex.id, year: 2024, country: 'bra', legalFees: 0, spouseAward: 0, soldAssets: [], keptAssets: [], financialTransfers: [], custody: 'shared', childIds: [], payer: 'player', monthlySupport: 500, arrears: 0 }];
  const html = plain(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(html.includes('Shared · 1 child'), html.slice(0, 500));
  assert.ok(!html.includes('Shared · 0 children'), 'agreement does not read 0 children');
}

/* 4. Divorced parents: separate pots. Dead/absent parents do not reappear.
      Poor/middle parent savings capped. Surname correction reaches kin. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 44, country: 'tur', birthYear: 1990, familyStructure: 'divorced' }));
  S.year = 2026; S.month = 6; S.player.age = 36; S.familyTier = 'middle';
  const dad = S.people[S.relations.fatherId], mom = S.people[S.relations.motherId];
  dad.alive = true; mom.alive = true;
  dad.career.savingsLocal = 1000000; mom.career.savingsLocal = 10000;
  dad.rel = { affection: 90, trust: 90, respect: 90, resentment: 0 };
  mom.rel = { affection: 90, trust: 90, respect: 90, resentment: 0 };
  const hhMom = parentsHousehold(S, mom);
  assert.equal(hhMom.divorced, true);
  assert.deepEqual(hhMom.parents.map(p => p.id), [mom.id], 'asking mother reads only mother');
  const prevMom = askPreview(S, mom), prevDad = askPreview(S, dad);
  assert.ok(prevMom.capacity < prevDad.capacity, 'separate pots give separate capacities');
  const poor = { career: { monthlyIncomeNative: 10000, savingsLocal: 0 } };
  S.familyTier = 'struggling';
  assert.equal(cappedParentSavings(S, poor, 99999999), 60000, 'poor parent savings capped at six months of pay');
  S.familyTier = 'middle';
  assert.equal(cappedParentSavings(S, poor, 99999999), 360000, 'middle parent savings capped at three years of pay');
  /* surname */
  const old = S.player.familyName;
  dad.familyName = old; dad.fullName = `${dad.firstName} ${old}`;
  const res = correctFamilyName(S, 'Yilmaz');
  assert.equal(res.ok, true, res.msg);
  assert.equal(dad.familyName, 'Yilmaz', 'father surname follows the correction');
  assert.equal(dad.fullName, `${dad.firstName} Yilmaz`);
}
{
  const S = ensureExtendedState(createNewLifeState({ seed: 45, country: 'can', birthYear: 2000, familyStructure: 'single_mother' }));
  S.year = 2026; S.player.age = 26;
  const dad = S.people[S.relations.fatherId];
  assert.equal(dad.absent, true, 'absent father marked absent');
  const html = plain(renderPeopleTabHtml(S, { peopleSub: 'circle' }));
  assert.ok(!html.includes(dad.fullName), 'absent father does not reappear on People');
  assert.ok(!parentsHousehold(S).parents.some(p => p.id === dad.id), 'absent father is not in the household pot');
}

/* 5. Dead state: vitals 0, no badges, Finance read-only, no settles text. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 46, country: 'che', birthYear: 1930 }));
  S.year = 2026; S.month = 6; S.player.age = 96; S.money.cash = -5000;
  S.player.vitals.health = 61; S.player.vitals.happiness = 0;
  const aliveHud = plain(renderHudHtml(S));
  assert.ok(aliveHud.includes('Hard months are holding happiness down'), 'happiness 0% text matches the number');
  triggerPlayerDeath(S, 'peacefully of natural causes');
  assert.equal(S.player.vitals.health, 0);
  assert.equal(S.player.vitals.happiness, 0);
  const hud = plain(renderHudHtml(S));
  assert.ok(hud.includes('Health 0%') && hud.includes('Happiness 0%'), hud.slice(0, 400));
  assert.ok(!hud.includes('Happiness settles'), 'no settles text after death');
  const nav = renderNavTabsHtml(S, 'finance');
  assert.ok(!nav.includes('tab-badge'), 'no badges after death');
  const fin = renderFinanceTabHtml(S, { finSub: 'banks' });
  assert.ok(plain(fin).includes('This life has ended. Finance is read-only now.'), 'finance says read-only');
  const enabled = [...fin.matchAll(/<button(?![^>]*\bdisabled\b)([^>]*)>/g)]
    .filter(m => !/data-action="switch-(tab|subtab)"/.test(m[1]));
  assert.equal(enabled.length, 0, `no enabled finance controls after death: ${enabled.map(m => m[0]).join(' ')}`);
}
console.log('six-lives-c ok');
