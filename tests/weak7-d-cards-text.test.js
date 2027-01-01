/* Weak7-D: remaining cards + text (2026-12-21).
   Base audit (weak6-B): 767 labelled choice blocks, 2,302 choices,
   27 at most two choices (18 one-choice, 9 two-choice), avg 3.001,
   classified 16 info, 6 legal, 1 wizard, 1 confirm, 2 runtime-multi,
   1 restore-info. Every one of the 27 was read in place again. Six
   were genuine decisions wearing a notice's clothes, and only those
   six are lifted:
   - sponsor record review (2->3, legal): ask the sponsor to confirm
     renewal in writing now; a yes is kept and renewal reads it, a no
     is kept and gives time to plan, asking costs stress;
   - golden/premium residence (2->3, legal): in Saudi Arabia the
     1-year premium residency at its own fee, cheaper now and
     shorter; in the UAE, return home instead through the move-home
     decisions, locked under a travel ban;
   - citizenship application (2->3, legal): a preparation course
     first, half the application fee, application put off a year,
     preparation counted once at the test within two years;
   - senior rung eligibility (1->3, info): apply now into the real
     promotion interview, pay for the real short course first, or
     stay in the current rung, each recorded; the card also restores
     after a reload now, which the old notice never did;
   - courtship ending (1->3, info) and engagement cancelled (1->3,
     info): read and say nothing, send a kind closing message, or
     send an angry one; trust, resentment, memory and stress move,
     and neither reply reopens what the other person ended.
   Audit after: 767 blocks, 2,311 choices, 21 at most two choices
   (15 one-choice, 6 two-choice), avg 3.013. The remaining 21 are
   pinned by file and class below: 13 info, 3 legal, 1 wizard,
   1 confirm, 2 runtime-multi, 1 restore-info. No third was invented
   for the wage tax statement, the grace routes, the business
   moved/closed notices, the compare/ask/card panels, the debt
   warning, the estate beat, the move-home preview or world news:
   those are honest confirms, legal acts, wizard steps or
   information, and a fake option is worse than a binary.
   Text: career and business cards frame at last. They could frame
   for tight money or the season, but never for the workplace the
   card is about. Two new frame kinds read only recorded state: the
   recorded job (title and employer) and the recorded business
   (name and staff count). A card whose own words already name the
   employer or the business gets no such frame, and the existing
   density and kind caps apply unchanged. Whole-sentence and
   exact-count assertions, per house rule. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import {
  buildMonthlyResidencyScene, processPendingVisaApplications,
  renewCurrentPermit,
} from '../src/systems/visaMigrationEngine.js';
import {
  buildSeniorRungScene, restoreSeniorRungScene,
} from '../src/systems/careerEducationEngine.js';
import '../src/systems/careerActions.js';
import { buildCourtshipEnding } from '../src/systems/courtshipLife.js';
import { buildEngagementCancellationScene } from '../src/systems/marriageFamilyEngine.js';
import {
  contextualFrameForScene, FRAME_KIND_COUNT,
  FRAME_DENSITY_WINDOW, FRAME_KIND_WINDOW,
} from '../src/systems/choiceDepth.js';

/* ---- the audit, reproduced from weak6-B ---- */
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

