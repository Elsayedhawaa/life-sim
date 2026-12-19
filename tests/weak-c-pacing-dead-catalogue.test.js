/* Weak-area slice C: pacing (quiet-month aggregation), dead content
   (handler-only actions), catalogue trade-offs (cars/schools/shop).
   Counts measured 2026-12-19 on seeded lives, presses + scene answers:
   egy middle d.63: 562+128=690 -> 245+122=367; usa middle d.59:
   512+119=631 -> 215+88=303; sau poor d.85: 814+246=1060 -> 368+238=606.
   Aggregation roughly halves presses; the <=300 decisions/life target is
   NOT met on a long life because scene decisions alone are 238 there -
   that is choice-depth work, not pacing. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceQuietMonths, QUIET_MONTHS_CAP } from '../src/core/gameLoop.js';
import { usedListings, buyUsedCar, usedLoanQuote } from '../src/systems/usedCars.js';
import { childSchoolQuote, enrollChildSchoolYear, tickChildSchooling } from '../src/systems/educationFunding.js';
import { effectiveDurabilityMonths, shopItemCondition } from '../src/systems/shopWearOut.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

/* ---- dead content: no handler-only actions, the two rendered ones exist */
{
  const walk = d => readdirSync(new URL('../' + d, import.meta.url), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  const corpus = walk('src').filter(f => f.endsWith('.js'))
    .map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  const rendered = new Set([
    ...[...corpus.matchAll(/data-action="([a-z0-9-]+)"/g)].map(m => m[1]),
    ...[...corpus.matchAll(/\baction:\s*'([a-z0-9-]+)'/g)].map(m => m[1]),
  ]);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const dispatched = new Set([...main.matchAll(/case '([a-z0-9-]+)'|action === '([a-z0-9-]+)'/g)].map(m => m[1] || m[2]));
  const handlerOnly = [...dispatched].filter(a => !rendered.has(a));
  assert.deepEqual(handlerOnly, [], 'no dispatched action is unrendered: ' + handlerOnly.join(','));
  assert.ok(rendered.has('biz-regularise') && rendered.has('biz-mode'), 'the two kept actions are rendered');
  for (const dead of ['preview-shape', 'buy-car', 'buy-prop', 'resign-job', 'cc-hire', 'biz-launch-dup'])
    assert.ok(!dispatched.has(dead), dead + ' handler removed');
}

/* ---- pacing: adult press aggregates quiet months, stops at a scene */
{
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1995, seed: 12345 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2025; S.month = 1; S.pacing = 'monthly';
  S.activeScene = null; S.sceneQueue = [];
  const r = advanceQuietMonths(S);
  assert.ok(r.stepsRun >= 1 && r.stepsRun <= QUIET_MONTHS_CAP, 'one press runs 1..cap months, ran ' + r.stepsRun);
  if (r.pausedForScene) assert.ok(S.activeScene, 'stopped because a scene is waiting');
  /* childhood stays one year per press */
  const C = createNewLifeState({ country: 'egy', birthYear: 2020, seed: 5 });
  ensureExtendedState(C);
  const y0 = C.year;
  const rc = advanceQuietMonths(C);
  assert.equal(rc.stepsRun, 1, 'childhood press is one step');
  assert.equal(C.year, y0 + 1, 'childhood step is one year');
}

/* ---- cars: finance exists, worn/old cars are cash-only, quote = charge */
{
  const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2024; S.month = 6; S.player.age = 34; S.money.cash = 500000;
  S.drivingLicence = { valid: true, issuedYear: 2010, expiresYear: 2030, testsTaken: 1 };
  S.insurance = S.insurance || {}; S.insurance.autoTier = 'compreh';
  if (S.career) { S.career.employed = true; S.career.job = S.career.job || { employer: 'Test', salaryLocal: 8000 }; S.career.monthlySalary = 8000; }
  const lot = usedListings(S);
  const worn = lot.find(li => !usedLoanQuote(S, li).eligible);
  if (worn) {
    const q = usedLoanQuote(S, worn);
    assert.ok(/cash only/.test(q.reason), 'ineligible car says why: ' + q.reason);
    const refused = buyUsedCar(S, worn.ref, { loan: true });
    assert.equal(refused.ok, false, 'lender refusal is enforced at the till');
    assert.equal(refused.msg, q.reason, 'refusal is the printed reason');
  }
  const sound = lot.find(li => usedLoanQuote(S, li).eligible);
  assert.ok(sound, 'lot holds a financeable car');
  const q = usedLoanQuote(S, sound);
  assert.ok(q.total > q.cashTotal, 'finance costs more all-in than cash');
  assert.ok(q.down < q.cashTotal, 'finance needs less cash today');
  const cash0 = S.money.cash, loans0 = S.money.loans.length;
  const r = buyUsedCar(S, sound.ref, { loan: true });
  assert.ok(r.ok, r.msg);
  assert.equal(S.money.cash, cash0 - q.down, 'charged down payment is the quoted down payment');
  assert.equal(S.money.loans.length, loans0 + 1, 'one auto loan opened');
  const loan = S.money.loans[S.money.loans.length - 1];
  assert.equal(loan.monthlyPayment, q.monthly, 'monthly payment is the quoted monthly payment');
  assert.equal(loan.remainingMonths, q.months, 'term is the quoted term');
}

/* ---- schools: the dearer tier buys more, once a year, as printed */
{
  const mk = tier => {
    const s = createNewLifeState({ country: 'uae', seed: 2 });
    ensureExtendedState(s);
    s.year = 2026; s.month = 7; s.money.cash = 1000000;
    const child = s.people[s.relations.fatherId];
    child.age = 10; child.residenceCountry = 'uae'; child.vitals = child.vitals || {};
    child.vitals.smarts = 50; child.schoolExamStanding = 70;
    s.relations.childIds = [child.id];
    const q = childSchoolQuote(s, child.id, tier);
    assert.ok(q && q.effectLine, tier + ' quote prints its effect');
    assert.ok(enrollChildSchoolYear(s, child.id, tier).ok);
    s.year = 2026; s.month = 10; tickChildSchooling(s);
    const afterFirst = [child.schoolExamStanding, child.vitals.smarts];
    s.month = 11; tickChildSchooling(s);
    assert.deepEqual([child.schoolExamStanding, child.vitals.smarts], afterFirst, tier + ' effect lands once, not monthly');
    return { q, afterFirst };
  };
  const std = mk('standard'), intl = mk('international');
  assert.ok(intl.q.cost > std.q.cost * 3, 'international is the dearer year');
  assert.deepEqual(std.afterFirst, [72, 50], 'standard: exam standing +2, smarts unchanged');
  assert.deepEqual(intl.afterFirst, [74, 51], 'international: exam standing +4, smarts +1');
}

/* ---- shop: better finish lasts longer, condition reads the same rule */
{
  const sig = SHOP_MEGA_CATALOG.find(i => /_sig$/.test(i.id) && i.durabilityMonths < 9999);
  const base = SHOP_MEGA_CATALOG.find(i => i.id === sig.id.replace(/_sig$/, ''));
  assert.ok(base && sig, 'a better-finish pair exists');
  assert.equal(sig.durabilityMonths, base.durabilityMonths, 'catalogue rows still share raw durability');
  assert.equal(effectiveDurabilityMonths(sig), Math.round(base.durabilityMonths * 1.5), 'better finish wears over 1.5x months');
  assert.equal(effectiveDurabilityMonths(base), base.durabilityMonths, 'base unchanged');
  const S = createNewLifeState({ country: 'usa', seed: 3, birthYear: 1990 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1;
  const inv = id => ({ catalogId: id, boughtYear: 2026 - Math.floor(base.durabilityMonths / 12), boughtMonth: 1 });
  assert.ok(shopItemCondition(S, inv(sig.id)) > shopItemCondition(S, inv(base.id)),
    'same age, better finish is in better condition');
}

console.log('weak-c: handler-only 0, quiet months aggregate and stop at scenes, used-car finance gated by condition/age with quote=charge, school tiers differ as printed, better finish lasts 1.5x');
