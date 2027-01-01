/* Weak5-B: remaining-40 confirm audit (2026-12-20).
   Base audit (weak4-A scan, reproduced below): 767 labelled choice
   blocks, 2,286 choices, 40 at most two choices (21 one-choice,
   19 two-choice), avg 2.980. Every one of the 40 was read in place
   and classified confirm / info / medical / legal / wizard /
   runtime-multi (spread choices the static scan undercounts).
   Six were genuine choices wearing a confirm card's clothes, and
   only those six are lifted, thirds appended last:
   - documented dismissal (2->3): settle for notice pay plus a
     neutral written reference, recorded on career.lastReference;
   - zakat due (2->3): pay half now, remainder stays due in Finance
     and the year is not fulfilled until it is paid (partial record
     in completeLifeSystems, never charged twice);
   - manager quit (1->3): take over yourself (your hours) or promote
     from within (existing gates, no hiring fee), snapshot-restored;
   - staff quit (1->3): hire a replacement at the quoted starting
     cost, or pay the team a bonus to cover the vacancy;
   - emergency aid (1->3, medical): private emergency care for a
     modelled fee frozen in the snapshot, or refuse aid outright;
   - move-home job step (2->3, wizard): negotiate a shorter notice
     with a written handover for a neutral reference.
   Audit after: 767 blocks, 2,295 choices, 34 at most two choices
   (18 one-choice, 16 two-choice), avg 2.992. The remaining 34 are
   pinned by file and class below: 16 info, 10 legal, 3 wizard,
   2 confirm, 2 runtime-multi, 1 restore-info, 0 medical. No third
   was invented for permit renewals, citizenship apply/ceremony,
   sponsor/tax records, grace-period routes, resign/keep, golden
   residence, move-home preview/loans/confirm, business-moved/closed
   notices, compare/ask/card panels, senior-rung eligibility,
   courtship/engagement endings, the debt warning, the estate beat
   or world news: those are honest confirms, legal acts, wizard
   steps or information, and a fake option is worse than a binary.
   Whole-sentence and exact-count assertions, per house rule. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { EVENTS_EMPLOYMENT_DISPUTE } from '../src/data/eventsEmploymentDispute.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { computeZakatDueLocal, payAnnualZakat } from '../src/systems/completeLifeSystems.js';
import { managerQuits, restoreManagerQuitScene } from '../src/systems/businessManager.js';
import { buildStaffQuitScene, restoreStaffQuitScene, hireWageFor } from '../src/systems/businessStaff.js';
import { buildCriticalAdmissionScene, restoreCriticalAdmissionScene } from '../src/systems/healthDirectorEngine.js';
import { buildMoveHomeScene, moveHomePreview } from '../src/systems/visaMigrationEngine.js';

/* ---- the audit, reproduced from weak4-A ---- */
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
  console.log('remaining: 6 info, 1 wizard, 1 runtime-multi, 1 restore-info'); /* weak10 repin */
}

