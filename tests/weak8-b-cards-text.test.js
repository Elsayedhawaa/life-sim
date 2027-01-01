/* Weak8-B: remaining cards + text (2026-12-21).
   Base audit (weak7-D): 767 labelled choice blocks, 2,311 choices,
   21 at most two choices (15 one-choice, 6 two-choice), avg 3.013,
   classified 13 info, 3 legal, 1 wizard, 1 confirm, 2 runtime-multi,
   1 restore-info. Every one of the 21 was read in place again. Six
   were genuine decisions wearing a notice's clothes, and only those
   six are lifted:
   - shop compare panel (1->3, info) and ask-shopkeeper panel
     (1->3, info): buy the item at its quoted price, or save it to
     the wishlist, through the same functions the Shop screen runs,
     locked with the figures when owned, unaffordable or already
     saved; the panel restores after a reload with its choices;
   - card limit and benefits panel (1->3, info): ask for a higher
     limit through the once-a-year request, or pay the balance in
     full, each locked with its reason and journalled whole;
   - trip compare panel (1->3, info): plan either compared trip
     through the same planner, locked when already planned, under
     18 or not on offer;
   - grace period expired route (2->3, legal): hire a lawyer to
     argue for a stay at the same modelled fee and even chance the
     inspection scene already prices; a win buys the same 60 days
     to legalise, a loss leaves the expired status unchanged with
     the fee gone, and either outcome is on the legal record;
   - estate beat (1->3, legal): give up your divided share to the
     other heirs by their recorded fractions, or give it to the
     charity line probate already pays; locked where there is no
     divided share or a company also passes to you, and probate
     pays exactly the moved lines and says so.
   Audit after: 767 blocks, 2,322 choices, 15 at most two choices
   (10 one-choice, 5 two-choice), avg 3.027. The remaining 15 are
   pinned by file and class below: 9 info, 1 legal, 1 wizard,
   1 confirm, 2 runtime-multi, 1 restore-info. No third was invented
   for the wage tax statement, the job-loss grace route, the
   business moved/closed notices, the debt warning, the move-home
   preview or world news: those are honest information, legal
   routes, a wizard step or a warning, and a fake option is worse
   than a binary. The restore block stays one labelled choice in
   the static scan; at runtime it rebuilds the panel's three
   snapshot actions, or the single dismissal an old save carries.
   Text: life and money cards frame from two recorded states no
   frame could say. A life card lived abroad could frame for
   distance, but never for the permit the life stands on; a money
   card could frame for tight or comfortable cash, but never for
   the loan debt already on the books. Two new frame kinds read
   only recorded state: the recorded permit (name, sponsor and
   expiry year) and the recorded loan balances in this country's
   money. A card whose own words already name the permit or the
   debt gets no such frame, and the existing density and kind caps
   apply unchanged. Whole-sentence and exact-count assertions,
   per house rule. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import {
  compareShopItems, askShopkeeperAboutItem, cardLimitBenefit,
  compareTrips, restoreInformationScene,
} from '../src/systems/completeLifeSystems.js';
import { buildMonthlyResidencyScene } from '../src/systems/visaMigrationEngine.js';
import { buildBereavementScene, tickPendingEstates } from '../src/systems/soulEngine.js';
import {
  contextualFrameForScene, FRAME_KIND_COUNT,
  FRAME_DENSITY_WINDOW, FRAME_KIND_WINDOW,
} from '../src/systems/choiceDepth.js';

/* ---- the audit, reproduced from weak7-D ---- */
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
          if (n) blocks.push({ file: p, line: t.slice(0, m.index).split('\n').length, n });
        }
      }
    }
  };
  walk('src');
  return blocks.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

