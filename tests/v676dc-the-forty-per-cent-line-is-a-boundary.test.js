/* v676dc - THE 40% LINE IS A BOUNDARY. The July diary read "the rent takes 40% of their pay, more than the 40% of pay a new tenancy
   can be let at": the share printed as exactly the line, and the comparison called it over it. Two rounded money figures compared as
   a float ratio, so a rent at the line came out a hair above it. This pins the boundary itself - the line, and one point either side -
   on the reader every card and scene uses. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');

/* his villa: an Egyptian tenancy, so pay and rent are in the same money and the share is the ratio of two figures on the card */
const villa = (S) => S.housing.properties.find(p => p.id === 'prop_1751');
function withPay(S, payLocal) {
  const prop = villa(S);
  const t = P.normalizeLandlordState(S, prop).tenant;
  S.people[t.personId].career = S.people[t.personId].career || {};
  S.people[t.personId].career.monthlyIncomeNative = payLocal;
  return { prop, t };
}
const rent = (S) => P.tenancyOverLine(S, villa(S), P.normalizeLandlordState(S, villa(S)).tenant).rentLocal;

/* 1. exactly at the line: not over it, and the card does not say "more than 40%". */
{
  const S = openSave();
  const { prop, t } = withPay(S, Math.round(rent(S) / 0.4));
  const line = P.tenancyOverLine(S, prop, t);
  assert.equal(line.over, false, 'a rent at exactly 40% of pay is at the line, not over it: ' + JSON.stringify({ rent: line.rentLocal, pay: line.payLocal, pct: line.sharePct }));
  assert.equal(line.sharePct, 40, 'and the share printed is 40%: ' + line.sharePct);
  const clause = P.rentAffordabilityClause(S, prop, t);
  assert.ok(!/more than the 40%|just over the 40%/.test(clause), 'so the card does not call it over the line: ' + clause);
  assert.match(clause, /40% of their pay/, 'it prints the share and stops there: ' + clause);
}

/* 2. one point below: still not over. */
{
  const S = openSave();
  const { prop, t } = withPay(S, Math.round(rent(S) / 0.39));
  const line = P.tenancyOverLine(S, prop, t);
  assert.equal(line.over, false, '39% of pay is under the line');
  assert.equal(line.sharePct, 39, 'and reads as 39%: ' + line.sharePct);
  assert.ok(!/over the 40%/.test(P.rentAffordabilityClause(S, prop, t)), 'with nothing said about the line');
}

/* 3. one point above: over, and the words say so with a figure that agrees. */
{
  const S = openSave();
  const { prop, t } = withPay(S, Math.round(rent(S) / 0.41));
  const line = P.tenancyOverLine(S, prop, t);
  assert.equal(line.over, true, '41% of pay is over the line');
  assert.equal(line.sharePct, 41, 'and reads as 41%: ' + line.sharePct);
  const clause = P.rentAffordabilityClause(S, prop, t);
  assert.match(clause, /41% of their pay, more than the 40% of pay/, 'the sentence says more than the line: ' + clause);
}

/* 4. a hair over the line, still rounding to 40%: over, and the word is "just over", never "more than 40%" beside a printed 40%. */
{
  const S = openSave();
  const { prop, t } = withPay(S, Math.round(rent(S) / 0.4) - 2); /* two units less pay: the rent is a fraction over the line */
  const line = P.tenancyOverLine(S, prop, t);
  assert.equal(line.over, true, 'a rent a fraction over the line is over it: ' + JSON.stringify({ rent: line.rentLocal, pay: line.payLocal }));
  assert.equal(line.sharePct, 40, 'and it still rounds to 40%: ' + line.sharePct);
  const clause = P.rentAffordabilityClause(S, prop, t);
  assert.ok(!/40% of their pay, more than the 40%/.test(clause), 'so the word cannot be "more than": ' + clause);
  assert.match(clause, /40% of their pay, just over the 40% of pay/, 'it reads as just over the line: ' + clause);
}

/* 5. every reader of the line agrees: the flag the renewal and the card read is this one comparison. */
{
  const S = openSave();
  const { prop, t } = withPay(S, Math.round(rent(S) / 0.4));
  assert.equal(P.rentIsOverLine(rent(S), P.tenancyOverLine(S, prop, t).payLocal), false, 'at the line, not over');
  assert.equal(P.rentIsOverLine(rent(S) + 2, P.tenancyOverLine(S, prop, t).payLocal), true, 'two units over, over');
}
console.log('Passed v676dc the forty per cent line is a boundary');
