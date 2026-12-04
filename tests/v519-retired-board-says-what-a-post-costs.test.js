import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const ee = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');
/* v519 — A RETIRED MAN'S JOB BOARD SAYS WHAT TAKING A POST COSTS, AND IT IS TRUE.
   Retirement is reversible by design: hireIntoJob clears S.career.retired, and settleHouseholdMonth pays the retirement
   pension only while retired is set. So the board stays open (this replaces v510, which closed it though the rules
   still let him in) and one line says the one fact the player is choosing on. The line is only worth printing because
   the first half of this test proves the sentence: the pension is paid retired and not paid once hired. */
function mk() {
  const S = sc.createNewLifeState({ country: 'egy', seed: 77, birthYear: 1960 }); sc.ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 64; S.activeScene = null;
  S.career.retired = true; S.career.employed = false; S.career.job = null;
  S.career.monthlyPension = 5000; S.career.statePensionMonthly = 5000; S.career.retirementCountry = 'egy';
  return S;
}
const pension = (S) => { const n = S.ledger.length; ee.settleHouseholdMonth(S); return S.ledger.slice(0, S.ledger.length - n).filter(e => /pension/i.test(e.label)); };
assert.equal(pension(mk()).length, 1, 'retired, the pension is paid');
const H = mk();
ce.hireIntoJob(H, { id: 'j1', employer: 'Acme', title: 'Consultant', track: 'business', level: 1, monthlyGross: 9000 }, { allowed: true }, {});
assert.equal(H.career.retired, false, 'taking a post ends the retirement');
assert.equal(pension(H).length, 0, 'and with it the pension: the sentence on the board is true');
assert.equal(H.journal.filter(j => /came out of retirement/.test(j.text)).length, 1, 'and the hire says so in the journal, once');
const N = mk(); N.career.retired = false;
ce.hireIntoJob(N, { id: 'j2', employer: 'Acme', title: 'Consultant', track: 'business', level: 1, monthlyGross: 9000 }, { allowed: true }, {});
assert.equal(N.journal.filter(j => /came out of retirement/.test(j.text)).length, 0, 'a man who was not retired is told nothing');
const text = (S) => views.renderWorkTabHtml(S, { workSub: 'jobs' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const R = text(mk());
/* The sentence the card printed ("Taking a post ends your pension.") was replaced in 0167 by the one below. The fault was the card's, not this
   test's intent: after 0031 the card said the pension itself is paid, which is false for a man who takes a post. */
assert.equal((R.match(/If you take a post, your pension stops while you work\./g) || []).length, 1, 'the retired board says what a post costs, once');
/* The Retired card directly above already prints the pension figure; the line does not print it a second time. */
assert.equal((R.match(/5,000 EGP\/mo/g) || []).length, 1, 'the pension figure is printed once on the tab');
assert.ok(!/Closed to you/.test(R), 'the board is not closed: the rules do not close it');
const E = mk(); E.career.retired = false;
assert.ok(!/Taking a post ends your pension/.test(text(E)), 'a man not retired is told nothing about a pension he does not have');
console.log('v519 ok');