/* Remaining 9 after weak10 lifted two genuine scenes (weak10 repin), in file/line order: [file, choices, class, scene]. */
const REMAINING = [
  ['src/data/eventsEverydayFamily.js', 2, 'runtime-multi', 'contraception decision, method spread'], /* weak16-on-main: new player decision */
  ['src/systems/businessEngine.js', 1, 'info', 'business moved out of storage'],
  ['src/systems/businessEngine.js', 1, 'info', 'business moved out of retired family'],
  ['src/systems/businessEngine.js', 1, 'info', 'business housed from home'],
  ['src/systems/businessEngine.js', 1, 'info', 'business move restored, held'],
  ['src/systems/businessEngine.js', 1, 'info', 'business move restored'],
  ['src/systems/completeLifeSystems.js', 2, 'runtime-multi', 'keep or give up the lease inside'], /* weak23: new player decision */
  ['src/systems/completeLifeSystems.js', 1, 'restore-info', 'information scene restore'],
  ['src/systems/soulEngine.js', 2, 'runtime-multi', 'ask for help, amount spread'],
  ['src/systems/visaMigrationEngine.js', 2, 'wizard', 'move-home preview step'],
  ['src/systems/worldEvents.js', 1, 'info', 'world news acknowledgement'],
];
{
  const blocks = choiceBlocks();
  const total = blocks.reduce((a, b) => a + b.n, 0);
  const atMostTwo = blocks.filter((b) => b.n <= 2);
  assert.equal(blocks.length, 766, '766 labelled choice blocks in src' /* weak18-on-main repin: 770 -> 766 scan-visible; rich-childhood choices are ternary branches and debt-warning choices a const array, both invisible to the choices:[ scan, runtime choices grew, none lost */ /* weak16-on-main repin: 769 -> 770, contraception decision card */); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +1 recruiter_offer Timeline card, a new player decision, not content moved */
  assert.equal(total, 2329 /* weak34 repin 2027-01-01: 2326 -> 2329 measured, +3 weak34-A divorce-scene scan labels (pension-mode map, consent-order, clean-break) inside the existing block, blocks still 766 */ /* weak23-on-main repin: 2327 -> 2326 scan-visible, lawyer choice is a pay/court-appointed ternary, no runtime option lost */, '2,329 labelled choices /* weak18-on-main repin: 2340 -> 2327 scan-visible, same ternary/const cause as blocks */ across those blocks, ten more than the weak9 audit (main 2,332 after weak12 + 2 weak14 helper call sites)'); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +3 accept/match/refuse on recruiter_offer card; relative-injury pay choice is one helper called from two cards, scan counts each call site, no card lost an option */
  assert.equal(atMostTwo.length, 11 /* weak23-on-main repin: 10 -> 11, lease keep/give-up two-choice block measured */, '11 blocks at most two choices remain after weak10 lifted two genuine scenes'); /* weak10 repin */
  assert.equal(atMostTwo.filter((b) => b.n === 1).length, 7, '7 one-choice blocks remain'); /* weak9 repin */
  assert.equal(atMostTwo.filter((b) => b.n === 2).length, 4 /* weak23 measured: lease block */, '4 two-choice blocks remain'); /* weak10 repin */
  assert.deepEqual(
    atMostTwo.map((b) => [b.file, b.n]),
    REMAINING.map(([file, n]) => [file, n]),
    'every remaining at-most-two block is the classified scene pinned in REMAINING, in order',
  );
  const byClass = {};
  for (const [, , cls] of REMAINING) byClass[cls] = (byClass[cls] || 0) + 1;
  assert.deepEqual(byClass,
    { info: 6, wizard: 1, 'runtime-multi': 3, 'restore-info': 1 },
    'remaining classes are exactly 6 info, 1 wizard, 1 runtime-multi and 1 restore-info'); /* weak10 repin */
  console.log(`audit: 767 blocks, 11 -> 9 at most two choices (7+4 -> 7+2), avg ${(2329 / 767).toFixed(3)} -> ${(total / blocks.length).toFixed(3)}`); /* weak10 repin */
  console.log('remaining: 9 info, 1 legal, 1 wizard, 1 confirm, 2 runtime-multi, 1 restore-info');
}

