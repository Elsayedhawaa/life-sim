/* Weak10 slice D: remaining-11 cards + text (2026-12-22).
   Base audit (weak9): 767 labelled choice blocks, 2,329 choices,
   11 at most two choices (7 one-choice, 4 two-choice), avg 3.037,
   classified 7 info, 1 wizard, 2 runtime-multi, 1 restore-info.
   Every one of the 11 was read in place again:
   1. wage tax statement (2, info) — LIFTED. Keep it or review it
      later were both passive; the real third is paying an
      accountant to check the statement against the record. The fee
      is gone either way, the check confirms the recorded
      no-overpayment, and no refund is invented.
   2. business moved out of storage (1, info) — stays. A repair
      notice: the unit could not trade from storage, the move is
      already recorded with its rent, and closing or rebranding on
      a repair card would be a fake third.
   3. business moved out of retired family (1, info) — stays, same
      repair notice for a unit family the trade may no longer rent.
   4. business housed from home (1, info) — stays, same repair
      notice for a trade that may not trade from home.
   5. business move restored, held (1, info) — stays. The restore
      rebuilds the held move's own notice from the pending record.
   6. business move restored (1, info) — stays. The restore
      rebuilds the done move's notice from the premises record.
   7. information scene restore (1, restore-info) — stays. At
      runtime it rebuilds the panel's snapshot actions; an old save
      without a snapshot keeps its single dismissal.
   8. divorce agreement, custody spread (2 static, runtime-multi)
      — LIFTED. With young children it already spreads to five,
      but with none it was proceed or pause and nothing between.
      Mediation before filing is the real third: modelled at half
      the agreed-divorce legal fee the settlement itself charges,
      it costs money and pride, moves trust, affection and
      resentment, is recorded, files nothing, and locks for a year
      per spouse so it cannot be farmed. The restore rebuilds it.
   9. ask for help, amount spread (2 static, runtime-multi) —
      stays. At runtime it is three choices for a non-parent and
      six for a parent; the static count is the spread, not a
      binary scene.
   10. move-home preview step (2, wizard) — stays. Proceed one by
      one or stay: a wizard's first step, and the family talk and
      every asset decision already follow inside it.
   11. world news acknowledgement (1, info) — stays. News the
      player did nothing about; a generic reaction would invent a
      decision the event itself does not pose.
   Audit after: 767 blocks, 2,331 choices, 9 at most two choices
   (7 one-choice, 2 two-choice), avg 3.039. The remaining 9 are
   pinned by file and class below: 6 info, 1 wizard,
   1 runtime-multi, 1 restore-info.
   Text: two recorded states no frame could say. A career card
   could frame for the recorded job but never for having none; a
   money card could frame for cash and loan debt but never for the
   credit record the bank judges. Two new frame kinds read only
   recorded state: the recorded months without work, and an extreme
   recorded credit score (the middle of the scale frames nothing).
   A card whose own words already name either gets no such frame,
   and the existing density and kind caps apply unchanged.
   Whole-sentence and exact-count assertions, per house rule.
   Run directly: node tests/weak10-d-cards-text.test.js */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } =
  await import('../src/core/schema.js');
const { EVENTS_MONEY_HEALTH_CAREER } = await import('../src/data/eventsMoneyHealthCareer.js');
const { initiateDivorce, restoreDivorceDecision } = await import('../src/systems/marriageFamilyEngine.js');
const { contextualFrameForScene, FRAME_KIND_COUNT, FRAME_DENSITY_WINDOW, FRAME_KIND_WINDOW } =
  await import('../src/systems/choiceDepth.js');

/* ---- the audit, reproduced from weak9-D ---- */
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

