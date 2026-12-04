import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, findVentureRow, evaluateBusinessLaunch } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { techAction, techBase, techOfficePremises, TECH_OFFICES } from '../src/systems/techStartup.js';

/* A tech founder launches on the bottom rung of its own office ladder, and the card, the premises and the settled month
   read one rent. The ladder's multiples are design estimates; the test asserts that one function owns the figure. */
for (const country of ['usa', 'egy']) {
  const S = createNewLifeState({ country, seed: 94 }); ensureExtendedState(S);
  S.year = 2026; S.player.age = 30; S.money.cash = 1e9;
  const card = evaluateBusinessLaunch(S, findVentureRow(S, 'tech_founder'));
  createBusiness(S, 'tech_founder', 'Tiny Labs', { mode: 'full_time' });
  const b = S.career.businesses[0];
  assert.equal(b.tech.office, 'home', country + ': the record names the Home studio');
  assert.equal(b.premises.kind, 'home', country + ': and the premises are that room');
  assert.equal(b.premises.monthlyRentLocal, techOfficePremises(S, b, 'home').monthlyRentLocal, country + ': the premises are the ladder rung');
  const pl = computeBusinessMonthFull(S, b);
  assert.equal(card.rentEstimateLocal, pl.rent, country + ': the card quotes the rent the month settles');
  assert.equal(pl.rent, 0, country + ': the Home studio has no rent');
  /* the ladder still prices every rung as techBase x its multiple, and back to home reads 0 */
  for (const id of ['coworking', 'office', 'campus', 'home']) {
    S.month++; b.tech.officeMonth = 0;
    assert.ok(techAction(S, b, 'office', id).ok, id);
    assert.equal(b.premises.monthlyRentLocal, Math.round(techBase(S, b) * TECH_OFFICES.find(o => o.id === id).rent), country + ': ' + id);
  }
  assert.equal(b.premises.monthlyRentLocal, 0, country + ': back to home reads 0');
}
console.log('A tech founder launches in the Home studio: card, premises and settled month read one rent, and the office ladder still prices each rung.');