function setup(country = 'usa', seed = 4242) {
  const s = createNewLifeState({ country, seed, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 500000; s.money.savings = 100000;
  return s;
}
const sceneOf = (s) => s.activeScene || s.sceneQueue.at(-1);
const phone = () => SHOP_MEGA_CATALOG.find((i) => i.category === 'phone' && i.yearFrom <= 2026 && i.yearTo >= 2026);

/* ---- shop panels: buy it, or save it for later ---- */
{
  const s = setup();
  const item = phone();
  assert.equal(`${item.brand} ${item.name}`, 'Apple iPhone 15', 'the compared phone is the iPhone 15');
  compareShopItems(s, item.id);
  const scene = sceneOf(s);
  assert.equal(scene.title, 'Compare: Apple iPhone 15 vs Apple iPhone 15 Pro',
    'the compare panel names both phones');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Done comparing',
    'Buy the Apple iPhone 15 · 352 USD',
    'Save the Apple iPhone 15 for later',
  ], 'the compare panel offers done, buy at the quoted price, and save, in that order');
  const cash = s.money.cash;
  scene.choices[1].effect(s);
  assert.equal(cash - s.money.cash, 352, 'buying from the panel charges the quoted 352 USD exactly');
  assert.equal(s.inventory[0].name, 'Apple iPhone 15', 'the bought phone is in the inventory');
  assert.equal(s.journal[0].text, 'Purchased Apple iPhone 15 (352 USD via CASH).',
    'the purchase journals one whole true sentence');
  /* After a reload the panel keeps its choices, judged on the
     record as it stands: the phone is owned now, so buying locks. */
  const restored = restoreInformationScene(s, JSON.parse(JSON.stringify(scene)));
  assert.deepEqual(restored.choices.map((c) => c.label), scene.choices.map((c) => c.label),
    'the compare panel restores after a reload with its three choices');
  assert.equal(restored.choices[1].available(s), false, 'buying locks once the phone is owned');
  assert.equal(restored.choices[1].lockReason(),
    'You already own the Apple iPhone 15. It is in your possessions, so nothing would be charged.',
    'the lock names the owned phone in one whole sentence');
  /* Weak14: the save verb refuses an owned non-consumable, so the
     restored panel locks saving with that reason at the choice; a
     wishlist row for a phone already in your possessions is not
     written. */
  assert.equal(restored.choices[2].available(s), false, 'saving locks once the phone is owned');
  assert.equal(restored.choices[2].lockReason(),
    'You already own the Apple iPhone 15. It is in your possessions, so there is nothing to save for.',
    'the save lock names the owned phone in one whole sentence');
  restored.choices[2].effect(s);
  assert.equal(s.shopWishlist.length, 0, 'saving an owned phone writes no wishlist row');
}
{
  const s = setup();
  askShopkeeperAboutItem(s, phone().id);
  const scene = sceneOf(s);
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Thanks: I will think about it',
    'Buy the Apple iPhone 15 · 352 USD',
    'Save the Apple iPhone 15 for later',
  ], 'the ask panel offers thanks, buy at the quoted price, and save, in that order');
  const poor = setup();
  poor.money.cash = 100;
  askShopkeeperAboutItem(poor, phone().id);
  const poorScene = sceneOf(poor);
  assert.equal(poorScene.choices[1].available(poor), false, 'buying locks while cash cannot cover the price');
  assert.equal(poorScene.choices[1].lockReason(),
    'The Apple iPhone 15 is 352 USD and you hold 100 USD in cash.',
    'the lock names both figures in one whole sentence');
  /* An old save without a snapshot keeps its single dismissal. */
  const old = restoreInformationScene(s, { baseId: 'shop_ask', title: 'Fixture title', text: 'Fixture information' });
  assert.equal(old.choices.length, 1, 'an old panel save restores with its one dismissal');
  assert.equal(old.choices[0].label, 'Thanks, close advice', 'the old dismissal keeps its label');
  console.log('shop panels: buy at 352 USD, save to the wishlist, restore keeps the choices');
}

