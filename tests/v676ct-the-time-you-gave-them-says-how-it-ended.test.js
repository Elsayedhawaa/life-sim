// The three months the player grants end in one of two ways: the countdown runs out, or the tenant finds work inside it. The second
// used to happen silently - the countdown vanished from the card and the diary never said why - and the card's "until" date was
// computed as the last month the grace runs while the engine clears the field in the month after. Both are said from one place now,
// and the card's month is pinned against the month the field actually reaches zero.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const UI = await import('../src/ui/propertyLandlord.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sophie = (S) => {
  const prop = S.housing.properties.find(p => p.landlord && p.landlord.tenant && (S.people[p.landlord.tenant.personId] || {}).firstName === 'Sophie');
  return { prop, t: prop.landlord.tenant };
};

// 1. The card names the month the engine will end the grace, and it is the month the field reaches zero.
{
  const S = openSave();
  const { prop, t } = sophie(S);
  S.year = 1998; S.month = 5;
  t.jobLost = true; t.graceMonthsLeft = 3; t.graceMonthsGiven = 3; t.graceEndedEarly = null;
  const card = flat(UI.renderLandlordSectionHtml(S));
  /* v676dd - the date reads as the end of the limit, not a promise: the grace can end early when they find work. */
  assert.match(card, /3 months left, at most until August 1998/, 'the card names the month the countdown can end: ' + card.slice(card.indexOf('You gave'), card.indexOf('You gave') + 160));
  assert.ok(!/left, until August 1998/.test(card), 'and does not promise it');
  let found = null;
  for (let seed = 1; seed < 400 && !found; seed++) {
    const C = openSave();
    C.year = 1998; C.month = 5;
    const { prop: cp, t: ct } = sophie(C);
    ct.jobLost = true; ct.graceMonthsLeft = 3; ct.graceMonthsGiven = 3; ct.graceEndedEarly = null;
    C.rngState = seed;
    const seq = [];
    for (let m = 0; m < 3; m++) {
      C.month += 1;
      P.tickLandlordMonth(C, cp);
      seq.push(ct.graceMonthsLeft + (ct.jobLost ? '' : 'W'));
    }
    if (seq.join(',') === '2,1,0') found = { seq, month: C.month };
  }
  assert.ok(found, 'a stream where nobody finds work inside the grace exists, and the countdown runs 2, 1, 0');
  assert.equal(found.month, 8, 'and the month it reaches zero is August, the month the card named: ' + found.seq.join(','));
}

// 2. A tenant who finds work inside the grace: the card and the diary say the time ended there, and when.
{
  let done = null;
  for (let seed = 1; seed < 400 && !done; seed++) {
    const S = openSave();
    S.year = 1998; S.month = 5;
    const { prop, t } = sophie(S);
    t.jobLost = true; t.graceMonthsLeft = 3; t.graceMonthsGiven = 3; t.graceEndedEarly = null;
    S.rngState = seed;
    S.month = 6;
    const before = (S.journal || []).length;
    P.tickLandlordMonth(S, prop);
    if (!t.jobLost && t.graceMonthsLeft === 0) {
      const all = S.journal || [];
      const lines = all.slice(0, Math.max(0, all.length - before)).map(e => String(e.text || '')).filter(x => /found a new job/.test(x));
      done = { S, prop, t, lines };
    }
  }
  assert.ok(done, 'a stream where she finds work inside the grace exists');
  const { S, t, lines } = done;
  assert.ok(t.graceEndedEarly && t.graceEndedEarly.month === 6 && t.graceEndedEarly.year === 1998, 'the tenancy keeps the month the time ended');
  assert.ok(lines.length && /The time you gave them ended here/.test(lines[0]), 'the diary says the time ended there and what comes next: ' + (lines[0] || 'no line'));
  const card = flat(UI.renderLandlordSectionHtml(S));
  assert.match(card, /The time you gave them ended in June 1998, when they found work at /, 'and the card says it too: ' + card.slice(card.indexOf('The time'), card.indexOf('The time') + 200));
  // a fresh grant clears the old record
  t.jobLost = true;
  P.giveTenantTime(S, S.housing.properties.find(p => p.landlord && p.landlord.tenant === t).id);
  assert.equal(t.graceEndedEarly, null, 'granting time again clears the record of the last one');
  assert.equal(t.graceMonthsLeft, 3, 'and starts a fresh three months');
}
console.log('PASS v676ct-the-time-you-gave-them-says-how-it-ended');
