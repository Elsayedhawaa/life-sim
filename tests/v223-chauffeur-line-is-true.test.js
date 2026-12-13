import assert from 'node:assert/strict';
/* v223 C2 - THE CHAUFFEUR LINE MUST BE TRUE. The Household Staff panel said "A chauffeur drives you without a licence."
   whenever the licence was not valid, hired or not. With nobody hired no chauffeur drives him. The line now offers the hire
   only when no chauffeur is on the books and there is no valid licence, and a hired chauffeur reads "Your driver drives you." */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { toggleHouseholdStaff } = await import('../src/systems/completeLifeSystems.js');
const v = await import('../src/ui/views.js');
const mk = () => { const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1986, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 5000000; S.drivingLicence = null; return S; };
const text = S => v.renderRealEstateTabHtml(S, { reSub: 'myhome' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
{ const S = mk(); const t = text(S);
  assert.ok(!/A chauffeur drives you without a licence/.test(t), 'the untrue sentence is gone with nobody hired');
  assert.ok(/Hire a driver on the card for your home and they drive you without a licence/.test(t), 'no licence, no chauffeur: the line offers the hire'); }
{ const S = mk(); toggleHouseholdStaff(S, 'chauffeur'); const t = text(S);
  assert.ok(/Your driver drives you\./.test(t), 'a hired chauffeur is named as the driver');
  assert.ok(!/without a licence/.test(t), 'no offer once one is hired'); }
{ const S = mk(); S.drivingLicence = { valid: true, issuedYear: 2010, expiresYear: 2040 }; const t = text(S);
  assert.ok(!/chauffeur drives you|drive you without a licence/.test(t), 'a valid licence, nobody hired: no chauffeur line'); }
console.log('v223 C2: the chauffeur line is true - OK');