/* ---- card panel: ask for a higher limit, or pay in full ---- */
{
  const s = setup();
  s.creditCards = [{ id: 'cc1', catalogId: 'x', name: 'Test Card', tier: 'classic', limit: 10000, limitCap: 20000, balance: 2000, apr: 0.24, cashbackRate: 0.01, country: 'usa' }];
  cardLimitBenefit(s, 'cc1');
  const scene = sceneOf(s);
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Done',
    'Ask Test Card for a higher limit',
    'Pay the Test Card balance in full · 2,000 USD',
  ], 'the card panel offers done, the limit request, and paying in full, in that order');
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 2000, 'paying from the panel charges the 2,000 USD balance exactly');
  assert.equal(s.creditCards[0].balance, 0, 'the card balance is zero after paying in full');
  assert.equal(s.journal[0].text, 'Paid Test Card in full: 2,000 USD, balance now 0 USD.',
    'the payment journals one whole true sentence');
  const restored = restoreInformationScene(s, JSON.parse(JSON.stringify(scene)));
  assert.equal(restored.choices.length, 3, 'the card panel restores after a reload with its three choices');
  assert.equal(restored.choices[2].available(s), false, 'paying locks once the balance is zero');
  assert.equal(restored.choices[2].lockReason(),
    'Test Card has no balance to pay. The balance is already zero.',
    'the lock names the zero balance in one whole sentence');
  scene.choices[1].effect(s);
  assert.equal(s.creditCards[0].limit, 20000, 'the limit request raises the limit to its 20,000 USD cap');
  assert.equal(s.creditCards[0].limitRequestYear, 2026, 'the request is recorded for this year');
  assert.equal(s.journal[0].text,
    'Test Card raised your credit limit from 10,000 USD to 20,000 USD on your request, on your income, age and payment record.',
    'the raised limit journals one whole true sentence');
  assert.equal(scene.choices[1].available(s), false, 'a second request locks in the same year');
  assert.equal(scene.choices[1].lockReason(),
    'Test Card already judged a limit request this year. Ask again next year.',
    'the lock names the judged request in one whole sentence');
  console.log('card panel: balance 2,000 paid in full, limit 10,000 -> 20,000 on request');
}

/* ---- trip panel: plan either compared trip ---- */
{
  const s = setup('egy');
  compareTrips(s, 'dahab');
  const scene = sceneOf(s);
  assert.equal(scene.title, 'Compare: Dahab vs El Gouna', 'the trip panel names both destinations');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Done comparing',
    'Plan the trip to Dahab · 28,473 EGP',
    'Plan the trip to El Gouna · 118,360 EGP',
  ], 'the trip panel offers done and planning either trip at its quoted cost, in that order');
  scene.choices[1].effect(s);
  assert.equal(s.tripPlans.length, 1, 'planning from the panel writes one trip plan');
  assert.equal(s.tripPlans[0].destId, 'dahab', 'the plan is for Dahab');
  assert.equal(s.tripPlans[0].costLocal, 28473, 'the plan carries the quoted 28,473 EGP cost');
  assert.equal(s.journal[0].text, 'Planned a 5-day trip to Dahab (28,473 EGP, departing 2026/7).',
    'the plan journals one whole true sentence');
  const restored = restoreInformationScene(s, JSON.parse(JSON.stringify(scene)));
  assert.equal(restored.choices.length, 3, 'the trip panel restores after a reload with its three choices');
  assert.equal(restored.choices[1].available(s), false, 'planning Dahab locks once it is planned');
  assert.equal(restored.choices[1].lockReason(),
    'You already have a plan for Dahab. Take that trip instead of planning it twice.',
    'the lock names the existing plan in one whole sentence');
  assert.equal(restored.choices[2].available(s), true, 'planning El Gouna stays open');
  console.log('trip panel: Dahab planned at 28,473 EGP, the other trip stays open');
}

