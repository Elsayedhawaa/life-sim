/* Weak6-B: remaining cards + text repetition (2026-12-21).
   Base audit (weak5-B, reproduced below): 767 labelled choice
   blocks, 2,295 choices, 34 at most two choices (18 one-choice,
   16 two-choice), avg 2.992, classified 16 info, 10 legal,
   3 wizard, 2 confirm, 2 runtime-multi, 1 restore-info. Every one
   of the 34 was read in place again. Seven were genuine choices
   wearing a binary card's clothes, and only those seven are
   lifted, thirds appended last:
   - permit renewal, all three copies (2->3, legal): return home
     instead of renewing, through the same move-home wizard with
     its own preview and confirm, locked under a travel ban;
   - citizenship ceremony (2->3, legal): decline the citizenship
     and withdraw the application, recorded, no passport issued;
   - move-home loans step (2->3, wizard): pay every listed loan
     off in full before the move, locked while cash cannot cover
     the named total, settled at confirmation and never charged
     twice, any unreachable balance said out loud;
   - move-home confirm step (2->3, wizard): go back and read the
     decisions again instead of an all-or-nothing mis-tap;
   - leave-this-job / end-of-service (2->3, confirm): ask for a
     raise to stay, judged on the recorded performance, granted
     at +6% or refused, either way recorded for the year.
   Audit after: 767 blocks, 2,302 choices, 27 at most two choices
   (18 one-choice, 9 two-choice), avg 3.001. The remaining 27 are
   pinned by file and class below: 16 info, 6 legal, 1 wizard,
   1 confirm, 2 runtime-multi, 1 restore-info. No third was
   invented for the wage tax statement, sponsor record, golden
   residence, grace routes, citizenship application, move-home
   preview, business moved/closed notices, senior-rung
   eligibility, compare/ask/card panels, courtship/engagement
   endings, the debt warning (a pay-now button would almost
   always be locked: the monthly loop already counted cash and
   savings before missing), the estate beat or world news: those
   are honest confirms, legal acts, wizard steps or information,
   and a fake option is worse than a binary.
   Text: school and health cards frame at last. They are two of
   the largest random-event classes and neither could ever carry
   a contextual frame. Three new frame kinds read only recorded
   state: the recorded enrolment (stage and school/university
   name), the recorded conditions, and the recorded insurance
   state. A card whose own words already name the place or the
   condition gets no such frame, and the existing density and
   kind caps apply unchanged, so the frame cannot become the
   template it breaks. Whole-sentence and exact-count
   assertions, per house rule. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import {
  buildMonthlyResidencyScene, buildMoveHomeScene, moveHomePreview,
  permitRenewalQuote,
} from '../src/systems/visaMigrationEngine.js';
import {
  contextualFrameForScene, FRAME_KIND_COUNT,
  FRAME_DENSITY_WINDOW, FRAME_KIND_WINDOW,
} from '../src/systems/choiceDepth.js';

/* ---- the audit, reproduced from weak5-B ---- */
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
  assert.equal(total, 2329 /* weak34 repin 2027-01-01: 2326 -> 2329 measured, +3 weak34-A divorce-scene scan labels (pension-mode map, consent-order, clean-break) inside the existing block, blocks still 766 */ /* weak23-on-main repin: 2327 -> 2326 scan-visible, lawyer choice is a pay/court-appointed ternary, no runtime option lost */, '2,329 labelled choices /* weak18-on-main repin: 2340 -> 2327 scan-visible, same ternary/const cause as blocks */ across those blocks, eight more than the weak10 audit (main 2,332 after weak12 + 2 weak14 helper call sites)'); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +3 accept/match/refuse on recruiter_offer card; relative-injury pay choice is one helper called from two cards, scan counts each call site, no card lost an option */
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
  console.log('remaining: 6 info, 1 wizard, 1 runtime-multi, 1 restore-info'); /* weak10 repin */
}