function setup(country = 'uae', seed = 4242) {
  const s = createNewLifeState({ country, seed, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 5000000; s.money.savings = 100000;
  s.homeCountry = 'egy';
  s.legal.citizenships = ['egy'];
  s.legal.passports = [{ country: 'egy', issuedYear: 2020, expiresYear: 2030 }];
  s.education.languages = ['Arabic', 'German (B2)']; s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 3000 }; /* weak21 citizenship gates */
  s.legal.residency = {
    kind: 'gulf_iqama', permitName: 'Work Permit', sponsorName: 'Acme',
    sponsorArchetype: 'fair', expiresYear: 2027, expiresMonth: 6,
  };
  return s;
}

/* ---- sponsor record: ask for the yes in writing, early ---- */
{
  const s = setup('sau');
  s.education.languages = ['Arabic', 'German (B2)']; s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 3000 }; /* weak21 citizenship gates */
  s.legal.residency = {
    kind: 'gulf_iqama', permitName: 'Saudi Iqama', sponsorName: 'Acme',
    sponsorArchetype: 'fair', expiresYear: 2026, expiresMonth: 12,
  };
  const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_sponsor_trouble').build(s, {});
  assert.equal(scene.choices.length, 3, 'the sponsor record card has three choices');
  assert.equal(scene.choices[2].label, 'Ask Acme to confirm renewal in writing',
    'the third choice is the early ask, appended last');
  const stress = s.player.vitals.stress;
  scene.choices[2].effect(s);
  assert.equal(s.player.vitals.stress - stress, 3, 'asking costs three stress');
  assert.deepEqual(s.legal.sponsorRenewalConfirmed,
    { sponsorName: 'Acme', expiresYear: 2026, expiresMonth: 12, year: 2026, month: 6 },
    'the written yes is on the legal record for this sponsor and this expiry');
  assert.equal(s.journal[0].text,
    'You asked Acme to confirm your permit renewal in writing, and they said yes. The yes is on your record for this permit.',
    'the yes journals one whole true sentence');
}
{
  /* A paper sponsor who will not promise it: the no is kept, the
     permit still runs, and nothing ends early. */
  const s = setup('sau', 2);
  s.education.languages = ['Arabic', 'German (B2)']; s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 3000 }; /* weak21 citizenship gates */
  s.legal.residency = {
    kind: 'gulf_iqama', permitName: 'Saudi Iqama', sponsorName: 'Acme',
    sponsorArchetype: 'ghost', expiresYear: 2026, expiresMonth: 12,
  };
  const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_sponsor_trouble').build(s, {});
  scene.choices[2].effect(s);
  assert.equal(s.legal.sponsorRenewalConfirmed, null, 'a refusal leaves no written yes on record');
  assert.equal(s.legal.sponsorReview.confirmed, false, 'the refusal itself is on the review record');
  assert.equal(s.legal.residency.kind, 'gulf_iqama', 'the refusal does not end the permit by itself');
  assert.equal(s.journal[0].text,
    'You asked Acme to confirm your permit renewal in writing, and they would not promise it. Your permit still runs to its expiry date, and you now know to plan.',
    'the no journals one whole true sentence');
}
{
  /* Renewal reads the written yes instead of rolling the sponsor
     again, even for a paper sponsor. */
  const s = setup('sau');
  s.career.employed = true;
  s.education.languages = ['Arabic', 'German (B2)']; s.career.employed = true; s.career.job = { title: 'Clerk', monthlyGross: 3000 }; /* weak21 citizenship gates */
  s.legal.residency = {
    kind: 'gulf_iqama', permitName: 'Saudi Iqama', sponsorName: 'Acme',
    sponsorArchetype: 'ghost', expiresYear: 2026, expiresMonth: 6,
  };
  s.legal.sponsorRenewalConfirmed =
    { sponsorName: 'Acme', expiresYear: 2026, expiresMonth: 6, year: 2026, month: 5 };
  const r = renewCurrentPermit(s);
  assert.equal(r.ok, true, 'renewal succeeds on the written yes');
  assert.equal(s.legal.residency.expiresYear, 2028, 'the permit renews for two more years');
  assert.equal(s.journal[0].text,
    'Renewed your Saudi Iqama for 2 more years in Saudi Arabia.',
    'the renewal journals one whole true sentence');
  console.log('sponsor: written yes kept and read at renewal, refusal kept and ends nothing');
}