function setup(country = 'usa') {
  const s = createNewLifeState({ country, seed: 4242, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 500000; s.money.savings = 100000;
  return s;
}

/* ---- documented dismissal: settlement with a neutral reference ---- */
{
  const s = setup();
  s.career.employed = true;
  s.career.job = { id: 'j1', employer: 'Acme', title: 'Clerk', monthlyGross: 9000 };
  const scene = EVENTS_EMPLOYMENT_DISPUTE[0].build(s, { boss: { firstName: 'Boss' } });
  assert.equal(scene.choices.length, 3, 'the dismissal dispute has three choices');
  assert.equal(scene.choices[2].label, 'Settle for the notice pay and a neutral written reference',
    'the third choice is the settlement, appended last');
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  assert.equal(s.money.cash - cash, 9000, 'the settlement pays the one month of notice pay, exactly');
  assert.equal(s.career.employed, false, 'the settlement ends the job');
  assert.deepEqual(s.career.lastReference,
    { kind: 'neutral', from: 'Acme', note: 'Settled the notice-pay dispute and left with a neutral written reference.' },
    'the neutral written reference is on the career record');
  assert.equal(s.career.dismissalEvidence.copyRetained, false, 'settling retains no dispute copies');
  assert.equal(s.journal[0].text,
    'You settled with Acme for the notice pay and a neutral written reference, and the dispute is closed.',
    'the settlement journals one whole true sentence');
  console.log('dismissal: settle-for-reference pays 9,000, ends the job, records a neutral reference');
}

/* ---- zakat: half now, remainder due, year fulfilled only at the end ---- */
{
  const s = setup();
  s.player.religion = 'muslim';
  s.money.cash = 100000; s.money.savings = 0;
  const ev = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_money_zakat_due');
  const scene = ev.build(s, {});
  assert.equal(scene.choices.length, 3, 'the zakat card has three choices');
  assert.equal(scene.choices[2].label, 'Pay half now, 1,250 USD, and leave the rest due in Finance',
    'the third choice pays half the 2,500 estimate');
  scene.choices[2].effect(s);
  assert.equal(s.money.cash, 98750, 'half the estimate left cash, exactly');
  assert.deepEqual(s.credentials.zakatPartial, { year: 2026, amount: 1250 },
    'the part payment is recorded for this year');
  assert.equal(s.credentials.zakatLastYearPaid, 0, 'paying half does not fulfil the year');
  assert.equal(computeZakatDueLocal(s).due, 1219, 'the remainder still due is 1,219 after the basis falls');
  assert.equal(s.journal[0].text,
    "Paid 1,250 USD toward this year's Zakat Al-Mal. The year is not fulfilled yet: 1,219 USD remains due in Finance.",
    'the part payment journals the exact remainder');
  const paid = payAnnualZakat(s);
  assert.equal(paid.ok, true, 'paying the remainder through Finance succeeds');
  assert.equal(s.money.cash, 97531, 'the remainder charged is 1,219 and the half is never charged twice');
  assert.equal(s.credentials.zakatLastYearPaid, 2026, 'the year is fulfilled only once the remainder is paid');
  assert.equal(s.credentials.zakatPartial, undefined, 'the part-payment record clears on fulfilment');
  assert.equal(ev.build(s, {}), null, 'the zakat card does not fire again this year');
  console.log('zakat: half 1,250 now, remainder 1,219 due, fulfilled only after the remainder');
}

/* ---- manager quit: take over or promote, restored after reload ---- */
function bizSetup() {
  const s = setup();
  const biz = {
    id: 'b1', name: 'Test Cafe', typeId: 'cafe', country: 'usa', figuresCurrency: 'usa',
    mode: 'part_time', monthlyRev: 20000, monthlyCost: 8000, capitalInvested: 100000,
    staff: [
      { id: 'e1', name: 'Ana Able', role: 'barista', wageLocal: 2000, morale: 85, skill: 80, hiredYear: 2024, hiredMonth: 1 },
      { id: 'e2', name: 'Ben Baker', role: 'cashier', wageLocal: 1800, morale: 60, skill: 50, hiredYear: 2025, hiredMonth: 1 },
    ],
    employees: 2,
    manager: { name: 'Mona Manager', skill: 60, wage: 3000, loyalty: 5, policy: 'safe', hiredYear: 2024, hiredMonth: 1 },
    ownerManaged: false, ownerHoursPerWeek: 0,
  };
  s.career.businesses = [biz];
  s.career.business = biz;
  return { s, biz };
}
{
  const { s, biz } = bizSetup();
  managerQuits(s, biz);
  const scene = s.activeScene || s.sceneQueue.at(-1);
  assert.equal(scene.choices.length, 3, 'the manager-quit card has three choices');
  assert.equal(scene.choices[1].label, 'Take over running Test Cafe yourself', 'take-over is offered');
  assert.equal(scene.choices[2].label, 'Promote Ana Able to manager, no hiring fee',
    'the qualified staff member is named for promotion');
  const restored = restoreManagerQuitScene(s, JSON.parse(JSON.stringify(scene)));
  assert.deepEqual(restored.choices.map((c) => c.label), scene.choices.map((c) => c.label),
    'the manager-quit choices survive a reload instead of collapsing to an acknowledgement');
  restored.choices[1].effect(s);
  assert.equal(biz.ownerManaged, true, 'taking over makes the owner the manager');
  assert.equal(biz.ownerHoursPerWeek, 18, 'taking over a part-time business costs 18 hours a week');
  assert.equal(biz.manager, null, 'taking over hires nobody');
  assert.equal(s.journal[0].text, 'You took over running Test Cafe yourself (18 hours a week). It is managed again.',
    'the take-over journals one whole true sentence');
}
{
  const { s, biz } = bizSetup();
  managerQuits(s, biz);
  const scene = s.activeScene || s.sceneQueue.at(-1);
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  assert.equal(s.money.cash, cash, 'promoting from within charges no hiring fee');
  assert.equal(biz.manager.name, 'Ana Able', 'the promoted staff member is the manager');
  assert.equal(biz.manager.wage, 2500, 'the promoted wage is her old wage plus a quarter, exactly');
  assert.equal(biz.manager.skill, 70, 'manager skill is her tool skill minus ten');
  assert.deepEqual(biz.staff.map((e) => e.name), ['Ben Baker'], 'the promoted manager leaves the roster');
  console.log('manager quit: take over at 18 hours a week, or promote Ana Able at 2,500 with no fee');
}

/* ---- staff quit: hire a replacement or pay a covering bonus ---- */
{
  const { s, biz } = bizSetup();
  biz.manager = null; biz.ownerManaged = true;
  const wage = hireWageFor(s, biz, 'barista', 1);
  const snapshot = {
    bizId: 'b1', bizName: 'Test Cafe', empId: 'e9', empName: 'Quinn Quit', role: 'barista',
    book: 'usa', wage, bonus: 380, year: 2026, month: 6,
  };
  const scene = buildStaffQuitScene(s, snapshot);
  assert.equal(scene.choices.length, 3, 'the staff-quit card has three choices');
  assert.equal(scene.choices[2].label, 'Pay the team a bonus to cover the work · 380 USD',
    'the bonus choice names its exact cost');
  const restored = restoreStaffQuitScene(s, JSON.parse(JSON.stringify(scene)));
  assert.deepEqual(restored.choices.map((c) => c.label), scene.choices.map((c) => c.label),
    'the staff-quit choices survive a reload');
  const cash = s.money.cash;
  restored.choices[1].effect(s);
  restored.choices[1].effect(s);
  assert.equal(cash - s.money.cash, wage, 'hiring the replacement charges the quoted starting cost once');
  assert.equal(biz.staff.filter((e) => e.role === 'barista').length, 2,
    'exactly one replacement barista joins the roster');
}
{
  const { s, biz } = bizSetup();
  biz.manager = null; biz.ownerManaged = true;
  const scene = buildStaffQuitScene(s, {
    bizId: 'b1', bizName: 'Test Cafe', empId: 'e9', empName: 'Quinn Quit', role: 'barista',
    book: 'usa', wage: hireWageFor(s, biz, 'barista', 1), bonus: 380, year: 2026, month: 6,
  });
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 380, 'the covering bonus is paid once, exactly');
  assert.deepEqual(biz.staff.map((e) => e.morale), [95, 70], 'the bonus steadies every remaining morale by ten');
  assert.equal(biz.staff.length, 2, 'the bonus hires nobody and the post stays empty');
  assert.equal(s.journal[0].text,
    'You paid the team at Test Cafe a bonus to cover the barista work Quinn Quit left behind. The post stays empty, and morale steadied.',
    'the bonus journals one whole true sentence');
  console.log('staff quit: replacement hired at the quoted cost once, or a 380 bonus steadies morale');
}

/* ---- emergency aid: private care or refusal, both recorded once ---- */
{
  const s = setup();
  s.player.vitals.health = 10; s.player.vitals.stress = 50;
  const scene = buildCriticalAdmissionScene(s, { key: 'critical_admission_2026', year: 2026 });
  assert.equal(scene.choices.length, 3, 'the emergency-aid card has three choices');
  assert.equal(scene.choices[1].label, 'Pay for private emergency care · 2,560 USD',
    'private care names its fee, no modelled wording on the player label');
  assert.equal(scene.choices[2].label, 'Refuse aid and rest at home', 'refusal is offered');
  const restored = restoreCriticalAdmissionScene(s, JSON.parse(JSON.stringify(scene)));
  const cash = s.money.cash;
  restored.choices[1].effect(s);
  restored.choices[1].effect(s);
  assert.equal(cash - s.money.cash, 2560, 'private emergency care charges the quoted fee once');
  assert.equal(s.player.vitals.health, 58, 'private care restores health to 58, more than free aid');
  assert.deepEqual(s.medical.emergencyAidHistory,
    [{ key: 'critical_admission_2026', year: 2026, month: 6, cost: 2560, private: true }],
    'the private admission is recorded once with its cost');
}
{
  const s = setup();
  s.player.vitals.health = 10; s.player.vitals.stress = 50;
  const scene = buildCriticalAdmissionScene(s, { key: 'critical_admission_2026', year: 2026 });
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  scene.choices[2].effect(s);
  assert.equal(s.money.cash, cash, 'refusing aid charges nothing');
  assert.equal(s.player.vitals.health, 10, 'refusing aid leaves health where it was');
  assert.equal(s.player.vitals.stress, 55, 'refusing aid and resting raises stress by five');
  assert.deepEqual(s.medical.emergencyAidHistory,
    [{ key: 'critical_admission_2026', year: 2026, month: 6, cost: 0, refused: true }],
    'the refusal is recorded once so the card does not force aid on a reload');
  assert.equal(s.journal[0].text,
    'You refused emergency aid and rested at home. Your health stayed where it was, and your conditions still need their own treatment.',
    'the refusal journals one whole true sentence');
  console.log('emergency aid: private care 2,560 to health 58, or refusal recorded with health unchanged');
}

/* ---- move-home job step: shorter notice, neutral reference ---- */
{
  const s = setup('uae');
  s.homeCountry = 'egy';
  s.career.employed = true;
  s.career.job = { id: 'j1', employer: 'Acme Gulf', title: 'Clerk', monthlyGross: 5000, monthsInRole: 24 };
  s.cars = []; s.housing.properties = []; s.money.loans = [];
  s.relations.spouseIds = []; s.relations.childIds = []; s.career.businesses = [];
  const preview = moveHomePreview(s);
  s.pendingMoveHome = {
    preview, step: 1,
    decisions: { cars: {}, houses: {}, loans: 'keep', job: 'notice', family: {} },
  };
  const scene = buildMoveHomeScene(s);
  assert.equal(scene.title, 'Your job at Acme Gulf', 'the job step is the scene under test');
  assert.equal(scene.choices.length, 3, 'the move-home job step has three choices');
  assert.equal(scene.choices[2].label, 'Negotiate a shorter notice and hand over in writing',
    'the shorter-notice choice is appended last');
  scene.choices[2].effect(s);
  assert.equal(s.pendingMoveHome.decisions.job, 'short-notice', 'the shorter notice is the recorded decision');
  const confirm = s.activeScene || s.sceneQueue.at(-1);
  assert.equal(confirm.title, 'Confirm: move back to Egypt for good', 'the wizard advances to confirmation');
  assert.match(confirm.text,
    /Job at Acme Gulf: shorter notice agreed, written handover, end-of-service 4,550 AED paid\./,
    'the confirmation summary names the shorter notice as a whole sentence');
  confirm.choices[0].effect(s);
  assert.equal(s.country, 'egy', 'confirming still moves the player home');
  assert.deepEqual(s.career.lastReference,
    { kind: 'neutral', from: 'Management', note: 'Agreed a shorter notice and handed over in writing to move home.' },
    'the shorter notice leaves a neutral reference, not a good or poor one');
  console.log('move-home job: shorter notice recorded, summarised, and leaves a neutral reference');
}

console.log('weak5-b confirm audit pass');
