// v670 - ITEM 1 OF THE CONNECTIONS DOC: the household's month gets a shape and named causes.
// The rule from the doc: the base basket is reduced by the year's average seasonal factor, so the twelve months still
// total what they total today, to within a pound; no restated row; no jump in January; and the Lifestyle row
// (livingBasketPreview) has to return the same breakdown as the statement.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { livingBasketParts, livingBasketBreakdown, livingBasketPreview, settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { householdSeason } = await import('../src/data/seasonCalendar.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');

/* a family of four in Alexandria: two adults and two school-age children, no car */
function familyOfFour(year, month, faith = 'muslim') {
  const S = createNewLifeState({ country: 'egy', seed: 670 });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = 38;
  S.player.religion = faith;
  S.money.lifestyleMode = 'comfortable';
  S.cars = [];
  const kids = [7, 12].map(age => { const ch = createPerson(S, { age, role: 'child', nationality: 'egy' }); ch.alive = true; ch.residenceCountry = 'egy'; ch.householdWith = 'player'; S.people[ch.id] = ch; return ch; });
  S.relations.childIds = kids.map(k => k.id);
  return S;
}

const S = familyOfFour(1997, 9);
const parts = livingBasketParts(S, 'comfortable');
assert.ok(parts.flat > 0, 'the flat basket is a real figure: ' + parts.flat);
assert.equal(parts.schoolAgeChildren, 2, 'both children are school age');
const sumParts = parts.food + parts.utilities + parts.transport + parts.phone;
assert.ok(Math.abs(sumParts - parts.flat) < 0.5, 'the four parts add back to the flat basket the screen already printed: ' + sumParts + ' vs ' + parts.flat);

const sep = livingBasketBreakdown(S, 'comfortable');
const school = sep.lines.find(l => l.id === 'school');
assert.ok(school && school.amount > 0, 'September names the school start: ' + JSON.stringify(sep.lines));
assert.equal(sep.delta, sep.total - sep.flat, 'delta is the month against the flat month');
assert.equal(sep.lines.reduce((a, l) => a + l.amount, 0), sep.delta, 'the named causes add up to the month exactly');

/* the twelve months total twelve flat months, to the pound */
for (const year of [1997, 1998, 2026]) {
  const Y = familyOfFour(year, 1);
  const p = livingBasketParts(Y, 'comfortable');
  let total = 0;
  const months = [];
  for (let m = 1; m <= 12; m++) { Y.month = m; const b = householdSeason(Y, p); months.push(b.month); total += b.month; }
  assert.equal(total, Math.round(p.flat) * 12, year + ': the twelve shaped months total twelve flat months');
  assert.ok(months.every(v => Math.abs(v - p.flat) < p.flat * 0.35), year + ': no month runs away from the flat basket: ' + months.join(','));
}

/* no school line outside September, and Ramadan moves with the calendar rather than the month name */
const apr = (() => { const A = familyOfFour(1997, 4); return livingBasketBreakdown(A, 'comfortable'); })();
assert.ok(!apr.lines.some(l => l.id === 'school'), 'April does not claim a school start: ' + JSON.stringify(apr.lines));
const ramadanMonths = [1, 2, 12].map(m => { const R = familyOfFour(1998, m); const b = livingBasketBreakdown(R, 'comfortable'); return b.lines.some(l => l.id === 'ramadan'); });
assert.ok(ramadanMonths.some(Boolean), 'Ramadan shows up where the calendar puts it in 1998');

/* the Lifestyle row and the statement read one breakdown */
for (const mode of ['frugal', 'comfortable', 'lavish']) {
  const b = livingBasketBreakdown(S, mode);
  assert.equal(livingBasketPreview(S, mode), b.total, mode + ': the preview is the breakdown\'s month');
}

/* the settlement writes the same shape onto the summary, and the statement prints the causes */
const settled = familyOfFour(1997, 9);
settleHouseholdMonth(settled);
const sum = settled.money.lastMonthSummary;
assert.ok(Array.isArray(sum.seasonLines), 'the summary carries the month\'s causes');
assert.equal(sum.seasonLines.reduce((a, l) => a + l.amount, 0), sum.basketMonthDelta, 'the statement\'s causes add up to the month\'s shape');
assert.equal(sum.basketFlat, livingBasketParts(settled, settled.money.lifestyleMode).flat, 'the flat basket on the summary is the same flat basket');
const slip = renderMonthlyCashflowSlipHtml(settled);
/* The statement no longer prints a "Basket shape this month:" lead-in. Since the estate-recut statement change (bcf5a159) the block prints a base line
   ("Living basket, tuition, insurance & vehicles") and then one counted line per cause, each with its signed amount, so the block adds up. This test
   still looked for the old lead-in, so the test was the stale side: the causes are still printed, by name, which is what it exists to hold. */
assert.ok(slip.includes('Living basket, tuition, insurance &amp; vehicles'), 'the statement prints the base line');
for (const l of sum.seasonLines.filter((x) => Math.round(x.amount) !== 0)) assert.ok(slip.includes(l.label), 'the statement names the cause: ' + l.label);
assert.ok(slip.includes('School start'), 'the September statement names the school start');
assert.equal((slip.match(/<div/g) || []).length, (slip.match(/<\/div>/g) || []).length, 'balanced html');

/* a save settled before this shipped has no seasonLines and prints exactly what it printed before */
const old = familyOfFour(1997, 9);
old.money.lastMonthSummary = { income: 5000, tax: 0, housing: 900, living: 1200, debt: 0, support: 0, net: 2900 };
const oldSlip = renderMonthlyCashflowSlipHtml(old);
assert.ok(!oldSlip.includes('Basket shape'), 'an old summary gains no new rows');

/* the Christian branch: no Ramadan table, but the summer and the school still shape the year */
const coptic = familyOfFour(1997, 9, 'christian');
const copticBd = livingBasketBreakdown(coptic, 'comfortable');
assert.ok(!copticBd.lines.some(l => l.id === 'ramadan'), 'a Christian household has no Ramadan table: ' + JSON.stringify(copticBd.lines));
assert.ok(copticBd.lines.some(l => l.id === 'school'), 'the school start still shapes September');
console.log('v670 household season: parts add back to the flat basket, twelve months total twelve flat months, September names the school start, the settlement and the statement agree, old summaries are untouched');