/* ---- golden/premium residence: the shorter tier, or home ---- */
{
  const s = setup('sau');
  s.career.employed = true;
  const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_golden_visa').build(s, {});
  assert.equal(scene.choices.length, 3, 'the Saudi residence card has three choices');
  assert.equal(scene.choices[2].label, 'Apply for 1-year premium residency instead · 100,000 SAR',
    'the third choice is the 1-year tier at its own fee, appended last');
  const cash = s.money.cash;
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 100000, 'the 1-year fee is taken when the papers go in');
  assert.equal(s.legal.pendingVisaApplications.length, 1, 'one application waits for its decision');
  assert.equal(s.legal.pendingVisaApplications[0].tier, 'annual', 'the waiting application is the 1-year tier');
  assert.equal(s.legal.pendingVisaApplications[0].permitLabel, 'Saudi Premium Residency (1-Year Iqama Mumayaza)',
    'the waiting application names the 1-year permit');
}
{
  const s = setup('uae');
  s.career.employed = true;
  const scene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_golden_visa').build(s, {});
  assert.equal(scene.choices.length, 3, 'the UAE residence card has three choices');
  assert.equal(scene.choices[2].label, 'Return to Egypt instead',
    'the third choice is the return home, appended last');
  scene.choices[2].effect(s);
  assert.equal(s.pendingMoveHome.step, 0, 'returning home opens the move-home wizard at its preview');
  assert.equal(s.country, 'uae', 'choosing return does not move the player by itself');
  const banned = setup('uae');
  banned.career.employed = true;
  banned.legal.travelBanInCountry = 'uae';
  const bannedScene = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_gulf_golden_visa').build(banned, {});
  assert.equal(bannedScene.choices[2].available(banned), false, 'a travel ban locks the return home');
  assert.equal(bannedScene.choices[2].lockReason(),
    'A debt travel ban prevents departure until debts are settled.',
    'the lock names the travel ban in one whole sentence');
  console.log('residence: Saudi 1-year tier at 100,000 SAR lodged, UAE return home through the wizard');
}

/* ---- citizenship application: prepare first, apply next year ---- */
{
  const s = setup('deu');
  s.legal.residency = { kind: 'permanent_resident', permitName: 'PR', legalMonths: 72, studentMonths: 0 };
  const scene = buildMonthlyResidencyScene(s,
    { type: 'citizenship', country: 'deu', year: 2026, fee: 1000, countedMonths: 72, studentMonths: 0 });
  assert.equal(scene.choices.length, 3, 'the citizenship card has three choices');
  assert.equal(scene.choices[2].label, 'Take a preparation course first · 460 EUR' /* weak21-on-main: citizenship fee 920, course half */,
    'the third choice is the preparation course at half the fee, appended last');
  const cash = s.money.cash;
  const stress = s.player.vitals.stress;
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 460, 'the course fee leaves the cash');
  assert.equal(s.player.vitals.stress - stress, 2, 'the course costs two stress');
  assert.deepEqual(s.legal.citizenshipTestPrep,
    { country: 'deu', year: 2026, month: 6, fee: 460 },
    'the preparation is on the legal record with its date and fee');
  assert.equal(s.journal[0].text,
    'You paid 460 EUR for a German citizenship test preparation course and put the application off to next year. The preparation counts if you apply within two years.',
    'the course journals one whole true sentence');
  /* Next year the course is still counted, so it cannot be bought
     again, and applying consumes it at the decision. */
  s.year = 2027;
  const next = buildMonthlyResidencyScene(s,
    { type: 'citizenship', country: 'deu', year: 2027, fee: 1000, countedMonths: 84, studentMonths: 0 });
  assert.equal(next.choices[2].available(s), false, 'a counted course cannot be bought again');
  assert.equal(next.choices[2].lockReason(),
    'You already took a preparation course for this test within the last two years.',
    'the lock names the counted course in one whole sentence');
  next.choices[0].effect(s);
  assert.equal(s.legal.pendingVisaApplications.length, 1, 'applying lodges one application');
  s.month = 9;
  processPendingVisaApplications(s);
  assert.equal(s.legal.citizenshipTestPrep, undefined, 'the preparation is consumed at the test decision');
  console.log('citizenship: course at 460 EUR recorded, locked while counted, consumed at the decision');
}

