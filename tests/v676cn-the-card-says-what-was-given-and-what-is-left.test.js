/* v676cn: the grace line printed the remaining count as if it were the grant. A fixture two months into a three-month grace read
   "You gave them 1 month to find work" - the count that runs down and the count that was granted are two facts, and a save already
   mid-grace when this ships has no grant on file at all, which is not filled in by guessing.
   Three fixtures, named: (a) a fresh grant of three months, (b) a mid-grace save with one month left and no grant stored,
   (c) the run-out month, where the sentence is gone because there is no grace left to count.
   The write-off section and the deposit sentence are fixed here too: the write-off entries were printed inside a collapsed
   disclosure, so the heading showed with nothing under it, and the deposit line's second sentence started lowercase. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const U = await import('../src/ui/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const tick = (S, prop) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } P.tickLandlordMonth(S, prop, P.effectiveMonthlyRentNative(S, prop)); };
const card = (S) => String(U.renderLandlordSectionHtml(S)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fresh = () => {
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  P.leaseRenewalScene(S, prop).choices.find(c => /3 months/.test(c.label)).effect(S);
  return { S, prop };
};

/* (a) a fresh grant of three months: the card says three given, three left */
{
  const { S, prop } = fresh();
  const t = P.normalizeLandlordState(S, prop).tenant;
  assert.equal(Number(t.graceMonthsGiven), 3, 'the grant is stored once, at three');
  const c = card(S);
  assert.match(c, /You gave them 3 months to find work: 3 months left/, 'the card says what was given and what is left: ' + c.slice(c.indexOf('You gave them'), c.indexOf('You gave them') + 90));
}

/* (b) a mid-grace save with one month left and NO grant on file: the sentence prints what it knows and claims nothing else */
{
  const { S, prop } = fresh();
  const t = P.normalizeLandlordState(S, prop).tenant;
  delete t.graceMonthsGiven;          /* the save was made before the grant was stored */
  t.graceMonthsLeft = 1;
  const c = card(S);
  assert.ok(!/You gave them/.test(c), 'no claim about what was given when the save does not know: ' + c.slice(c.indexOf('Time to find work'), c.indexOf('Time to find work') + 90));
  assert.match(c, /Time to find work: 1 month left, at most until \w+ \d{4}/, 'it prints the month left and the month it ends: ' + c.slice(c.indexOf('Time to find work'), c.indexOf('Time to find work') + 90));
}

/* (c) the run-out month: no grace left, so no grace sentence */
{
  const { S, prop } = fresh();
  const t = P.normalizeLandlordState(S, prop).tenant;
  t.graceMonthsLeft = 0;
  const c = card(S);
  assert.ok(!/You gave them|Time to find work:/.test(c), 'the grace sentence is gone when the grace is spent: ' + c.slice(c.indexOf('Tenant:'), c.indexOf('Tenant:') + 260));
}

/* (d) the write-off entries are printed, not hidden behind a collapsed disclosure */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = P.normalizeLandlordState(S, prop).tenant;
  P.ensureTenancyReceivable(S, prop, t, 532394);
  const rec = P.tenancyArrearsReceivable(S, prop, t);
  rec.status = 'written_off'; rec.writtenOff = 532394; rec.balance = 0; rec.reason = 'You wrote it off.';
  const fin = String(V.renderFinanceTabHtml(S, {})).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const i = fin.indexOf('Personal loan write-offs');
  assert.ok(i >= 0, 'the heading prints');
  assert.ok(!/<details|summary/i.test(fin), 'and not inside a collapsed disclosure');
  assert.match(fin.slice(i, i + 160), /532,394 EGP/, 'with the entry under it: ' + fin.slice(i, i + 160));
}

/* (e) the deposit line's second sentence starts a sentence */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const c = card(S);
  assert.ok(c.includes('Deposit held:'), 'the deposit line prints');
  /* v676dj - a one-month deposit names its own signing rent, so the sentence after the figure now reads ", one month of the 4,308
     EGP rent it was signed at" instead of "Taken at a rent no longer on file". The pin still asks that the figure is followed by a
     sentence that starts with a capital, not run into it. */
  /* v676dp - a save with no recorded signing rent says so, naming the rent the home stands at now. */
  assert.match(c, /EGP\s*,?\s*one month taken against a rent this save never recorded; the \w+ stands at [\d,]+ EGP a month now/, 'the sentence after the figure says what the deposit was taken against: ' + c.slice(c.indexOf('Deposit held:'), c.indexOf('Deposit held:') + 200));
}
console.log('ok v676cn the card says what was given and what is left');