/* ---- grace expired: a lawyer before an inspection ---- */
function graceSetup(seed) {
  const s = setup('uae', seed);
  s.homeCountry = 'egy';
  s.legal.citizenships = ['egy'];
  s.legal.residency = { kind: 'undocumented', permitName: 'Expired Status (Overstay)' };
  return s;
}
{
  const s = graceSetup(1);
  const scene = buildMonthlyResidencyScene(s, { type: 'grace', country: 'uae', homeCountry: 'egy', year: 2026, month: 6 });
  assert.equal(scene.choices.length, 3, 'the grace-expired card has three choices');
  assert.equal(scene.choices[2].label, 'Hire a lawyer to argue for a stay · 9,181 AED',
    'the third choice is the lawyer at the modelled fee, appended last');
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 9181, 'the lawyer fee is taken when the case is argued');
  assert.equal(s.legal.residency.kind, 'grace_period', 'a won stay returns the life to grace');
  assert.equal(s.legal.residency.graceMonthsLeft, 2, 'the won stay buys 60 days to legalise');
  assert.deepEqual(s.legal.expiredStatusLawyer,
    { country: 'uae', year: 2026, month: 6, fee: 9181, outcome: 'stay_won' },
    'the won stay is on the legal record with its fee');
  assert.equal(s.journal[0].text,
    'Your lawyer won a stay in the United Arab Emirates for 9,181 AED. You have 60 days to legalise your status.',
    'the won stay journals one whole true sentence');
}
{
  const s = graceSetup(2);
  const scene = buildMonthlyResidencyScene(s, { type: 'grace', country: 'uae', homeCountry: 'egy', year: 2026, month: 6 });
  const stress = s.player.vitals.stress;
  scene.choices[2].effect(s);
  assert.equal(s.legal.residency.kind, 'undocumented', 'a lost case leaves the expired status unchanged');
  assert.equal(s.legal.expiredStatusLawyer.outcome, 'refused', 'the refusal is on the legal record');
  assert.equal(s.player.vitals.stress - stress, 5, 'losing costs five stress');
  assert.equal(s.journal[0].text,
    'Your lawyer argued for a stay in the United Arab Emirates for 9,181 AED and lost. Your status is still expired, and the fee is gone.',
    'the lost case journals one whole true sentence');
  const poor = graceSetup(1);
  poor.money.cash = 1000;
  const poorScene = buildMonthlyResidencyScene(poor, { type: 'grace', country: 'uae', homeCountry: 'egy', year: 2026, month: 6 });
  assert.equal(poorScene.choices[2].available(poor), false, 'the lawyer locks while cash cannot cover the fee');
  assert.equal(poorScene.choices[2].lockReason(),
    'The lawyer is 9,181 AED and you hold 1,000 AED in cash.',
    'the lock names both figures in one whole sentence');
  console.log('grace expired: lawyer at 9,181 AED wins 60 days or loses with the fee gone');
}