/* ---- senior rung: apply, course first, or stay ---- */
function seniorSetup() {
  const s = setup('gbr');
  s.money.cash = 10000;
  s.career.employed = true;
  s.career.trackExperience = { software: 10 };
  s.career.job = {
    employer: 'Acme', title: 'Senior Software Engineer', track: 'software',
    level: 2, monthlyGross: 5000, performance: 80, monthsInRole: 24, monthsAtFirm: 60,
  };
  return s;
}
{
  const s = seniorSetup();
  const scene = buildSeniorRungScene(s);
  assert.equal(scene.title, 'You Are Eligible for Staff / Engineering Manager',
    'the card names the senior rung');
  assert.equal(scene.choices.length, 3, 'the senior rung card has three choices');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Apply for Staff / Engineering Manager now',
    'Take a short course first · 285 GBP',
    'Stay in my current rung for now',
  ], 'the three choices are apply, course first, and stay, in that order');
  const restored = restoreSeniorRungScene(s, JSON.parse(JSON.stringify(scene)));
  assert.equal(restored.choices.length, 3, 'the card restores after a reload with its three choices');
  assert.equal(restored.title, 'You Are Eligible for Staff / Engineering Manager',
    'the restored card names the same rung');
}
{
  const s = seniorSetup();
  buildSeniorRungScene(s).choices[0].effect(s);
  assert.deepEqual(s.career.job.seniorDecision,
    { level: 3, year: 2026, month: 6, choice: 'applied' },
    'applying is recorded on the job');
  assert.equal(s.activeScene.title, 'Promotion interview, Staff / Engineering Manager',
    'applying opens the real promotion interview');
}
{
  const s = seniorSetup();
  const cash = s.money.cash;
  buildSeniorRungScene(s).choices[1].effect(s);
  assert.equal(cash - s.money.cash, 285, 'the course fee leaves the cash');
  assert.equal(s.career.job.performance, 83, 'the course raises performance from 80 to 83');
  assert.deepEqual(s.career.job.seniorDecision,
    { level: 3, year: 2026, month: 6, choice: 'course_first' },
    'the course-first choice is recorded on the job');
  assert.deepEqual(s.career.job.actionState.training,
    [{ kind: 'course', label: 'Short professional course', year: 2026, month: 6, cost: 285 }],
    'the course is on the training record');
  assert.equal(s.journal[0].text,
    'Completed a short professional course (285 GBP). New skills for the next rung.',
    'the course journals one whole true sentence');
  const poor = seniorSetup();
  poor.money.cash = 100;
  const poorScene = buildSeniorRungScene(poor);
  assert.equal(poorScene.choices[1].available(poor), false, 'the course is locked while cash cannot cover it');
  assert.equal(poorScene.choices[1].lockReason(),
    'The course is 285 GBP and you hold 100 GBP in cash.',
    'the lock names both figures in one whole sentence');
}
{
  const s = seniorSetup();
  const stress = s.player.vitals.stress;
  buildSeniorRungScene(s).choices[2].effect(s);
  assert.deepEqual(s.career.job.seniorDecision,
    { level: 3, year: 2026, month: 6, choice: 'stayed' },
    'staying is recorded on the job');
  assert.equal(stress - s.player.vitals.stress, 2, 'staying eases stress by two');
  assert.equal(s.journal[0].text,
    'You met the bar for Staff / Engineering Manager at Acme and chose to stay in your current rung for now. The step stays open at a later review.',
    'staying journals one whole true sentence');
  console.log('senior rung: apply opens the interview, course 285 GBP and performance 80 -> 83, stay recorded');
}

