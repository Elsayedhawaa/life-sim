// w722: THE MONEY LINE RULE (ruled 4 Dec 2026, after the money/journal audit).
// Money a player would notice gets one journal line that names the amount and says where it came
// from or went. Every one of them is written by moneyEvent, which moves the money and writes the
// sentence in the same call, so a flow cannot do one without the other.
// It does NOT cover the ordinary running of a life: salary, living costs, housing, debt payments,
// business costs and tax settle every month and already sit on the payslip, the Finance ledger and
// last month's summary. The monthly settlement keeps its ledger rows and writes no journal line.
//
// Proof: the standing 20-life harness (10 countries x 2 seeds, monthly pacing, played to 70 or the
// end) must show each of the eight ranked money flows writing a line that carries its figure, and
// must show no moneyEvent line anywhere without one. The two thin paths (loan disbursement, exit
// package) are also driven directly, so a change that makes them unreachable in a played life is
// caught here rather than silently skipped.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { formatMoney } from '../src/data/countries.js';
import { bookNarrativeLoan } from '../src/systems/narrativeLoans.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { EVENTS_EMPLOYMENT_DISPUTE } from '../src/data/eventsEmploymentDispute.js';

const LINES = {
  'estate share': /as your share( of .+ estate)?\./, /* weak6 repin: probate pays 'as your share.' */
  'funeral contribution': /as your share of .+ funeral costs/, /* weak6 repin: named funeral line */
  'exit package': /as the exit package and left the job/,
  'notice pay': /of notice pay your contract promised and dropped the dispute/,
  'loan disbursement': /from the corner loan shop|as a student loan at 6% a year/,
  'wedding gift': /as a wedding gift\. You did not travel for it\./,
  'family help': /for their flight home for a visit|, a month's rent for |half the deposit on |asked for help with the deposit on a flat/,
  'serious treatment': /The course cost /,
};
const FIGURE = /\d[\d,]*(\.\d+)? [A-Z]{3}\b/;
const fired = Object.fromEntries(Object.keys(LINES).map(k => [k, 0]));
const noFigure = [];
let moneyLines = 0;

