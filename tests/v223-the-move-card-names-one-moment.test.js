import assert from 'node:assert/strict';
/* v223 (item 4) - THE MOVE CARD'S TITLE IS THE SAME MOMENT AS ITS BODY. The first card a new business shows read
   "Hawaa Specialty moved" over "Hawaa Specialty moves into a small shop in July", and after a reload it read
   "Hawaa Specialty moved" over "trades from a run from home. Rent is 0 EGP a month" - title, body and journal each
   telling a different moment, and "a run from home" is the phrase moveText refuses to read back. A held move is a
   future move on the card and in the journal; a done move stays "moved"; a business with no move on record says
   where it trades, plainly. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { houseFromHome, restoreBusinessMoveScene } = await import('../src/systems/businessEngine.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 36; S.city = 'Cairo'; S.money.cash = 500000; S.money.savings = 0;
const mk = () => ({ id: 'b1', typeId: 'cafe', name: 'Hawaa Specialty', country: 'egy', city: 'Cairo', level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 3000, monthlyCost: 9000, capitalInvested: 500000, totalCapitalIn: 500000, brandValue: 100, retainedEarnings: 0, repeatRate: 0.5, mode: 'full_time', staff: [], premises: { kind: 'home', label: 'Run from home', monthlyRentLocal: 0, conditionPct: 90 }, loanId: null, misses: 0, debtLocal: 0, monthsLosing: 0, buffs: {}, lastOpUsed: {}, history: [], heirId: null, remote: false, foundedYear: 2024, foundedMonth: 1, manager: null, ownerManaged: true, ownerHoursPerWeek: 40, dead: false, deathCause: null, group: null, brokeOut: false, distressStage: 0, marketSlumpMonths: 0, lastPL: { year: 2026, month: 6, net: 1000, rent: 0 } });

{ // a held move, first show: title and body both name the future month, and the journal says the same
  const b = mk(); S.career.businesses = [b]; S.career.business = b; S.activeScene = null; S.sceneQueue = []; S.journal = [];
  houseFromHome(S, b);
  const sc = S.activeScene;
  assert.ok(sc, 'the move card is up');
  assert.equal(sc.title, 'Hawaa Specialty moves in July 2026', 'the title names the month the move happens');
  assert.ok(sc.text.startsWith('Hawaa Specialty moves into a small shop in July 2026.'), 'the body names the same moment: ' + sc.text);
  assert.ok(!/moved\b/.test(sc.title), 'the title does not claim it happened');
  const j = (S.journal || []).map(x => x.text).join('\n');
  assert.ok(j.includes('moves into a small shop in July 2026'), 'the journal names the same moment');

  // the same card after a save and reload: rebuilt from the held move, not from the stale premises record
  const r = restoreBusinessMoveScene(S, JSON.parse(JSON.stringify(sc)));
  assert.equal(r.title, sc.title, 'after a reload the title is the same moment');
  assert.equal(r.text, sc.text, 'after a reload the body is the same moment');
  assert.ok(!/run from home/.test(r.text), 'never "a run from home"');
}
{ // a move that happened stays "moved": business in its unit, movedFrom on record
  const b = mk(); S.career.businesses = [b]; S.career.business = b;
  b.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', district: null, monthlyRentLocal: 57870, conditionPct: 90, movedFrom: { label: 'run from home', rent: 0 } };
  const r = restoreBusinessMoveScene(S, { key: 'biz_moved_b1', category: 'business', title: 'Hawaa Specialty moved', text: '', choices: [{ label: 'Right', dismiss: true }] });
  assert.equal(r.title, 'Hawaa Specialty moved');
  assert.ok(r.text.startsWith('Hawaa Specialty used to trade from home. It now trades from a small shop.'), 'the done move still reads as done: ' + r.text);
}
{ // no move on record and the business is at home: say where it trades, never "a run from home"
  const b = mk(); S.career.businesses = [b]; S.career.business = b;
  const r = restoreBusinessMoveScene(S, { key: 'biz_moved_b1', category: 'business', title: 'Hawaa Specialty moved', text: '', choices: [{ label: 'Right', dismiss: true }] });
  assert.equal(r.text, 'Hawaa Specialty trades from home and pays no rent.');
  assert.equal(r.title, 'Hawaa Specialty trades from home');
  assert.ok(!/run from home/.test(r.text));
}
console.log('Passed v223 the move card names one moment');
