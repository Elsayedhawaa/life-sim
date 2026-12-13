/* Batch16: insurance cards grouped by property + home accidents.
   Compact tap-to-open cards with a sticky total; fire/flood/burst
   pipe/theft/storm/electrical/tenant damage by condition, country,
   era and who lives there; basic pays 70%, full 90% (after the small
   excess, via insuranceClaimFor), no cover = full bill, tenant
   damage = deposit not policy; journal, ledger, repair choice. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { propertyChargesForMonth, setPropertyInsurance, insuranceClaimFor,
  fixDamage, normalizeLandlordState, tickLandlordMonth, endTenancy,
  homeAccidentWeights, homeAccidentMonthlyChance, recordHomeAccident,
  restoreLandlordScene, HOME_COVER } from '../src/systems/propertyLandlord.js';
import { renderChargesCardHtml, renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(country = 'usa', year = 2026) {
  const S = createNewLifeState({ country, birthYear: year - 40, seed: 5, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly'; S.player.age = 40; S.age = 40;
  S.money.cash = 500000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function home(id, over = {}) {
  return { id, name: `Home ${id}`, shape: 'apartment', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, finishing: 'standard', nativeValue: 400000,
    valueInPlayerMoney: 400000, valueYear: 2026, conditionPct: 90,
    canLive: true, rentedOut: false, landlord: null, salePending: null, ...over };
}
const weight = (S, p, key) => (homeAccidentWeights(S, p).find(x => x.key === key) || {}).weight || 0;

/* 1. cards: one compact details card per property, tap opens cover
      choices, sticky total = sum of the monthly quotes, short text */
{
  const S = life();
  const a = home('a1'), b = home('b1', { name: 'Empty flat', rentedOut: true });
  S.housing.properties = [a, b];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'a1';
  setPropertyInsurance(S, 'a1', 'basic');
  const qa = propertyChargesForMonth(S, a), qb = propertyChargesForMonth(S, b);
  const html = renderChargesCardHtml(S);
  ok((html.match(/<details data-insurance-home=/g) || []).length === 2, 'one compact card per property');
  ok(html.includes('position:sticky') && html.includes('data-insurance-total'), 'sticky total summary');
  const total = qa.taxLocal + qa.premiumLocal + qb.taxLocal + qb.premiumLocal;
  ok(html.includes(`Total ${total.toLocaleString('en-US')} USD/mo`),
    `total is tax+insurance for both homes (${total}/mo)`);
  ok(html.includes('1 with no cover'), 'uninsured home counted in the summary');
  const cardA = html.slice(html.indexOf('data-insurance-home="a1"'), html.indexOf('data-insurance-home="b1"'));
  ok(cardA.indexOf('<summary') < cardA.indexOf('data-action="prop-insurance"'),
    'cover choices sit inside the tap-to-open card, not on the summary line');
  ok(cardA.includes('Basic cover') && cardA.includes('pays 70%') && cardA.includes('Full cover')
    && cardA.includes('pays 90%') && cardA.includes('No insurance'), 'all three cover choices with price and share');
  ok(!html.includes('whether you live there'), 'long paragraph cut');
  ok(renderLandlordSectionHtml(S).includes('Tax and insurance on homes you own'),
    'card still on the Real Estate landlord section');
}

