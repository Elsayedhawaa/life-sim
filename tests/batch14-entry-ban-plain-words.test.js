/* Batch14 gate-A: the passport desk says an entry ban and the renewal
   window in plain words (Batch12 simple-English sweep, e9ade0a7):
   "you cannot come back", not "no re-entry"; "before it ends", not
   "before expiry". The older medical-visa pin still expects the hard
   words; this pins the plain sentences whole, as the player reads them. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderWorldTabHtml } = await import('../src/ui/views.js');

const v = createNewLifeState({ country: 'egy', seed: 7 });
ensureExtendedState(v);
v.player.age = 34; v.year = 2026; v.month = 6; v.money.cash = 500000;
v.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2034 }];
v.legal.entryBans = { gbr: 2031 };
v.legal.entryBanReasons = { gbr: 'deportation after a failed appeal' };
v.legal.residency = { kind: 'work_visa', country: 'egy', permitName: 'Work Permit', expiresYear: 2027, expiresMonth: 3, yearsInCountryLegally: 3 };

const html = renderWorldTabHtml(v, {});
assert.ok(html.includes('<strong>Entry ban, the United Kingdom:</strong> you cannot come back until 2031 (deportation after a failed appeal).'),
  'entry ban sentence reads plain and whole');
assert.ok(html.includes('Renewal opens January 2027, two months before it ends.'),
  'renewal window sentence reads plain and whole');
assert.ok(!html.includes('no re-entry') && !html.includes('before expiry'),
  'hard words stay out of the passport desk');

console.log('batch14 entry ban plain words: ok');
