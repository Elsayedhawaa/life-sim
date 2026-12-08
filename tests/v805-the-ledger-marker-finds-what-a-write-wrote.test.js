/* v805 - A LEDGER READ BY A COUNT TAKEN BEFORE THE WRITE IS NOT A READ OF THE WRITE. The ledger is newest first and capped at
   400 lines, so once it is full a new line pushes the oldest one off and the length never changes: a caller that took the
   length before its work and sliced by it got nothing at all. That is how the launch card lost its parts on a played save.
   ledgerMarker and ledgerSince are the named pair that answers "what did this write", and they are read here against a ledger
   that has already hit the cap. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, recordLedgerEntry, ledgerMarker, ledgerSince, LEDGER_KEEP } = await import('../src/core/schema.js');
const { findVentureRow, createBusiness } = await import('../src/systems/businessEngine.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');

const full = () => {
  const S = createNewLifeState({ country: 'egy', seed: 23 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e8;
  for (let i = 0; i < LEDGER_KEEP + 40; i++) recordLedgerEntry(S, -1, 'old line ' + i, 'general');
  assert.equal(S.ledger.length, LEDGER_KEEP, 'the ledger is at its cap before the write');
  return S;
};

test('what a write wrote is read from the marker, not from a count', () => {
  const S = full();
  const mark = ledgerMarker(S);
  const before = S.ledger.length;
  recordLedgerEntry(S, -250, 'the line this test wrote', 'general');
  recordLedgerEntry(S, -50, 'and a second one', 'general');
  const wrote = ledgerSince(S, mark);
  assert.equal(S.ledger.length, before, 'the ledger is still the same length, which is why a count cannot find the write');
  assert.deepEqual(wrote.map(e => e.label), ['and a second one', 'the line this test wrote'], 'exactly the two lines written, newest first');
});

test('the card names its parts on a ledger that has hit the cap, and they add up', () => {
  const S = full();
  const html = String(renderLaunchScreen(S, { ...findVentureRow(S, 'cafe'), lastPL: null }, {}));
  const flat = html.replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');
  const at = flat.indexOf('What the press takes');
  assert.ok(at >= 0, 'the card names the parts on a full ledger: ' + flat.slice(0, 200));
  const note = flat.slice(at, at + 400).split(/No street picked|Where it trades|How you run it/)[0];
  const parts = [...note.matchAll(/([\d,]+) EGP/g)].map(m => Number(m[1].replace(/,/g, '')));
  const headline = Number((flat.match(/To open ([\d,]+) EGP/) || [])[1].replace(/,/g, ''));
  assert.equal(parts.length, 4, 'stock, hiring, rent and the capital it holds: ' + note.slice(0, 200));
  assert.equal(parts.reduce((a, b) => a + b, 0), headline, 'the four parts are the headline');
});