/* 2. logic gates: tenant damage needs a tenant, country/era/condition
      move the odds, shops and cabins are not homes here */
{
  const S = life();
  const own = home('g1'); S.housing.properties = [own]; S.housing.currentHomeId = 'g1';
  ok(weight(S, own, 'tenant_damage') === 0, 'lived-in home: no tenant damage');
  ok(recordHomeAccident(S, own, 'tenant_damage') === null, 'tenant damage cannot be recorded without a tenant');
  const ten = home('g2', { rentedOut: true });
  normalizeLandlordState(S, ten).tenant = { personId: 'x', name: 'Tenant One', reliability: 40, monthsHere: 3, lateMonths: 0, arrearsLocal: 0 };
  ok(weight(S, ten, 'tenant_damage') > 0, 'tenanted home: tenant damage possible');
  const empty = home('g3');
  ok(weight(S, empty, 'theft') > weight(S, own, 'theft'), 'empty home: theft risk higher than lived-in');
  const bra = home('g4', { country: 'bra' }), egy = home('g5', { country: 'egy' });
  ok(weight(S, bra, 'flood') > weight(S, egy, 'flood'), 'flood follows country');
  const can = home('g6', { country: 'can' }), uae = home('g7', { country: 'uae' });
  ok(weight(S, can, 'burst_pipe') > weight(S, uae, 'burst_pipe'), 'burst pipe follows cold country');
  ok(weight(S, bra, 'storm') > weight(S, egy, 'storm'), 'storm follows country');
  const old = life('usa', 1970); const oldHome = home('g8'); old.housing.properties = [oldHome];
  ok(weight(old, oldHome, 'electrical') > weight(S, own, 'electrical'), 'electrical faults worse in an older era');
  const worn = home('g9', { conditionPct: 35 });
  ok(weight(S, worn, 'fire') > weight(S, own, 'fire'), 'poor condition: fire risk up');
  ok(homeAccidentMonthlyChance(S, worn) > homeAccidentMonthlyChance(S, own), 'poor condition: accident chance up');
  ok(recordHomeAccident(S, home('g10', { kind: 'shop', shape: 'shop' }), 'fire') === null, 'shop unit: no home accident');
  ok(recordHomeAccident(S, home('g11', { ruralCabin: true }), 'fire') === null, 'cabin keeps its own cover, no double accident');
  for (const key of ['fire', 'flood', 'burst_pipe', 'theft', 'storm', 'electrical']) {
    ok(weight(S, own, key) > 0, `${key} possible in a lived-in home`);
  }
}

/* 3. basic cover, lived-in home: incident, journal, repair choice on
      the scene, claim 70% after excess, ledger both ways */
{
  const S = life();
  const p = home('h1'); S.housing.properties = [p];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'h1';
  setPropertyInsurance(S, 'h1', 'basic');
  settleHouseholdMonth(S); /* premium paid */
  const cond0 = p.conditionPct;
  const dmg = recordHomeAccident(S, p, 'fire');
  ok(dmg && dmg.accident && dmg.status === 'open', 'fire recorded as open damage on the home');
  ok(p.conditionPct < cond0, 'condition falls');
  ok(S.journal.some(j => /Fire damage at Home h1/.test(j.text || '')), 'journal names the accident');
  const claim = insuranceClaimFor(S, p, dmg);
  const excess = Math.round(p.valueInPlayerMoney * 0.001);
  ok(claim === Math.round((dmg.costLocal - excess) * HOME_COVER.basic.paysShare),
    `basic pays 70% after excess (${claim} of ${dmg.costLocal})`);
  ok(S.activeScene && /Fire damage/.test(S.activeScene.title) && S.activeScene.choices.length === 3,
    'repair choice offered: proper, cheap, leave it');
  ok(S.activeScene.choices[0].label.includes('insurance pays'), 'proper-fix choice states the claim back');
  const saved = JSON.parse(JSON.stringify({ landlordSnapshot: S.activeScene.landlordSnapshot }));
  ok(restoreLandlordScene(S, saved), 'accident scene restores after a reload, tenant or not');
  const cash0 = S.money.cash;
  S.activeScene.choices[0].effect(S);
  ok(dmg.status === 'fixed' && S.money.cash === cash0 - dmg.costLocal + claim,
    'proper fix: full bill out, claim back');
  ok(S.ledger.some(e => /Repair: Fire damage/.test(e.label || '') && e.delta === -dmg.costLocal), 'repair on the ledger');
  ok(S.ledger.some(e => /Insurance paid toward repair: Fire damage/.test(e.label || '') && e.delta === claim),
    'claim on the ledger');
  ok(p.insurance.claims.length === 1 && p.insurance.claims[0].paidLocal === claim, 'claim on the home record');
}