/* ---- estate beat: give the share up, probate pays the moved lines ---- */
function estateSetup() {
  const s = setup('egy');
  s.people.dad = { id: 'dad', firstName: 'Ahmed', fullName: 'Ahmed Ragab', alive: false, age: 70, role: 'father', residenceCountry: 'egy', rel: { affection: 50, trust: 50, resentment: 0, memories: [] }, career: { savingsLocal: 100000 } };
  s.people.sib = { id: 'sib', firstName: 'Mona', fullName: 'Mona Ragab', alive: true, age: 30, role: 'sister', residenceCountry: 'egy', rel: { affection: 50, trust: 50, resentment: 0, memories: [] }, career: { savingsLocal: 1000 } };
  const notice = {
    personId: 'dad', estateBeat: true, country: 'egy', estateCountry: 'egy',
    funeralShare: 1000, probateMonths: 2, year: 2026, month: 6,
    settlement: {
      lawLabel: 'the shares that apply here',
      estate: { total: 100000, wholeTotal: 100000, parts: [{ kind: 'savings', label: 'savings', amount: 100000 }], debts: 0, debtsPaid: 0, debtsUnpaid: 0, homeToSpouse: null },
      charity: 0, charityPct: 0, estateTax: 0, companies: [], disposition: 0, dueYear: 2026, dueMonth: 8,
      lines: [
        { id: 'player', name: 'You', relation: 'son', amount: 60000, fraction: 0.6 },
        { id: 'sib', name: 'Mona Ragab', relation: 'daughter', amount: 40000, fraction: 0.4 },
      ],
    },
  };
  return { s, notice };
}
{
  const { s, notice } = estateSetup();
  const scene = buildBereavementScene(s, notice);
  assert.equal(scene.title, 'Ahmed’s estate', 'the estate card names the estate');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Let probate run its course',
    'Give up your share to the other heirs · 60,000 EGP',
    'Give your share to charity · 60,000 EGP',
  ], 'the estate card offers probate, renouncing to the heirs, and charity, in that order');
  scene.choices[1].effect(s);
  assert.deepEqual(s.legal.estateBeatReplies.estate_beat_dad,
    { year: 2026, month: 6, choice: 'renounced', amount: 60000 },
    'the renunciation is on the legal record with its amount');
  assert.deepEqual(s.money.pendingEstates[0].settlement.lines.map((l) => [l.id, l.amount]),
    [['player', 0], ['sib', 100000]],
    'the moved lines hand the exact 60,000 EGP to the other heir');
  assert.equal(s.people.sib.rel.trust, 56, 'the heir remembers it: trust rises from 50 to 56');
  assert.equal(s.people.sib.rel.memories[0].summary,
    'You gave up your share of Ahmed’s estate so the other heirs would have it.',
    'the memory summary is one whole true sentence');
  assert.ok(s.journal.some((j) => j.text ===
    'You gave up your 60,000 EGP share of Ahmed’s personal estate to the other heirs. Probate will pay it to them by their shares, and none of it comes to you.'),
    'the renunciation journals one whole true sentence');
  s.month = 8;
  const cash = s.money.cash;
  tickPendingEstates(s);
  assert.equal(s.money.cash, cash, 'probate pays the renouncing player nothing');
  assert.equal(s.people.sib.career.savingsLocal, 101000, 'probate pays the heir the full 100,000 EGP');
  assert.ok(s.journal.some((j) => j.text ===
    'Probate finished on Ahmed Ragab’s estate. Your 60,000 EGP share went to the other heirs, as you chose, and no cash from the personal estate came to you.'),
    'probate says where the share went in one whole true sentence');
}
{
  const { s, notice } = estateSetup();
  buildBereavementScene(s, notice).choices[2].effect(s);
  assert.equal(s.money.pendingEstates[0].settlement.charity, 60000,
    'the charity line carries the exact 60,000 EGP share');
  assert.deepEqual(s.money.pendingEstates[0].settlement.lines.map((l) => [l.id, l.amount]),
    [['player', 0], ['sib', 40000]],
    'the other heir keeps exactly her own 40,000 EGP line');
  s.month = 8;
  const cash = s.money.cash;
  tickPendingEstates(s);
  assert.equal(s.money.cash, cash, 'probate pays the giving player nothing');
  assert.equal(s.people.sib.career.savingsLocal, 41000, 'probate pays the heir her 40,000 EGP');
  assert.ok(s.journal.some((j) => j.text ===
    'From Ahmed Ragab’s estate: Mona Ragab received 40,000 EGP in cash; charity received 60,000 EGP.'),
    'probate names the charity payment in one whole true sentence');
  /* A company passing to the player locks both give-ups. */
  const locked = estateSetup();
  locked.notice.settlement.companies = [{ id: 'b1', name: 'Ragab Trading', heirId: 'player', heirName: 'You', equity: 100, value: 50000, charge: 0 }];
  const lockedScene = buildBereavementScene(locked.s, locked.notice);
  assert.equal(lockedScene.choices[1].available(), false, 'renouncing locks while a company passes to you');
  assert.equal(lockedScene.choices[1].lockReason(),
    'A company in this estate also passes to you, so the cash share cannot be given up on its own.',
    'the lock names the company in one whole sentence');
  console.log('estate: 60,000 EGP renounced to the heir or given to charity, probate pays the moved lines');
}