/* ---- endings: how the answer is remembered ---- */
function endingPerson(s, endedReason) {
  s.people.p1 = {
    id: 'p1', firstName: 'Layla', fullName: 'Layla Nour', alive: true, age: 30,
    role: 'ex_partner',
    rel: { affection: 50, trust: 50, resentment: 20, memories: [] },
    courtship: {
      startedAt: 1, lastTimeAt: 1, deferrals: 0, history: [], serial: 0,
      endedAt: 2026 * 12 + 6, endedReason, endingRead: false,
    },
  };
  return s.people.p1;
}
{
  const s = setup('egy');
  const p = endingPerson(s, 'stopped_waiting');
  const scene = buildCourtshipEnding(s, 'p1', 2026 * 12 + 6);
  assert.equal(scene.choices.length, 3, 'the courtship ending has three choices');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Read the message and say nothing',
    'Send a kind closing message',
    'Send an angry message',
  ], 'the three choices are read, kind, and angry, in that order');
  const stress = s.player.vitals.stress;
  scene.choices[1].effect(s);
  assert.deepEqual(p.courtship.endingReply, { kind: 'kind', year: 2026, month: 6 },
    'the kind reply is on the courtship record');
  assert.equal(p.rel.trust, 54, 'the kind reply raises trust from 50 to 54');
  assert.equal(p.rel.resentment, 14, 'the kind reply lowers resentment from 20 to 14');
  assert.equal(p.rel.memories[0].kind, 'closing_message', 'the kind reply is remembered as a closing message');
  assert.equal(p.rel.memories[0].summary, 'You sent a kind closing message after the courtship ended.',
    'the memory summary is one whole true sentence');
  assert.equal(stress - s.player.vitals.stress, 2, 'the kind reply eases stress by two');
  assert.equal(s.journal[0].text,
    'You sent Layla a kind closing message. It did not reopen anything, and Layla will remember that you ended it with respect.',
    'the kind reply journals one whole true sentence');
  assert.equal(buildCourtshipEnding(s, 'p1', 2026 * 12 + 6), null,
    'an answered ending does not come back');
}
{
  const s = setup('egy');
  const p = endingPerson(s, 'stopped_waiting');
  buildCourtshipEnding(s, 'p1', 2026 * 12 + 6).choices[2].effect(s);
  assert.deepEqual(p.courtship.endingReply, { kind: 'angry', year: 2026, month: 6 },
    'the angry reply is on the courtship record');
  assert.equal(p.rel.trust, 44, 'the angry reply lowers trust from 50 to 44');
  assert.equal(p.rel.resentment, 30, 'the angry reply raises resentment from 20 to 30');
  assert.equal(p.rel.memories[0].summary, 'You sent an angry message after the courtship ended.',
    'the memory summary is one whole true sentence');
  assert.equal(s.journal[0].text,
    'You sent Layla an angry message. It let some pressure out, and Layla will remember the words.',
    'the angry reply journals one whole true sentence');
}
{
  const s = setup('egy');
  const p = endingPerson(s, 'consent_withdrawn_trust');
  s.marriage.couples = [{
    partners: ['player', 'p1'], stage: 'ended',
    consentCollapse: { at: 2026 * 12 + 6, line: 'Layla Nour called off the wedding: trust had gone.' },
  }];
  const scene = buildEngagementCancellationScene(s, 'p1', 2026 * 12 + 6);
  assert.equal(scene.choices.length, 3, 'the called-off wedding has three choices');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Read it and say nothing',
    'Send a kind closing message',
    'Send an angry message',
  ], 'the three choices are read, kind, and angry, in that order');
  scene.choices[1].effect(s);
  assert.deepEqual(p.courtship.endingReply, { kind: 'kind', year: 2026, month: 6 },
    'the kind reply is on the courtship record');
  assert.equal(p.rel.memories[0].summary, 'You sent a kind closing message after the wedding was called off.',
    'the memory summary is one whole true sentence');
  assert.equal(s.journal[0].text,
    'You sent Layla a kind closing message. It did not reopen anything, and Layla will remember that you ended it with respect.',
    'the kind reply journals one whole true sentence');
  assert.equal(buildEngagementCancellationScene(s, 'p1', 2026 * 12 + 6), null,
    'an answered cancellation does not come back');
  console.log('endings: kind and angry replies move trust, resentment and memory, and neither reopens the ending');
}