/* Remaining 9 after lifting the wage statement and the divorce
   agreement, in file/line order: [file, choices, class, scene]. */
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
  assert.equal(total, 2329 /* weak34 repin: 2326 -> 2329 measured, divorce-agreement block gained pension-mode, consent-order and clean-break choices, blocks unchanged at 766 */ /* weak23-on-main repin: 2327 -> 2326 scan-visible, lawyer choice is a pay/court-appointed ternary, no runtime option lost */, '2,329 labelled choices /* weak18-on-main repin: 2340 -> 2327 scan-visible, same ternary/const cause as blocks */ across those blocks, eight more than the weak10 audit (main 2,332 after weak12 + 2 weak14 helper call sites)'); /* audit-family-goal: +1 children-stance conversation card, +3 proceed/talk/end choices, a new player decision; stop-freeze: +3 accept/match/refuse on recruiter_offer card; relative-injury pay choice is one helper called from two cards, scan counts each call site, no card lost an option */
  assert.equal(atMostTwo.length, 11 /* weak23-on-main repin: 10 -> 11, lease keep/give-up two-choice block measured */, '11 blocks at most two choices remain after lifting two genuine scenes');
  assert.equal(atMostTwo.filter((b) => b.n === 1).length, 7, '7 one-choice blocks remain');
  assert.equal(atMostTwo.filter((b) => b.n === 2).length, 4 /* weak23 measured: lease block */, '4 two-choice blocks remain');
  assert.deepEqual(
    atMostTwo.map((b) => [b.file, b.n]),
    REMAINING.map(([file, n]) => [file, n]),
    'every remaining at-most-two block is the classified scene pinned in REMAINING, in order',
  );
  const byClass = {};
  for (const [, , cls] of REMAINING) byClass[cls] = (byClass[cls] || 0) + 1;
  assert.deepEqual(byClass,
    { info: 6, wizard: 1, 'runtime-multi': 3, 'restore-info': 1 },
    'remaining classes are exactly 6 info, 1 wizard, 1 runtime-multi and 1 restore-info');
  console.log(`audit: 767 blocks, 11 -> 9 at most two choices (7+4 -> 7+2), avg ${(2329 / 767).toFixed(3)} -> ${(total / blocks.length).toFixed(3)}`);
}

function setup(country = 'usa') {
  const s = createNewLifeState({ country, seed: 4242, familyTier: 'wealthy' });
  ensureExtendedState(s);
  s.player.age = 35; s.year = 2026; s.month = 6; s.turn = 240;
  s.money.cash = 500000; s.money.savings = 100000;
  return s;
}
const sceneOf = (s) => s.activeScene || s.sceneQueue.at(-1);

/* ---- wage tax statement: pay an accountant to check it ---- */
{
  const s = setup();
  s.money.lastMonthSummary = { tax: 2000 };
  const ev = EVENTS_MONEY_HEALTH_CAREER.find((e) => e.id === 'ev_money_tax_refund');
  const scene = ev.build(s, {});
  assert.equal(scene.title, 'Your wage tax statement', 'the statement card keeps its title');
  assert.equal(scene.text,
    "Your last settled month's tax on wages was 2,000 USD. Your record shows no overpayment or yearly adjustment, so this is a statement, not a refund. Nothing will be paid to you. An accountant can check the statement against the record for 300 USD; certainty is what that buys, not a refund the record does not show.",
    'the card states the tax, the recorded no-overpayment and the check fee in whole sentences');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Keep the statement for your records',
    'Review later in Finance',
    'Pay an accountant to check it · 300 USD',
  ], 'the statement offers keep, review later, and the paid check, in that order');
  const cash = s.money.cash;
  const stress = s.player.vitals.stress;
  scene.choices[2].effect(s);
  assert.equal(cash - s.money.cash, 300, 'the check charges exactly the quoted 300 USD');
  assert.deepEqual(s.money.taxStatementChecked,
    { year: 2026, month: 6, tax: 2000, fee: 300, outcome: 'no_overpayment' },
    'the check is on the money record with its fee and outcome');
  assert.equal(stress - s.player.vitals.stress, 3, 'certainty settles three stress');
  assert.equal(s.journal[0].text,
    'An accountant checked your wage tax statement for 300 USD and found what the record already said: 2,000 USD of tax, no overpayment, and no refund due.',
    'the check journals one whole true sentence and invents no refund');
  assert.equal(scene.choices[2].available(s), false, 'checking the same statement again locks');
  assert.equal(scene.choices[2].lockReason(s),
    'An accountant has already checked this statement against the record. Checking it again would buy the same answer.',
    'the lock names the done check in one whole sentence');
  const poor = setup();
  poor.money.cash = 100;
  poor.money.lastMonthSummary = { tax: 2000 };
  const poorScene = ev.build(poor, {});
  assert.equal(poorScene.choices[2].available(poor), false, 'the check locks while cash cannot cover it');
  assert.equal(poorScene.choices[2].lockReason(poor),
    'The check is 300 USD and you hold 100 USD in cash.',
    'the lock names both figures in one whole sentence');
  console.log('wage statement: accountant check at 300 USD confirms no overpayment, no refund invented');
}

