/* v676cz - THE RENEWAL BLOCK READS IN ONE ORDER: the lease is up, the rent, what you can do, and when the answer is due.
   The rent used to arrive after the deadline sentence, so the tester read a price hanging off the end of the block, and the
   offers repeated the consequence the deadline already states ("or they leave and the home is empty. Answer before May 1998
   closes, or they leave."). This pins the order and the single consequence, on his save, for a tenant the pay carries and one
   it does not. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { normalizeLandlordState } = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

function blocks(S) {
  const card = strip(renderLandlordSectionHtml(S));
  const starts = [...card.matchAll(/Renewal waiting for your answer\./g)].map(m => m.index);
  assert.ok(starts.length, 'the card prints renewal blocks: ' + card.slice(0, 200));
  return starts.map((st, n) => card.slice(st, n + 1 < starts.length ? starts[n + 1] : card.length));
}

/* Sophie: no pay to carry a rent, so the choices are the two ways out. */
{
  const b = blocks(openSave())[0]; // Sophie, the first tenancy in his save
  assert.match(b, /The 12-month lease is up\./, 'the lease sentence closes itself: ' + b);
  const rent = b.indexOf('The rent is');
  const choices = b.indexOf('You can ');
  const due = b.indexOf('Answer before');
  assert.ok(rent > 0 && choices > rent && due > choices, 'rent, then the choices, then the deadline: ' + b);
  assert.equal((b.match(/or they leave/g) || []).length, 1, 'the consequence is stated once, by the deadline: ' + b);
  assert.ok(!/\.\s+at\s/.test(b), 'and nothing hangs off a full stop: ' + b);
  assert.match(b, /You can sell with the tenant in place, or let them go at the lease end\./, 'the choices are the buttons she has: ' + b);
}

/* Luke: the rent is over the line, so the choices carry the cap. */
{
  const b = blocks(openSave())[1]; // Luke
  assert.match(b, /You can renew at the most their pay can carry, sell with the tenant in place, or let them go at the lease end\./, 'the capped choices: ' + b);
  assert.equal((b.match(/or they leave/g) || []).length, 1, 'one consequence, not two: ' + b);
}

/* A tenancy the pay carries: the plain choices, and the same order. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_1751');
  const L = normalizeLandlordState(S, prop);
  L.tenant.monthsHere = 12;
  S.people[L.tenant.personId].career.monthlyIncomeNative = 90000;
  L.lease.monthsLeft = 0; L.lease.renewalOffered = true;
  const b = blocks(S).find(x => /You can renew, raise the rent/.test(x));
  assert.match(b, /You can renew, raise the rent or sell with the tenant in place\./, 'the plain choices: ' + b);
  assert.ok(b.indexOf('The rent is') < b.indexOf('You can '), 'and the rent still comes first: ' + b);
}
console.log('Passed v676cz the renewal block reads in one order');