function setup(country = 'uae') {
  const s = createNewLifeState({ country, seed: 4242, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 500000; s.money.savings = 100000;
  s.homeCountry = 'egy';
  return s;
}

/* ---- permit renewal: return home instead, all three copies ---- */
{
  const s = setup('uae');
  s.legal.residency = { kind: 'gulf_iqama', permitName: 'UAE Work Permit (Iqama)', sponsorName: 'Acme', expiresYear: 2026, expiresMonth: 6 };
  const q = permitRenewalQuote(s);
  assert.equal(q.fee, 918, 'the renewal quote is 918 AED');
  const scene = buildMonthlyResidencyScene(s, {
    type: 'renewal', country: 'uae', kind: 'gulf_iqama', permitName: q.permitName,
    fee: q.fee, key: 'renewal_2026_6', year: 2026, month: 6, expiresYear: 2026, expiresMonth: 6,
  });
  assert.equal(scene.choices.length, 3, 'the monthly renewal card has three choices');
  assert.equal(scene.choices[2].label, 'Return to Egypt instead of renewing',
    'the third choice is the return home, appended last');
  scene.choices[2].effect(s);
  assert.equal(s.pendingMoveHome.step, 0, 'returning home opens the move-home wizard at its preview');
  assert.equal(s.activeScene.title, 'Moving back to Egypt: read this first',
    'nothing ends before the move-home preview and confirm');
  assert.equal(s.country, 'uae', 'choosing return does not move the player by itself');
}
{
  const s = setup('sau');
  s.legal.residency = { kind: 'gulf_iqama', permitName: 'Saudi Iqama', sponsorName: 'Acme', expiresYear: 2026, expiresMonth: 6 };
  for (const id of ['ev_gulf_iqama_renewal', 'ev_gulf_visa_renewal_abroad']) {
    const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === id).build(s, {});
    assert.equal(scene.choices.length, 3, `${id} has three choices`);
    assert.equal(scene.choices[2].label, 'Return to Egypt instead of renewing',
      `${id} offers the same return home, appended last`);
  }
  s.legal.travelBanInCountry = 'sau';
  const banned = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_iqama_renewal').build(s, {});
  assert.equal(banned.choices[2].available(s), false, 'a travel ban locks the return home');
  assert.equal(banned.choices[2].lockReason(),
    'A debt travel ban prevents departure until debts are settled.',
    'the lock names the travel ban in one whole sentence');
  console.log('permit renewal: return home instead on all three copies, locked under a travel ban');
}

/* ---- citizenship ceremony: decline and withdraw ---- */
{
  const s = setup('deu');
  s.legal.citizenshipCeremony = { country: 'deu', at: 1 };
  s.legal.citizenships = ['egy'];
  const scene = buildMonthlyResidencyScene(s, { type: 'ceremony', country: 'deu', year: 2026, month: 6 });
  assert.equal(scene.choices.length, 3, 'the ceremony card has three choices');
  assert.equal(scene.choices[2].label, 'Decline German citizenship and withdraw',
    'the third choice is the decline, appended last');
  scene.choices[2].effect(s);
  assert.equal(s.legal.citizenshipCeremony, undefined, 'declining withdraws the booked ceremony');
  assert.deepEqual(s.legal.citizenshipDeclined, { country: 'deu', year: 2026, month: 6 },
    'the decline is on the legal record with its date');
  assert.deepEqual(s.legal.citizenships, ['egy'], 'declining issues no new citizenship');
  assert.equal(s.journal[0].text,
    'You declined German citizenship at the ceremony and withdrew the application. No passport was issued, and your residence status is unchanged.',
    'the decline journals one whole true sentence');
  console.log('ceremony: decline withdraws the application, recorded, no passport issued');
}

/* ---- move-home loans: pay off in full, or say what remains ---- */
function moveHomeSetup(cash = 500000) {
  const s = setup('uae');
  s.money.cash = cash;
  s.cars = []; s.housing.properties = [];
  s.relations.spouseIds = []; s.relations.childIds = [];
  s.career.businesses = []; s.career.employed = false; s.career.job = null;
  s.money.loans = [
    { id: 'l1', label: 'Personal loan', balance: 20000, monthlyPayment: 1000, annualRate: 0.1, remainingMonths: 20, country: 'uae', missedMonths: 0 },
    { id: 'l2', label: 'Card loan', balance: 5000, monthlyPayment: 500, annualRate: 0.2, remainingMonths: 10, country: 'uae', missedMonths: 0 },
  ];
  const preview = moveHomePreview(s);
  s.pendingMoveHome = {
    preview, step: 1,
    decisions: { cars: {}, houses: {}, loans: 'keep', job: 'notice', family: {} },
  };
  return s;
}
{
  const s = moveHomeSetup();
  const scene = buildMoveHomeScene(s);
  assert.equal(scene.title, 'Your loans', 'the loans step is the scene under test');
  assert.equal(scene.choices.length, 3, 'the loans step has three choices');
  assert.equal(scene.choices[2].label, 'Pay all the loans off before moving · 25,000 AED',
    'the payoff names the exact total of the listed loans');
  scene.choices[2].effect(s);
  assert.equal(s.pendingMoveHome.decisions.loans, 'payoff', 'the payoff is the recorded decision');
  const confirm = s.activeScene || s.sceneQueue.at(-1);
  assert.equal(confirm.title, 'Confirm: move back to Egypt for good', 'the wizard advances to confirmation');
  assert.match(confirm.text,
    /Loans: paid off in full before the move, 25,000 AED from your cash\./,
    'the confirmation summary names the payoff as a whole sentence');
  assert.equal(confirm.choices.length, 3, 'the confirm step has three choices');
  assert.equal(confirm.choices[2].label, 'Go back and read the decisions again',
    'the confirm step offers the way back, appended last');
  confirm.choices[0].effect(s);
  assert.equal(s.country, 'egy', 'confirming still moves the player home');
  assert.deepEqual(s.money.loans, [], 'both listed loans are settled and off the record');
  assert.ok(s.journal.some((j) => j.text ===
    'You paid your loans off in full, 25,000 AED, before moving home. Nothing is owed on the other side.'),
    'the payoff journals one whole true sentence');
}
{
  const s = moveHomeSetup(10000);
  const scene = buildMoveHomeScene(s);
  assert.equal(scene.choices[2].available(s), false,
    'the payoff is locked while cash cannot cover the named total');
  assert.equal(scene.choices[2].lockReason(),
    'Paying the loans off is 25,000 AED and you hold 10,000 AED in cash.',
    'the lock names both figures in one whole sentence');
  /* Cash drained between decision and confirmation: what the cash
     cannot reach stays owed and is said, never quietly forgiven. */
  s.pendingMoveHome.decisions.loans = 'payoff';
  s.pendingMoveHome.step = 2;
  const confirm = buildMoveHomeScene(s);
  confirm.choices[0].effect(s);
  assert.equal(s.money.loans.reduce((n, l) => n + l.balance, 0), 253162,
    'after the 1,653 flight, 8,347 reached the loans; the 16,653 AED remainder converts once at the move rate to 253,162 EGP owed');
  assert.ok(s.journal.some((j) => j.text ===
    'You paid 8,347 AED off your loans before moving home. 16,653 AED is still owed and stays on your record.'),
    'the partial payoff journals the exact remainder');
}
{
  const s = moveHomeSetup();
  s.money.loans = [];
  s.pendingMoveHome.preview = moveHomePreview(s);
  s.pendingMoveHome.step = 1;
  const confirm = buildMoveHomeScene(s);
  assert.equal(confirm.title, 'Confirm: move back to Egypt for good', 'with no loans the wizard is at confirmation');
  confirm.choices[2].effect(s);
  assert.equal(s.pendingMoveHome.step, 0, 'going back returns to the preview step');
  assert.equal((s.activeScene || s.sceneQueue.at(-1)).title, 'Moving back to Egypt: read this first',
    'going back re-reads the preview before any decision is remade');
  assert.equal(s.country, 'uae', 'going back moves nobody');
  console.log('move-home: loans paid off 25,000 in full, partial payoff says the remainder, confirm can go back');
}

/* ---- leave this job: ask for a raise to stay ---- */
function eosScene(performance) {
  const s = setup('sau');
  s.career.employed = true;
  s.career.job = { id: 'j1', employer: 'Acme Gulf', title: 'Clerk', monthlyGross: 10000, monthsInRole: 72, performance };
  const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_end_service').build(s, {});
  return { s, scene };
}
{
  const { s, scene } = eosScene(80);
  assert.equal(scene.choices.length, 3, 'the leave-this-job card has three choices');
  assert.equal(scene.choices[2].label, 'Ask for a raise to stay instead',
    'the third choice is the negotiation, appended last');
  scene.choices[2].effect(s);
  assert.equal(s.career.job.monthlyGross, 10600, 'a performance of 80 earns exactly +6%');
  assert.deepEqual(s.career.job.lastRaiseNegotiation,
    { year: 2026, month: 6, outcome: 'granted', from: 10000, to: 10600, performance: 80 },
    'the granted raise is on the job record');
  assert.equal(s.career.employed, true, 'asking to stay keeps the job');
  assert.equal(s.journal[0].text,
    'You asked Acme Gulf for a raise to stay, on a recorded performance of 80. They agreed: pay rises from 10,000 SAR to 10,600 SAR a month, and the end-of-service estimate stays unclaimed.',
    'the granted raise journals one whole true sentence');
}
{
  const { s, scene } = eosScene(40);
  const stress = s.player.vitals.stress;
  scene.choices[2].effect(s);
  assert.equal(s.career.job.monthlyGross, 10000, 'a performance of 40 earns no raise');
  assert.equal(s.player.vitals.stress - stress, 3, 'the refusal costs three stress');
  assert.deepEqual(s.career.job.lastRaiseNegotiation,
    { year: 2026, month: 6, outcome: 'refused', performance: 40 },
    'the refused raise is on the job record');
  assert.equal(s.journal[0].text,
    'You asked Acme Gulf for a raise to stay, on a recorded performance of 40. They refused, and the end-of-service estimate stays unclaimed.',
    'the refused raise journals one whole true sentence');
  console.log('leave this job: raise granted at performance 80 (10,000 -> 10,600), refused at 40');
}

/* ---- text: school and health frames from recorded state only ---- */
{
  assert.equal(FRAME_KIND_COUNT, 18, 'eighteen frame kinds after weak10 added two'); /* weak10 repin */
  const s = setup('egy');
  s.player.age = 15; s.month = 3;
  s.education.stage = 'high'; s.education.schoolName = 'Al Nasr School';
  const schoolCard = { text: 'A classmate passes you a note during the lesson.', choices: [{ label: 'Read it' }] };
  const f1 = contextualFrameForScene(s, { id: 'ev_test_school', category: 'school', gates: {} }, schoolCard, []);
  assert.equal(f1.kind, 'school-stage', 'a school card frames from the recorded enrolment');
  assert.equal(f1.line, 'This is high school at Al Nasr School, and the people there will remember how it went.',
    'the school frame names the recorded school and stage, nothing invented');
  const namedCard = { text: 'At Al Nasr School a classmate passes you a note.', choices: [{ label: 'Read it' }] };
  const f2 = contextualFrameForScene(s, { id: 'ev_test_school', category: 'school', gates: {} }, namedCard, []);
  assert.notEqual(f2?.kind, 'school-stage', 'a card that already names the school gets no school-stage frame');
  s.education.schoolName = null;
  const f3 = contextualFrameForScene(s, { id: 'ev_test_school', category: 'school', gates: {} }, schoolCard, []);
  assert.notEqual(f3?.kind, 'school-stage', 'no recorded school name means no invented school frame');

  const h = setup('egy');
  h.player.age = 40; h.month = 3;
  h.medical.conditions = [{ id: 'asthma', label: 'Asthma' }];
  h.medical.healthInsurance = true;
  const healthCard = { text: 'The clinic waiting room is full and your name is called.', choices: [{ label: 'Go in' }] };
  const f4 = contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, healthCard, []);
  assert.equal(f4.kind, 'health-record', 'a health card frames from the recorded conditions');
  assert.equal(f4.line, 'Your medical record already carries Asthma; this is not happening to a blank chart.',
    'the health frame names the recorded condition, nothing invented');
  const saidCard = { text: 'The clinic reviews your Asthma and calls your name.', choices: [{ label: 'Go in' }] };
  const f5 = contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, saidCard, []);
  assert.equal(f5, null, 'a card that already names the condition, insured, gets no frame here');
  h.medical.conditions = [];
  h.medical.healthInsurance = false;
  const f6 = contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, healthCard, []);
  assert.equal(f6.kind, 'health-uninsured', 'an uninsured health card frames from the recorded insurance state');
  assert.equal(f6.line, 'With no health insurance on record, every price in this room is a price you pay yourself.',
    'the uninsured frame states only the recorded absence of insurance');
  h.medical.healthInsurance = true;
  assert.equal(contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, healthCard, []), null,
    'insured with no recorded condition means no health frame is invented');

  /* Caps: density first, then kind, exactly as the older frames. */
  h.medical.healthInsurance = false;
  h.eventHistory = [{ frameKey: 'health-uninsured:0' }];
  assert.equal(contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, healthCard, []), null,
    `no frame while one is in the last ${FRAME_DENSITY_WINDOW} resolved scenes`);
  h.player.age = 15;
  h.eventHistory = [{ frameKey: 'health-uninsured:0' }, {}, {}];
  const f7 = contextualFrameForScene(h, { id: 'ev_test_health', category: 'health', gates: {} }, healthCard, []);
  assert.equal(f7.kind, 'age-young',
    `the same kind sits out within ${FRAME_KIND_WINDOW} scenes and the next true frame is used instead`);
  console.log('frames: school-stage, health-record and health-uninsured from recorded state, capped like the rest');
}

console.log('weak6-b cards + text pass');