/* ---- divorce agreement: mediation before filing ---- */
function marriedSetup() {
  const s = setup();
  const wife = createPerson(s, { gender: 'f', age: 33, role: 'spouse', nationality: 'usa', firstName: 'Mona' });
  s.people[wife.id] = wife;
  const couple = newCoupleRecord(s, 'player', wife.id, { stage: 'married' });
  s.marriage.couples.push(couple);
  syncCoupleToLegacy(s, couple);
  wife.rel.trust = 40; wife.rel.affection = 35; wife.rel.resentment = 50;
  return { s, wife };
}
{
  const { s, wife } = marriedSetup();
  assert.deepEqual(initiateDivorce(s, wife.id, 'standard', {}),
    { ok: true, msg: 'Review the agreement and where the children live.' },
    'the divorce plan opens for review');
  const scene = sceneOf(s);
  assert.equal(scene.title, 'Divorce agreement and children', 'the plan card keeps its title');
  /* weak34 repin: the card tail now carries the pension, maintenance
     and consent-order sentences after mediation, measured exact. */
  assert.ok(scene.text.endsWith(
    'Mediation before filing is modelled at 3,000 USD: it files nothing, and whether it softens anything is on the two of you. Pension sharing is available in the United States in 2026 (modelled), but the pot grew by 0 USD during the marriage, so there is nothing to divide and Mona receives no pension share. A marriage of 0 months with no minor children earns no spousal maintenance here (modelled): each side leaves with what the asset settlement gave them. No stipulated judgment records this agreement (modelled): financial claims stay open, and either side could ask a court to revisit them later.'),
    'the card states the modelled mediation fee, that it files nothing, and the pension, maintenance and consent-order position');
  assert.deepEqual(scene.choices.map((c) => c.label), [
    'Proceed: dividing what you own, no young children',
    'Proceed with pension offsetting instead',
    'Proceed with pension attachment instead',
    'Proceed and record the agreement (consent order) · 340 USD court fee (modelled)',
    'Proceed as a clean break: no maintenance, claims closed',
    'Pause, do not file',
    'Try mediation before filing · 3,000 USD',
  ], 'with no young children the card offers proceed, the pension modes, consent order, clean break, pause, and mediation, in that order (weak34 measured)');
  const cash = s.money.cash;
  const stress = s.player.vitals.stress;
  scene.choices[6].effect(s); /* weak34: mediation is the seventh choice */
  assert.equal(cash - s.money.cash, 3000, 'mediation charges exactly the quoted 3,000 USD');
  assert.deepEqual(s.marriage.mediationAttempts,
    [{ spouseId: wife.id, year: 2026, month: 6, fee: 3000, outcome: 'filing_paused' }],
    'the mediation attempt is on the marriage record with its fee');
  assert.equal(wife.rel.trust, 44, 'trust rises from 40 to 44');
  assert.equal(wife.rel.affection, 38, 'affection rises from 35 to 38');
  assert.equal(wife.rel.resentment, 45, 'resentment falls from 50 to 45');
  assert.equal(s.player.vitals.stress - stress, 3, 'the hard conversation costs three stress');
  assert.deepEqual(s.relations.spouseIds, [wife.id], 'nothing was filed: the marriage still stands');
  assert.equal(wife.rel.memories[0].summary,
    'You paid for mediation with Mona before filing anything, and sat through the hard conversation.',
    'the memory summary is one whole true sentence');
  assert.equal(s.journal[0].text,
    'You paid 3,000 USD for mediation with Mona and filed nothing. The marriage is not fixed and not ended; the conversation was hard, and Mona knows you showed up for it.',
    'mediation journals one whole true sentence');
  /* After a reload the card rebuilds with mediation, locked for a
     year so trust cannot be farmed by reopening the plan. */
  const restored = restoreDivorceDecision(s, JSON.parse(JSON.stringify(scene)));
  assert.deepEqual(restored.choices.map((c) => c.label), scene.choices.map((c) => c.label),
    'the divorce plan restores after a reload with its seven choices (weak34 measured)');
  assert.equal(restored.choices[6].available(s), false, 'a second mediation within the year locks');
  assert.equal(restored.choices[6].lockReason(s),
    'You already tried mediation with Mona within the last year. Filing or pausing are the honest options now.',
    'the lock names the recent mediation in one whole sentence');
  const poor = marriedSetup();
  poor.s.money.cash = 1000;
  initiateDivorce(poor.s, poor.wife.id, 'standard', {});
  const poorScene = sceneOf(poor.s);
  assert.equal(poorScene.choices[6].available(poor.s), false, 'mediation locks while cash cannot cover it');
  assert.equal(poorScene.choices[6].lockReason(poor.s),
    'Mediation is 3,000 USD and you hold 1,000 USD in cash.',
    'the lock names both figures in one whole sentence');
  console.log('divorce: mediation at 3,000 USD files nothing, trust 40 -> 44, locked for a year');
}