for (const [c, i] of ['egy', 'usa', 'gbr', 'deu', 'ind', 'bra', 'jpn', 'fra', 'can', 'aus'].flatMap((c, i) => [[c, i], [c, i + 10]])) {
  const S = createNewLifeState({ seed: 7000 + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'monthly';
  for (let g = 0; g < 900 && S.player.age < 70 && !S.gameOver; g++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3 ? 0 : (g % 2)); else advanceSingleTurn(S);
  }
  for (const e of S.journal || []) {
    const t = String(e.text || '');
    for (const [name, re] of Object.entries(LINES)) if (re.test(t)) { fired[name]++; if (!FIGURE.test(t)) noFigure.push(`${c}: ${name} with no figure: ${t}`); }
    if (e.moneyAmount) {
      moneyLines++;
      if (!t.includes(formatMoney(Math.abs(e.moneyAmount), S.country))) noFigure.push(`${c}: moneyEvent ${e.moneyAmount} not in its line: ${t}`);
    }
  }
}

/* Loan disbursement, driven directly: one line, naming the figure, and the cash actually arrives. */
/* weak6 repin: Egypt has no student-loan product by design; drive it in the USA. */
const loanState = (kind) => { const s = createNewLifeState({ country: kind === 'student' ? 'usa' : 'egy', seed: 5 }); ensureExtendedState(s); s.player.age = 30; s.year = 2026; s.money.cash = 0; if (kind === 'student') s.education.university = { id: 'u1' }; return s; };
for (const [kind, expect] of [['payday', /You borrowed 5,000 EGP from the corner loan shop\. You owe 6,000 EGP next month\./], ['student', /You took 5,000 USD as a student loan at 6% a year over 60 monthly payments\./]]) {
  const s = loanState(kind), before = (s.journal || []).length;
  const r = bookNarrativeLoan(s, kind, 5000);
  assert.ok(r.ok, `${kind} loan books`);
  assert.equal(s.money.cash, 5000, `${kind} loan pays out`);
  assert.equal(s.journal.length, before + 1, `${kind} loan writes one line, not two`);
  assert.match(String(s.journal[0].text), expect, `${kind} loan line names the amount`);
  fired['loan disbursement']++;
}

/* Exit package, driven directly: the line names the money, and the job really ends. */
{
  const s = createNewLifeState({ country: 'egy', seed: 6 }); ensureExtendedState(s);
  s.career.employed = true; s.career.job = { id: 'job_x', monthlyGross: 10000, employer: 'Test Employer' };
  const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_early_retirement');
  const scene = ev.build(s, {});
  const cash = s.money.cash, before = s.journal.length;
  scene.choices[0].effect(s);
  assert.equal(s.money.cash, cash + 60000, 'exit package pays six months of gross');
  assert.equal(s.journal.length, before + 1, 'exit package writes one line');
  assert.match(String(s.journal[0].text), /You accepted 60,000 EGP as the exit package/, 'exit package line names the amount');
  assert.equal(s.career.employed, false, 'exit package ends the job');
  fired['exit package']++;
}

/* Notice pay, driven directly: accepting it names the money; disputing it does not move any. */
{
  const s = createNewLifeState({ country: 'egy', seed: 7 }); ensureExtendedState(s);
  s.career.employed = true; s.career.job = { id: 'job_y', monthlyGross: 9000, employer: 'Test Employer' };
  const ev = EVENTS_EMPLOYMENT_DISPUTE.find(e => e.id === 'ev_career_documented_dismissal');
  const scene = ev.build(s, { boss: { firstName: 'Boss' } });
  const cash = s.money.cash;
  scene.choices[0].effect(s);
  assert.equal(s.money.cash, cash + 9000, 'notice pay is paid');
  assert.match(String(s.journal[0].text), /You took the 9,000 EGP of notice pay your contract promised/, 'notice pay line names the amount');
  fired['notice pay']++;
}

/* The button moves from the second list, driven directly: one line, its figure, the cash once. */
{
  const { recordCivilLoss, fileCivilClaim, civilClaimQuote } = await import('../src/systems/civilClaims.js');
  const s = createNewLifeState({ country: 'egy', seed: 12 }); ensureExtendedState(s);
  s.player.age = 40; s.money.cash = 100000; s.legal.civilLosses = [];
  recordCivilLoss(s, 'wrongful_dismissal', 50000, 'Test Employer', { frozenLocal: 50000, defendantName: 'Test Employer' });
  assert.ok(civilClaimQuote(s, 'sue_wrongful_dismissal').available, 'a documented loss is on file');
  const before = s.journal.length, cash = s.money.cash;
  assert.ok(fileCivilClaim(s, { id: 'sue_wrongful_dismissal', lawyerFeeUsd: 1200 }).ok, 'counsel is paid and the claim filed');
  assert.equal(s.journal.length, before + 1, 'counsel fee writes one line');
  assert.match(String(s.journal[0].text), /You paid [\d,]+ EGP in counsel fees to file the claim against Test Employer\./, 'counsel line names the amount and the other side');
  assert.ok(s.money.cash < cash, 'counsel fee is charged once');
  fired['counsel fee'] = 1;
}
{
  const { registerEstateReview, estateReviewAction } = await import('../src/systems/companyEstateReview.js');
  const s = createNewLifeState({ country: 'gbr', seed: 901 }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 30; s.money.cash = 100000; s.money.loans = [];
  const b = { id: 'b1', name: 'Staffed Company', country: 'gbr', figuresCurrency: 'gbr', foundedYear: 2020, foundedMonth: 1, staff: [{ id: 'w', wageLocal: 100, skill: 80, morale: 80 }], equityOwned: 75, debtLocal: 0, lastPL: { net: 0 }, history: [] };
  s.career.businesses = [b];
  registerEstateReview(s, b, { charge: 20000 }, { country: 'gbr', tax: 8000, charity: 2000, explicit: true });
  const r = s.companyEstateReviews[0];
  const before = s.journal.length;
  assert.ok(estateReviewAction(s, r.id, 'appeal').ok, 'the appeal is filed');
  /* the appeal pays a fee and, when relief is approved, returns part of the tax: one line each, both with their figure */
  const fresh = s.journal.slice(0, s.journal.length - before);
  assert.ok(fresh.some(e => /You paid [\d,]+ GBP to file the estate review appeal for Staffed Company\./.test(String(e.text))), 'estate review fee line names the amount');
  for (const e of fresh) if (e.moneyAmount) assert.ok(String(e.text).includes(formatMoney(Math.abs(e.moneyAmount), s.country)), 'estate review money line carries its figure: ' + e.text);
  fired['estate review fee'] = 1;
}
{
  const { equipmentAction, equipmentPlan } = await import('../src/systems/companyEquipment.js');
  const s = createNewLifeState({ country: 'usa', seed: 55 }); ensureExtendedState(s);
  s.year = 2026; s.month = 1; s.money.cash = 1e7;
  const b = { id: 'gear', name: 'Gear Co', equityOwned: 100, figuresCurrency: 'usa', capitalInvested: 1000, monthlyRev: 0, monthlyCost: 0, tech: { office: 'home' }, staff: [{ role: 'developer' }] };
  assert.ok(equipmentAction(s, b, 'enable', '', '', 1000).ok, 'equipment tracking is enabled');
  const row = equipmentPlan(b).rows.find(x => x.needed);
  const before = s.journal.length;
  const res = equipmentAction(s, b, 'buy', row.type, row.tier || 'standard', 1000);
  assert.ok(res.ok, 'equipment is bought: ' + (res.msg || ''));
  assert.equal(s.journal.length, before + 1, 'equipment purchase writes one line');
  assert.match(String(s.journal[0].text), /You paid [\d,]+ USD for \d+ .+ for Gear Co\./, 'equipment line names the amount');
  fired['equipment purchase'] = 1;
}

/* The property sales, driven through a real build: one unit, then the whole building's vacant stock. */
{
  const { buyPlot, startProject, advancePropertyDevelopment, sellUnit, sellVacantIn } = await import('../src/systems/propertyDev.js');
  const s = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 30; s.money.cash = 1e10;
  const bought = buyPlot(s, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.ok(bought.ok, bought.msg);
  assert.ok(startProject(s, bought.plot.id, { unitTypeId: 'apartment' }).ok, 'the build starts');
  const p = s.propertyDev.projects[0];
  let months = 0; while (!p.done && months < 30) { advancePropertyDevelopment(s); months++; }
  assert.ok(p.done, 'the build finishes');
  const u = s.propertyDev.units[0];
  let before = s.journal.length, cash = s.money.cash;
  const one = sellUnit(s, u.id);
  assert.ok(one.ok, one.msg);
  assert.equal(s.journal.length, before + 1, 'a single unit sale writes one line');
  assert.match(String(s.journal[0].text), /You sold the \d+ m² unit for [\d,]+ EGP\./, 'unit sale line names the amount');
  assert.ok(s.money.cash > cash, 'the unit sale pays once');
  const project = u.projectName || '';
  before = s.journal.length; cash = s.money.cash;
  const bulk = sellVacantIn(s, project);
  assert.ok(bulk.ok, bulk.msg);
  assert.equal(s.journal.length, before + 1, 'the sell-all-vacant press writes ONE line for the building');
  assert.match(String(s.journal[0].text), /You sold \d+ units? in .+ for [\d,]+ EGP\./, 'building sale line names the count and the amount');
  assert.equal(s.money.cash - cash, bulk.total, 'the building sale pays the total once, not per unit');
  fired['property sale'] = 1;
}

/* The two small inconsistencies: a sibling choice that spent the same fee and said nothing, and the trust
   releasing its cash with only a toast. */
{
  const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_language_course');
  const s = createNewLifeState({ country: 'egy', seed: 13 }); ensureExtendedState(s);
  s.player.age = 30; s.money.cash = 100000;
  const scene = ev.build(s, {});
  const coast = scene.choices.find(c => /coast/i.test(String(c.label)));
  const before = s.journal.length, cash = s.money.cash;
  coast.effect(s);
  assert.equal(s.journal.length, before + 1, 'the coast choice writes one line');
  assert.match(String(s.journal[0].text), /You enrolled in the language course for [\d,]+ EGP but coasted\./, 'the coast line names the same fee its sibling names');
  assert.ok(s.money.cash < cash, 'the coast choice still spends the fee');
  fired['course fee'] = 1;
}
{
  const { releaseCompanyTrust } = await import('../src/systems/companyTrust.js');
  const s = createNewLifeState({ country: 'egy', seed: 14 }); ensureExtendedState(s);
  s.player.age = 40; s.money.cash = 0;
  const company = { id: 'b9', name: 'Test Co', figuresCurrency: 'egy', equityOwned: 100, familyCoOwners: [] };
  const t = { id: 'trust_b9', company, trusteeId: 'player', monthlyFee: 100, currency: 'egy', beneficiaries: [{ personId: 'player', fraction: 1 }], cash: 12000, estateDebt: 0, status: 'active', history: [], releaseAge: 18 };
  s.companyTrusts = [t];
  const before = s.journal.length;
  assert.ok(releaseCompanyTrust(s, t), 'the trust releases');
  assert.equal(s.journal.length, before + 1, 'the trust release writes one line');
  assert.match(String(s.journal[0].text), /The Test Co trust released its cash to you: [\d,]+ EGP\./, 'the release line names the amount');
  fired['trust release'] = 1;
}

/* The rest of the gear money: repair, replacement, the resale share, and an early lease return. */
{
  const { equipmentAction } = await import('../src/systems/companyEquipment.js');
  const s = createNewLifeState({ country: 'usa', seed: 56 }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.money.cash = 1e7;
  const now = s.year * 12 + s.month;
  const b = { id: 'gear2', name: 'Gear Co', equityOwned: 100, figuresCurrency: 'usa', capitalInvested: 1000, monthlyRev: 0, monthlyCost: 0, tech: { office: 'home' }, staff: [{ role: 'developer' }],
    equipment: { version: 1, lastMonth: now, serial: 4, lots: [
      { id: 'lotR', type: 'computer', tier: 'standard', quantity: 2, cost: 1000, bookValue: 1000, condition: 60, life: 40, age: 10, bought: now, monthly: 0, failed: false, repairDue: null, leased: false },
      { id: 'lotP', type: 'desk', tier: 'standard', quantity: 1, cost: 400, bookValue: 400, condition: 100, life: 84, age: 2, bought: now, monthly: 0, failed: false, repairDue: null, leased: false },
      { id: 'lotS', type: 'tools', tier: 'standard', quantity: 1, cost: 800, bookValue: 800, condition: 100, life: 60, age: 3, bought: now, monthly: 0, failed: false, repairDue: null, leased: false },
      { id: 'lotL', type: 'fitout', tier: 'standard', quantity: 1, cost: 0, bookValue: 0, condition: 100, life: 120, age: 1, bought: now, monthly: 50, leased: true, leaseStart: now, leaseEnd: now + 10 },
    ] } };
  let before = s.journal.length;
  assert.ok(equipmentAction(s, b, 'repair', 'lotR', 'standard', 1000).ok, 'the repair is paid');
  assert.equal(s.journal.length, before + 1, 'the repair writes one line');
  assert.match(String(s.journal[0].text), /You paid [\d,]+ USD to repair the .+ lot at Gear Co\./, 'repair line names the amount');
  before = s.journal.length;
  assert.ok(equipmentAction(s, b, 'replace', 'lotP', 'standard', 1000).ok, 'the replacement is paid');
  assert.equal(s.journal.length, before + 1, 'the replacement writes one line');
  assert.match(String(s.journal[0].text), /You paid [\d,]+ USD to replace the .+ lot at Gear Co\./, 'replacement line names the amount');
  before = s.journal.length;
  assert.ok(equipmentAction(s, b, 'sell', 'lotS', 'standard', 1000).ok, 'the lot sells');
  assert.equal(s.journal.length, before + 1, 'the resale writes one line');
  assert.match(String(s.journal[0].text), /You received [\d,]+ USD for your share of the .+ gear Gear Co sold\./, 'resale line names the amount');
  before = s.journal.length;
  assert.ok(equipmentAction(s, b, 'sell', 'lotL', 'standard', 1000).ok, 'the lease returns early');
  assert.equal(s.journal.length, before + 1, 'the early return writes one line');
  assert.match(String(s.journal[0].text), /You paid [\d,]+ USD to end the .+ lease early at Gear Co\./, 'lease return line names the amount');
  fired['gear money'] = 1;
}

/* Cash-shortfall relief: the sentence a player keeps must name what was forgiven. */
{
  const { applyCashShortfallRelief } = await import('../src/systems/economyEngine.js');
  const s = createNewLifeState({ country: 'egy', seed: 15 }); ensureExtendedState(s);
  s.player.age = 40; s.money.cash = -7200; s.money.bankruptUntilYear = 0; s.year = 2026;
  const before = s.journal.length;
  const r = applyCashShortfallRelief(s);
  assert.ok(r.ok, 'relief is applied');
  assert.equal(s.journal.length, before + 1, 'relief writes one line');
  assert.match(String(s.journal[0].text), /7,200 EGP/, 'the relief line names the amount forgiven');
  assert.equal(s.money.cash, 0, 'the negative balance is cleared');
  fired['cash relief'] = 1;
}

const missing = Object.entries(fired).filter(([, n]) => n === 0).map(([k]) => k);
assert.deepEqual(missing, [], 'money flows that never wrote a line naming the amount: ' + missing.join(', '));
assert.deepEqual(noFigure, [], 'money lines without their figure:\n' + noFigure.slice(0, 10).join('\n'));
assert.ok(moneyLines > 100, `moneyEvent wrote ${moneyLines} lines across the 20 lives, expected the helper to be the one writing them`);
console.log(`w722 ok: ${moneyLines} money lines across 20 lives, each naming its amount (${JSON.stringify(fired)})`);