/* 4. full cover pays 90%; no cover pays the full bill alone */
{
  const S = life();
  const p = home('h2'); S.housing.properties = [p]; S.housing.currentHomeId = 'h2';
  setPropertyInsurance(S, 'h2', 'full');
  const dmg = recordHomeAccident(S, p, 'flood');
  const claim = insuranceClaimFor(S, p, dmg);
  const excess = Math.round(p.valueInPlayerMoney * 0.0005);
  ok(claim === Math.round((dmg.costLocal - excess) * HOME_COVER.full.paysShare),
    `full pays 90% after excess (${claim} of ${dmg.costLocal})`);
  const cash0 = S.money.cash;
  ok(fixDamage(S, 'h2', dmg.id, 'full').ok && S.money.cash === cash0 - dmg.costLocal + claim,
    'full-cover repair settles bill minus claim');

  const N = life();
  const np = home('h3'); N.housing.properties = [np]; N.housing.currentHomeId = 'h3';
  const nd = recordHomeAccident(N, np, 'storm');
  ok(insuranceClaimFor(N, np, nd) === 0, 'no cover: insurer pays nothing');
  ok(N.journal.some(j => /Storm damage at Home h3/.test(j.text || '') && /your bill in full/.test(j.text || '')),
    'journal says the bill is yours in full');
  const ncash = N.money.cash;
  ok(fixDamage(N, 'h3', nd.id, 'full').ok && N.money.cash === ncash - nd.costLocal,
    'no cover: full bill charged, nothing back');
  ok(!N.ledger.some(e => /Insurance paid/.test(e.label || '')), 'no insurance ledger line without cover');
}

/* 5. tenant damage: deposit, not policy, even on full cover */
{
  const S = life();
  const p = home('h4', { rentedOut: true }); S.housing.properties = [p];
  setPropertyInsurance(S, 'h4', 'full');
  const L = normalizeLandlordState(S, p);
  L.tenant = { personId: 'x', name: 'Tenant One', jobTitle: 'Teacher', employer: 'School',
    reliability: 40, relationship: 60, monthsHere: 3, lateMonths: 0, arrearsLocal: 0 };
  L.deposit = { months: 2, amountLocal: 20000, held: true, returnedLocal: 0, keptLocal: 0 };
  const dmg = recordHomeAccident(S, p, 'tenant_damage');
  ok(dmg && dmg.tenantCaused, 'tenant damage recorded against the tenant');
  ok(insuranceClaimFor(S, p, dmg) === 0, 'full cover does not pay tenant damage');
  ok(S.journal.some(j => /comes from the deposit, not insurance/.test(j.text || '')), 'journal says deposit, not insurance');
  const end = endTenancy(S, p, 'left');
  ok(end.ok && L.depositSettlement && L.depositSettlement.totalLocal === Math.min(dmg.costLocal, 20000),
    'deposit settlement carries the tenant damage');
  ok(!S.ledger.some(e => /Insurance paid/.test(e.label || '')), 'policy never paid it');
}

/* 6. the monthly tick itself: a lived-in home and an empty home can
      both be hit (the old damage roll only ran for tenanted homes) */
for (const mode of ['lived-in', 'empty']) {
  const S = life();
  const p = home('t1'); S.housing.properties = [p];
  if (mode === 'lived-in') { S.housing.mode = 'owned'; S.housing.currentHomeId = 't1'; p.ownerOccupied = true; }
  let hit = null;
  for (let i = 0; i < 600 && !hit; i += 1) {
    S.month = (i % 12) + 1; S.year = 2026 + Math.floor(i / 12);
    p.conditionPct = 45; /* worn home: the risk the player can see */
    tickLandlordMonth(S, p);
    hit = (p.landlord.damage || []).find(d => d.accident && d.status === 'open') || null;
  }
  ok(hit, `${mode} home hit by an accident in the monthly tick (${hit && hit.label})`);
  ok(S.journal.some(j => (j.text || '').includes(hit.label)), `${mode}: accident in the journal`);
  ok(homeAccidentMonthlyChance(S, p) === 0, `${mode}: no second accident while one is open`);
}

console.log('batch16-insurance-accidents: all ok');