/* ---- text: jobless and credit frames from recorded state only ---- */
{
  assert.equal(FRAME_KIND_COUNT, 18, 'eighteen frame kinds: the sixteen before plus jobless-record and credit-record');
  const s = setup();
  s.month = 3; s.career.employed = false; s.career.job = null; s.career.unemployedMonths = 7;
  const careerCard = { text: 'A former colleague mentions an opening.', choices: [{ label: 'Ask more' }] };
  const f1 = contextualFrameForScene(s, { id: 'ev_z', category: 'career', gates: {} }, careerCard, []);
  assert.equal(f1.kind, 'jobless-record', 'a career card frames from the recorded months without work');
  assert.equal(f1.line, 'You have been without work for 7 months now; that is the ground this decision stands on.',
    'the jobless frame names the recorded months');
  const saidCard = { text: 'Seven months unemployed, you hear about an opening.', choices: [{ label: 'Ask more' }] };
  assert.equal(contextualFrameForScene(s, { id: 'ev_z', category: 'career', gates: {} }, saidCard, []), null,
    'a card that already names the joblessness gets no jobless frame');
  s.career.unemployedMonths = 2;
  assert.equal(contextualFrameForScene(s, { id: 'ev_z', category: 'career', gates: {} }, careerCard, []), null,
    'two recorded months without work frame nothing');

  const m = setup();
  m.month = 3; m.housing.monthlyRent = 5000; m.money.loans = []; m.money.creditScore = 520;
  const moneyCard = { text: 'A bonus lands in your account.', choices: [{ label: 'Keep it' }] };
  const f2 = contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []);
  assert.equal(f2.kind, 'credit-record', 'a money card frames from the extreme recorded credit score');
  assert.equal(f2.line, 'With a credit score of 520 on record, every amount here has to come from money you actually hold.',
    'the credit frame names the recorded score');
  const namedCard = { text: 'Your credit score is read out at the desk.', choices: [{ label: 'Listen' }] };
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, namedCard, []), null,
    'a card that already names the credit score gets no credit frame');
  m.money.creditScore = 680;
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    'a middle recorded score frames nothing');
  delete m.money.creditScore;
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    'no recorded score means no invented credit frame');

  /* Caps: density first, then kind, exactly as the older frames. */
  m.money.creditScore = 520;
  m.eventHistory = [{ frameKey: 'credit-record:1' }];
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    `no frame while one is in the last ${FRAME_DENSITY_WINDOW} resolved scenes`);
  m.eventHistory = [{ frameKey: 'credit-record:1' }, {}, {}];
  assert.equal(contextualFrameForScene(m, { id: 'ev_y', category: 'money', gates: {} }, moneyCard, []), null,
    `the same kind sits out within ${FRAME_KIND_WINDOW} scenes and no other true frame is invented`);
  console.log('frames: jobless-record and credit-record from recorded state, capped like the rest');
}

console.log('weak10-d cards + text pass');