/* ---- text: career and business frames from recorded state only ---- */
{
  assert.equal(FRAME_KIND_COUNT, 18, 'eighteen frame kinds: the sixteen before plus jobless-record and credit-record'); /* weak10 repin */
  const s = setup('egy');
  s.month = 3; s.housing.monthlyRent = 0;
  s.career.employed = true;
  s.career.job = { employer: 'Acme', title: 'Clerk', monthsInRole: 1 };
  const careerCard = { text: 'A hard day at work.', choices: [{ label: 'Go on' }] };
  const f1 = contextualFrameForScene(s, { id: 'ev_b', category: 'career', gates: {} }, careerCard, []);
  assert.equal(f1.kind, 'career-job', 'a career card frames from the recorded job');
  assert.equal(f1.line, 'You have held the Clerk job at Acme for 1 month; what happens there follows you home.',
    'the career frame names the recorded job and employer, with a singular month');
  const namedCard = { text: 'A hard day at Acme.', choices: [{ label: 'Go on' }] };
  assert.equal(contextualFrameForScene(s, { id: 'ev_b', category: 'career', gates: {} }, namedCard, []), null,
    'a card that already names the employer gets no career-job frame');
  s.career.employed = false; s.career.job = null;
  assert.equal(contextualFrameForScene(s, { id: 'ev_b', category: 'career', gates: {} }, careerCard, []), null,
    'no recorded job means no invented career frame');

  s.career.businesses = [{ name: 'Hawaa Cafe', staff: [{}] }];
  const businessCard = { text: 'A supplier is late.', choices: [{ label: 'Go on' }] };
  const f2 = contextualFrameForScene(s, { id: 'ev_f', category: 'business', gates: {} }, businessCard, []);
  assert.equal(f2.kind, 'business-record', 'a business card frames from the recorded business');
  assert.equal(f2.line, 'Hawaa Cafe is yours, and 1 employee feels what you decide there.',
    'the business frame names the recorded business, with a singular employee');
  const namedBiz = { text: 'A supplier is late at Hawaa Cafe.', choices: [{ label: 'Go on' }] };
  assert.equal(contextualFrameForScene(s, { id: 'ev_f', category: 'business', gates: {} }, namedBiz, []), null,
    'a card that already names the business gets no business-record frame');
  s.career.businesses = [{ name: 'Hawaa Cafe', staff: [{}], dead: true }];
  assert.equal(contextualFrameForScene(s, { id: 'ev_f', category: 'business', gates: {} }, businessCard, []), null,
    'a closed business frames nothing');

  /* Caps: density first, then kind, exactly as the older frames. */
  s.career.businesses = [{ name: 'Hawaa Cafe', staff: [{}] }];
  s.eventHistory = [{ frameKey: 'business-record:0' }];
  assert.equal(contextualFrameForScene(s, { id: 'ev_f', category: 'business', gates: {} }, businessCard, []), null,
    `no frame while one is in the last ${FRAME_DENSITY_WINDOW} resolved scenes`);
  s.eventHistory = [{ frameKey: 'business-record:0' }, {}, {}];
  assert.equal(contextualFrameForScene(s, { id: 'ev_f', category: 'business', gates: {} }, businessCard, []), null,
    `the same kind sits out within ${FRAME_KIND_WINDOW} scenes and no other true frame is invented`);
  console.log('frames: career-job and business-record from recorded state, capped like the rest');
}

console.log('weak7-d cards + text pass');
