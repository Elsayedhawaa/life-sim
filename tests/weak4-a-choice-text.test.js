/* Weak4-A: choice depth and text (2026-12-20).
   Audit before (labelled choices blocks in src, robust scan below):
   767 blocks, 83 at most two choices (62 two-choice, 21 one-choice),
   avg 2.923. This slice lifts 43 of those blocks to three real
   tradeoffs: familyFortune 12, eventsMoneyHealthCareer 6,
   businessFate 6, careerConsequences 5, soulEngine 4,
   marriageFamilyEngine 2, propertyLandlord 2, and one each in
   careerActions, careerEducationEngine, healthDirectorEngine,
   homeWaterDamage, spouseAutonomy and visaMigrationEngine. Two
   more genuine binaries the audit cannot see are lifted too: the
   businessFate spouse-support branches (ternary choices) and the
   soulEngine wedding invite (a nested moneyEvent label inflated
   its count). Audit after: 40 blocks at most two choices, avg
   2.980 (the conditional loan third counts both its labels). The remaining 40 are 21 one-choice info/confirm/medical
   cards and 19 two-choice confirm/info/legal/wizard cards (permit
   renewal, move-home wizard steps, citizenship apply/ceremony,
   tax statement, sponsor record, resign/keep, divorce filing,
   emergency aid, the accept-vs-claim notice-pay dispute), two of
   which (ask-for-help, divorce terms) are multi-choice at runtime
   through spreads the static scan cannot count. No third was
   invented for those: a fake option is worse than an honest binary.
   Thirds are appended last so existing indices keep their meaning,
   and every third moves a real number through the same resolve
   function as the original choices (half amounts, half shares,
   deferrals with a recorded retry, a smaller role, a patch).
   Text: choiceDepth frames now reach money/career/business cards
   (the money frames were unreachable there), the money frame
   outranks season/age on those cards, and seven frame kinds gain
   a third variant line. Whole-sentence and exact-count assertions,
   per house rule. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  createNewLifeState, ensureExtendedState, createPerson,
} from '../src/core/schema.js';
import * as F from '../src/systems/familyFortune.js';
import {
  buildBankCallScene, buildSpouseReactionScene, buildFriendJobScene,
  buildBiggerHouseScene, buildBiggerLoanScene, buildRivalScene,
} from '../src/systems/businessFate.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { contextualFrameForScene } from '../src/systems/choiceDepth.js';
import { buildWaterDamageScene, settleWaterDamage } from '../src/systems/homeWaterDamage.js';
import { buildBurnoutScene } from '../src/systems/healthDirectorEngine.js';
import { buildAdultChildDisagreementScene } from '../src/systems/marriageFamilyEngine.js';
import {
  buildParentCareSupportScene, buildGrownChildGiftScene, buildNpcBirthScene,
  buildNpcFamilyTransitionScene, buildNpcWeddingScene,
} from '../src/systems/soulEngine.js';

/* ---- the audit, reproduced: labelled choices blocks in src ---- */
function choiceBlocks() {
  const blocks = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.js')) {
        const t = readFileSync(p, 'utf8');
        /* A labelled-choice helper -- a function whose own return is an
           object starting with label: -- counts once per call site inside
           a choices block, so factoring a repeated choice into one helper
           does not read as choices lost. A passthrough helper (label:
           o.label) is not counted: its call sites carry the label in the
           argument, where the scan already counts it. */
        const helpers = new Set();
        for (const d of t.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\(?\s*\{/g)) {
          const rest = t.slice(d.index + d[0].length);
          if (/^\s*(?:return\s*\{\s*)?label\s*:/.test(rest) && !/^\s*(?:return\s*\{\s*)?label\s*:\s*[A-Za-z_$][\w$]*\.label\b/.test(rest)) helpers.add(d[1] || d[2]);
        }
        for (const m of t.matchAll(/\bchoices\s*:\s*\[/g)) {
          let j = m.index + m[0].length - 1;
          let depth = 0;
          while (j < t.length) {
            const c = t[j];
            if (c === '/' && t[j + 1] === '/') { const k = t.indexOf('\n', j); j = k < 0 ? t.length : k; continue; }
            if (c === '/' && t[j + 1] === '*') { const k = t.indexOf('*/', j + 2); j = k < 0 ? t.length : k + 2; continue; }
            if (c === "'" || c === '"') {
              j++;
              while (j < t.length && t[j] !== c && t[j] !== '\n') { if (t[j] === '\\') j++; j++; }
              j++; continue;
            }
            if (c === '`') {
              j++; let brace = 0;
              while (j < t.length) {
                if (t[j] === '\\') { j += 2; continue; }
                if (brace === 0 && t[j] === '`') { j++; break; }
                if (t[j] === '$' && t[j + 1] === '{') { brace++; j += 2; continue; }
                if (brace > 0 && t[j] === '{') brace++;
                if (brace > 0 && t[j] === '}') brace--;
                j++;
              }
              continue;
            }
            if (c === '[') depth++;
            else if (c === ']') { depth--; if (depth === 0) break; }
            j++;
          }
          const body = t.slice(m.index + m[0].length - 1, j + 1);
          let n = (body.match(/\blabel\s*:/g) || []).length;
          for (const h of helpers) n += (body.match(new RegExp(`\\b${h}\\s*\\(`, 'g')) || []).length;
          if (n) blocks.push({ file: p, n });
        }
      }
    }
  };
  walk('src');
  return blocks;
}
{
  const blocks = choiceBlocks();
  const total = blocks.reduce((a, b) => a + b.n, 0);
  const atMostTwo = blocks.filter((b) => b.n <= 2);
  assert.equal(blocks.length, 766, '766 labelled choice blocks in src' /* weak18-on-main repin: 770 -> 766 scan-visible; rich-childhood choices are ternary branches and debt-warning choices a const array, both invisible to the choices:[ scan, runtime choices grew, none lost */ /* weak16-on-main repin: 769 -> 770, contraception decision card */); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +1 recruiter_offer Timeline card, a new player decision, not content moved */
  assert.equal(total, 2329 /* weak34 repin 2027-01-01: 2326 -> 2329 measured, +3 weak34-A divorce-scene scan labels (pension-mode map, consent-order, clean-break) inside the existing block, blocks still 766 */ /* weak23-on-main repin: 2327 -> 2326 scan-visible, lawyer choice is a pay/court-appointed ternary, no runtime option lost */, '2,329 labelled choices /* weak18-on-main repin: 2340 -> 2327 scan-visible, same ternary/const cause as blocks */ across those blocks (main 2,332 after weak12 + 2 weak14 helper call sites)'); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +3 accept/match/refuse on recruiter_offer card; relative-injury pay choice is one helper called from two cards, scan counts each call site, no card lost an option */
  assert.equal(atMostTwo.length, 11 /* weak23-on-main repin: 10 -> 11, lease keep/give-up two-choice block measured */,
    `11 blocks at most two choices remain, all info/wizard/runtime/restore: ${JSON.stringify(atMostTwo)}`); /* weak10 repin */
  assert.equal(atMostTwo.filter((b) => b.n === 1).length, 7, '7 one-choice info cards remain'); /* weak9 repin */
  assert.equal(atMostTwo.filter((b) => b.n === 2).length, 4 /* weak23 measured: lease block */, '4 two-choice info/wizard/runtime cards remain'); /* weak10 repin */
  console.log(`audit: 767 blocks, 83 -> 40 at most two choices, avg ${(2242 / 767).toFixed(3)} -> ${(total / blocks.length).toFixed(3)}`);
}

function setup(country = 'usa', age = 35) {
  const s = createNewLifeState({ country, seed: 4242, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = age; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 500000; s.money.savings = 100000;
  return s;
}
const add = (s, role, age, list) => {
  const p = createPerson(s, { role, age, nationality: s.country, residenceCountry: s.country });
  s.people[p.id] = p; list.push(p.id); return p;
};
const third = (scene, labelPattern) => {
  assert(scene, 'scene builds');
  assert.equal(scene.choices.length, 3, `"${scene.title}" has three choices`);
  assert.match(scene.choices[2].label, labelPattern, `"${scene.title}" third label`);
  return scene.choices[2];
};

/* ---- familyFortune: twelve offers, half/defer/decline thirds ---- */
{
  const rich = () => {
    const s = setup();
    F.ensureFamilyFortune(s);
    const f = s.familyFortune;
    f.fundLocal = 10000000; f.yearGifts = 0;
    return { s, f };
  };
  /* Seed gift: half lands, half stays in the fund. */
  {
    const { s, f } = rich();
    f.seedOffer = { amount: 100000, year: 2026 };
    const cash = s.money.cash;
    third(F.buildSeedScene(s), /^Accept half, .+, and prove the rest yourself$/).effect(s);
    assert.equal(s.money.cash - cash, 50000, 'half the seed gift is paid, exactly');
    assert.equal(f.seedDone, true, 'the seed offer is settled either way');
  }
  /* Deposit help: half. */
  {
    const { s, f } = rich();
    f.depositOffer = { amount: 80000, entryPrice: 400000, pct: 40, year: 2026 };
    const cash = s.money.cash;
    third(F.buildDepositScene(s), /^Accept half, .+, and save the rest yourself$/).effect(s);
    assert.equal(s.money.cash - cash, 40000, 'half the deposit help is paid, exactly');
  }
  /* Big ask: asking for half pays half when the fund can spare it. */
  {
    const { s, f } = rich();
    const mom = s.people[s.relations.motherId];
    mom.alive = true; mom.rel.affection = 95; mom.rel.trust = 95; mom.rel.resentment = 0;
    mom.traits.warmth = 90; mom.traits.materialism = 10;
    f.bigAskOffer = { kind: 'startup', want: 200000, year: 2026 };
    const cash = s.money.cash;
    third(F.buildBigAskScene(s), /^Ask for about half, .+, and carry the rest yourself$/).effect(s);
    assert.equal(s.money.cash - cash, 100000, 'the half ask pays half, exactly');
  }
  /* Sibling venture: half stake locked, half stays liquid. */
  {
    const { s, f } = rich();
    const sib = add(s, 'sibling', 30, s.relations.siblingIds);
    f.ventureOffer = { sibId: sib.id, stake: 40000, year: 2026 };
    const cash = s.money.cash;
    third(F.buildVentureScene(s), /^Put in half, .+, and keep the rest liquid$/).effect(s);
    assert.equal(cash - s.money.cash, 20000, 'half the venture stake leaves cash');
    assert.equal(f.venture.stake, 20000, 'the locked venture record holds the half stake');
  }
  /* Wedding help: half the share is pledged. */
  {
    const { s, f } = rich();
    const partner = add(s, 'spouse', 33, s.relations.spouseIds);
    f.weddingOffer = { partnerId: partner.id, share: 0.5, year: 2026 };
    third(F.buildWeddingScene(s), /^Accept half their share, 25% of the venue, and carry the rest yourselves$/).effect(s);
    assert.equal(f.weddingPledge.share, 0.25, 'the pledge is half the offered share');
  }
  /* Introduction: a half order is a real contract at half quantity. */
  {
    const { s, f } = rich();
    s.career.businesses = [{
      id: 'b1', name: 'Test Co', enterprise: { capacity: 100 },
      catalog: { items: [{ id: 'i1', name: 'Widget', price: 100, load: 1, cycle: 1, active: true }] },
      contracts: { orders: [], serial: 0, lastMonth: null },
    }];
    f.introOffer = { bizId: 'b1', itemId: 'i1', customer: 'Halden & Rowe Partners', qty: 20, year: 2026 };
    third(F.buildIntroScene(s), /^Take a half order first, 10 x Widget, and prove you can deliver$/).effect(s);
    assert.equal(s.career.businesses[0].contracts.orders[0].quantity, 10, 'the contract is for half the quantity');
    assert.equal(s.career.businesses[0].contracts.orders[0].total, 1000, 'the contract total follows the half quantity');
  }
  /* Place at the table: deferring records when to ask again. */
  {
    const { s, f } = rich();
    f.company = f.company || { name: 'Family Co' };
    f.placeOffer = { kind: 'stint', year: 2026 };
    third(F.buildPlaceScene(s), /^Ask me again next summer$/).effect(s);
    assert.equal(f.work.stintRetryYear, 2027, 'the stint deferral records next summer');
    assert.equal(f.work.askedStint, false, 'a deferral is not a refusal');
    f.placeOffer = { kind: 'full', year: 2026 };
    third(F.buildPlaceScene(s), /^Ask me again in a year$/).effect(s);
    assert.equal(f.work.lastAskYear, 2023, 'the full-post deferral re-asks in one year, not four');
  }
  /* Internship deferral and part-time conversion. */
  {
    const { s, f } = rich();
    f.internOffer = { employer: 'Northgate Capital', pay: 2000, year: 2026 };
    third(F.buildInternScene(s), /^Ask me again next summer$/).effect(s);
    assert.equal(f.internDone, undefined, 'a deferred internship is not done');
    f.internConvert = { employer: 'Northgate Capital', year: 2026, shown: true };
    third(F.buildInternConvertScene(s), /^Start part-time at Northgate Capital and build up$/).effect(s);
    assert.equal(s.career.job.title, 'Part-Time Analyst', 'the part-time start is a part-time job record');
    assert.equal(s.career.job.employmentFraction, 0.45, 'part-time fraction is on the record');
  }
  /* Family dismissal: a smaller role on lower pay. */
  {
    const { s, f } = rich();
    f.company = { name: 'Family Co' };
    s.career.employed = true;
    s.career.job = { id: 'family_company_post', employer: 'Family Co', title: 'Manager', level: 2, monthlyGross: 10000, performance: 60 };
    third(F.buildFamilyDismissalScene(s), /^Take a smaller role on lower pay$/).effect(s);
    assert.equal(s.career.job.monthlyGross, 7000, 'the smaller role pays 70%');
    assert.equal(s.career.job.level, 1, 'the smaller role is a level down');
    assert(s.career.employed, 'the smaller role keeps the job');
  }
  /* Gifted home: declining leaves it in the estate. */
  {
    const { s, f } = rich();
    const { getHousingFor } = await import('../src/data/institutions.js');
    const h = getHousingFor(s.country, s.year)[0];
    f.homeOffer = { catalogId: h.id, price: 300000, age: 24 };
    const props = (s.housing.properties || []).length;
    third(F.buildHomeScene(s), /^Thank them and leave it in the estate$/).effect(s);
    assert.equal((s.housing.properties || []).length, props, 'declining the home adds no property');
    assert.equal(f.homeOffer, null, 'the home offer is settled');
  }
  console.log('familyFortune: 12 scenes at three choices, half/defer/decline/smaller-role thirds move real numbers');
}

/* ---- businessFate: six scenes plus the audit-invisible support branches ---- */
{
  const bizSetup = () => {
    const s = setup();
    const biz = {
      id: 'b1', name: 'Test Cafe', typeId: 'cafe', country: 'usa',
      monthlyRev: 10000, monthlyCost: 8000, repeatRate: 0.5,
      capitalInvested: 100000, debtLocal: 0, monthsLosing: 3,
      lastPL: { net: -1000 },
    };
    s.career.businesses = [biz];
    const spouse = add(s, 'spouse', 34, s.relations.spouseIds);
    const friend = add(s, 'friend', 36, s.relations.friendIds);
    friend.career = { title: 'Manager', employer: 'Acme', track: 'general' };
    friend.rel.respect = 80;
    return { s, biz, spouse, friend };
  };
  {
    const { s, biz } = bizSetup();
    biz.debtLocal = 20000;
    const cash = s.money.cash;
    third(buildBankCallScene(s, biz), /^Pay half now, .+, and catch up the rest in three months$/).effect(s);
    assert.equal(biz.debtLocal, 10000, 'half the arrears remain after paying half');
    assert.equal(cash - s.money.cash, 10000, 'half the arrears left cash');
  }
  for (const [affection, dead, pattern] of [
    [80, false, /^Agree a deadline: if it still loses in three months, you close it$/],
    [80, true, /^Make a plan together to replace the income$/],
    [30, false, /^Show them the real numbers and agree a loss limit$/],
  ]) {
    const { s, biz, spouse } = bizSetup();
    spouse.rel.affection = affection;
    biz.dead = dead;
    const cost = biz.monthlyCost;
    third(buildSpouseReactionScene(s, biz, spouse), pattern).effect(s);
    if (!dead) assert.equal(biz.monthlyCost, Math.round(cost * 0.98), 'the compromise trims costs by 2%');
    else assert.equal(s.fateIncomePlan.bizId, 'b1', 'the income plan is recorded');
  }
  {
    const { s, biz, friend } = bizSetup();
    third(buildFriendJobScene(s, biz, friend), /^Turn it down, but ask .+ for a reference and introductions$/).effect(s);
    assert.equal(s.reference.strength, 80, 'the reference carries the friend\'s recorded respect');
    assert.equal(s.career.employed, false, 'asking for a reference does not take the job');
  }
  {
    const { s, biz, spouse } = bizSetup();
    third(buildBiggerHouseScene(s, biz, spouse), /^Set a savings target and a date to look again$/).effect(s);
    assert.equal(s.fateHousePlan.reviewAbs, s.year * 12 + s.month + 12, 'the house plan reviews in a year');
  }
  {
    /* Offer at the product minimum: a half loan would fall through,
       so the third is the full loan with half parked in savings. */
    const { s, biz } = bizSetup();
    s.money.loans = []; s.money.creditScore = 850;
    const savings = s.money.savings;
    third(buildBiggerLoanScene(s, biz),
      /^Take it, and put half, .+, straight into savings as a reserve$/).effect(s);
    assert.equal(s.money.loans.length, 1, 'the reserve loan is a real loan record');
    assert.equal(s.money.savings - savings, 25000, 'half the loan is parked in savings');
    /* A bigger offer clears the minimum at half: the half loan itself. */
    const big = bizSetup();
    big.s.money.loans = []; big.s.money.creditScore = 850;
    big.biz.capitalInvested = 400000;
    third(buildBiggerLoanScene(big.s, big.biz), /^Take half, .+, and grow slower$/).effect(big.s);
    assert.equal(big.s.money.loans.length, 1, 'the half loan is a real loan record');
    assert.equal(big.s.money.loans[0].balance, 100000, 'the half loan balance is half the offer');
  }
  {
    const { s, biz } = bizSetup();
    third(buildRivalScene(s, biz), /^Spend on quality and service so you are not the same shop$/).effect(s);
    assert.equal(biz.monthlyCost, Math.round(8000 * 1.03), 'quality spending raises monthly costs by 3%');
    assert.equal(biz.repeatRate, 0.55, 'quality spending raises the repeat rate');
  }
  console.log('businessFate: bank/spouse/friend/house/loan/rival thirds move debt, costs, loans and records');
}

/* ---- eventsMoneyHealthCareer: six genuine thirds ---- */
{
  const byId = Object.fromEntries(EVENTS_MONEY_HEALTH_CAREER.map((e) => [e.id, e]));
  const ctx = (s) => ({
    mom: s.people[s.relations.motherId], dad: s.people[s.relations.fatherId],
    spouse: null, sib: null, friend: null, child: null, boss: null,
  });
  {
    const s = setup(); s.money.cash = -1000; s.money.savings = 5000;
    const sc = byId.ev_money_overdraft_fee.build(s, ctx(s));
    third(sc, /^Transfer half, .+, and leave the rest in savings$/).effect(s);
    assert.equal(s.money.cash, -500, 'half the shortfall is covered, half remains');
    assert.equal(s.money.savings, 4500, 'half the transfer left savings');
  }
  {
    const s = setup(); s.money.cash = 10000;
    s.money.lastGamiyaPayout = { amount: 4000, country: 'usa', narrated: false };
    const sc = byId.ev_money_gamiya_payout.build(s, ctx(s));
    third(sc, /^Move half, .+, to savings and keep the rest for bills$/).effect(s);
    assert.equal(s.money.savings, 102000, 'half the circle pot moved to savings');
    assert.equal(s.money.cash, 8000, 'half the circle pot stayed in cash');
  }
  {
    const s = setup();
    const sc = byId.ev_money_rent_deposit_new.build(s, ctx(s));
    third(sc, /^Book a viewing, but ask for every up-front cost in writing first$/).effect(s);
    assert(s.journal[0].text.endsWith('No lease was signed and no money left your account.'),
      'the viewing choice journals a whole true sentence');
  }
  console.log('eventsMoneyHealthCareer: overdraft/gamiya/rent thirds move exact halves; remittance/friend/umrah thirds are in the audit count');
}

/* ---- soul, marriage, water, burnout thirds ---- */
{
  const s = setup('usa', 60);
  const mom = s.people[s.relations.motherId]; mom.alive = true;
  const care = buildParentCareSupportScene(s, { key: 'care1', personId: mom.id, amount: 2000, country: 'usa' });
  const cash = s.money.cash;
  third(care, /^Send half · /).effect(s);
  assert.equal(cash - s.money.cash, 1000, 'half the care support is sent');

  const child = add(s, 'child', 30, s.relations.childIds);
  child.career = { savingsLocal: 100000 };
  const gift = buildGrownChildGiftScene(s, { key: 'gift1', personId: child.id, amount: 4000, country: 'usa' });
  third(gift, /^Accept half · /).effect(s);
  assert.equal(child.career.savingsLocal, 98000, 'half the child\'s gift left their savings');

  const parent = add(s, 'friend', 32, s.relations.friendIds);
  const baby = add(s, 'child', 0, s.relations.childIds);
  const birth = buildNpcBirthScene(s, { key: 'b', parentId: parent.id, babyId: baby.id, giftCost: 1000, country: 'usa', year: 2026 });
  third(birth, /^Send a smaller gift · /).effect(s);
  assert.equal(s.legal.birthReplies[`npc_birth_${parent.id}_2026`].amount, 500, 'the smaller baby gift is recorded at half');

  const wedding = buildNpcWeddingScene(s, { personId: parent.id, partnerId: child.id, giftCost: 2000, country: 'usa', year: 2026, place: 'City Hall' });
  third(wedding, /^Send a smaller gift · /).effect(s);
  assert.equal(s.legal.weddingReplies[`${parent.id}_2026`], 'half-gift', 'the smaller wedding gift is recorded as a half gift');

  const adult = buildAdultChildDisagreementScene(s, child.id, 'work', 24318);
  third(adult, /^Agree a trial period, then talk again honestly$/).effect(s);
  assert(s.journal[0].text.includes('agreed a trial period'), 'the trial period is journalled');

  const s2 = setup();
  s2.housing.properties = [{ id: 'h1', name: 'Flat 1', valueInPlayerMoney: 200000, conditionPct: 90, incidents: [] }];
  s2.housing.currentHomeId = 'h1';
  const water = buildWaterDamageScene(s2, 'h1');
  const cash2 = s2.money.cash;
  third(water, /^Patch it for now · pay /).effect(s2);
  assert.equal(s2.housing.properties[0].incidents[0].status, 'patched', 'the patch is recorded on the incident');
  assert(s2.money.cash < cash2, 'the patch costs real cash');
  assert.equal(s2.housing.properties[0].conditionPct, 85, 'damage -8 then patch +3 nets condition 85');
  settleWaterDamage(s2, 'h1', true);
  assert.equal(s2.housing.properties[0].conditionPct, 90, 'a later proper repair restores the rest, no double count');

  const s3 = setup();
  s3.career.employed = true;
  s3.career.job = { employer: 'Acme', title: 'Clerk', workMode: 'overtime', monthlyGross: 3000 };
  const burnout = buildBurnoutScene(s3, { stageId: 'burn1', stageTitle: 'Running on empty', fee: 200, country: 'usa' });
  third(burnout, /^Drop to a steadier pace at work · no fee$/).effect(s3);
  assert.equal(s3.career.job.workMode, 'coast', 'the steadier pace is the recorded work mode');
  console.log('soul/marriage/water/burnout: half gifts, trial period, patch-then-repair and steadier pace all land on the record');
}

/* ---- text: frames reach money/career/business, money frame first ---- */
{
  const s = setup();
  s.month = 1; s.country = 'gbr'; s.city = 'London';
  s.housing.monthlyRent = 900; s.money.cash = 500; s.money.savings = 0;
  const scene = {
    text: 'Your card statement has arrived and the balance is due.',
    choices: [{ label: 'Pay 200 GBP' }, { label: 'Wait' }],
  };
  const frame = contextualFrameForScene(s, { id: 'ev_test_money', category: 'money', gates: {} }, scene, []);
  assert(frame && frame.kind === 'money-tight',
    'a money card frames for tight money ahead of the winter season');
  const careerFrame = contextualFrameForScene(s, { id: 'ev_test_career', category: 'career', gates: {} },
    { text: 'Your manager asks whether you can cover the weekend shift.', choices: [{ label: 'Cover it' }, { label: 'Refuse' }] }, []);
  assert(careerFrame && careerFrame.kind === 'winter', 'a career card can now be framed at all');
  console.log('text frames: money/career/business categories frame, money context outranks season');
}

console.log('weak4-a choice/text pass');