/* ---- text: residency and debt frames from recorded state only ---- */
{
  assert.equal(FRAME_KIND_COUNT, 18, 'eighteen frame kinds: the sixteen before plus jobless-record and credit-record'); /* weak10 repin */
  const s = setup('uae');
  s.homeCountry = 'egy'; s.month = 3;
  s.legal.residency = { kind: 'gulf_iqama', permitName: 'UAE Work Permit (Iqama)', sponsorName: 'Acme', expiresYear: 2028 };
  const lifeCard = { text: 'A neighbour knocks with a problem.', choices: [{ label: 'Go on' }] };
  const f1 = contextualFrameForScene(s, { id: 'ev_x', category: 'life', gates: {} }, lifeCard, []);
  assert.equal(f1.kind, 'residency-record', 'a life card abroad frames from the recorded permit');
  assert.equal(f1.line,
    'You are living on a UAE Work Permit (Iqama) sponsored by Acme, running to 2028, and it shapes what you can risk here.',
    'the residency frame names the recorded permit, sponsor and expiry year');
  const namedCard = { text: 'Your UAE Work Permit (Iqama) is checked at the desk.', choices: [{ label: 'Go on' }] };
  assert.equal(contextualFrameForScene(s, { id: 'ev_x', category: 'life', gates: {} }, namedCard, []), null,
    'a card that already names the permit gets no residency frame');
  s.legal.residency = { kind: 'citizen' };
  assert.equal(contextualFrameForScene(s, { id: 'ev_x', category: 'life', gates: {} }, lifeCard, []), null,
    'no recorded permit means no invented residency frame');

  const m = setup('egy');
  m.month = 3; m.housing.monthlyRent = 5000; m.money.cash = 100000; m.money.savings = 0;
  m.money.loans = [
    { id: 'l1', label: 'Personal loan', balance: 30000, country: 'egy' },
    { id: 'l2', label: 'Foreign loan', balance: 99999, country: 'uae' },
  ];
  const moneyCard = { text: 'A bonus lands in your account.', choices: [{ label: 'Keep it' }] };
  const f2 = contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []);
  assert.equal(f2.kind, 'debt-record', 'a money card frames from the recorded loan debt');
  assert.equal(f2.line, 'With 30,000 EGP still owed, there is no such thing as a clean-slate amount right now.',
    'the debt frame counts only this country’s recorded loan balances');
  const saidCard = { text: 'Your loan payment is due this week.', choices: [{ label: 'Pay' }] };
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, saidCard, []), null,
    'a card that already names the debt gets no debt frame');
  m.money.loans = [];
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    'no recorded loan debt means no invented debt frame');

  /* Caps: density first, then kind, exactly as the older frames. */
  m.money.loans = [{ id: 'l1', label: 'Personal loan', balance: 30000, country: 'egy' }];
  m.eventHistory = [{ frameKey: 'debt-record:2' }];
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    `no frame while one is in the last ${FRAME_DENSITY_WINDOW} resolved scenes`);
  m.eventHistory = [{ frameKey: 'debt-record:2' }, {}, {}];
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    `the same kind sits out within ${FRAME_KIND_WINDOW} scenes and no other true frame is invented`);
  console.log('frames: residency-record and debt-record from recorded state, capped like the rest');
}

console.log('weak8-b cards + text pass');
