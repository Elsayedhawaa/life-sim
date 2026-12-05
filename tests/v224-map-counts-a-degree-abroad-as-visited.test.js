// v224: the passport page's map read "Visited, none yet" and listed the UK under "Not visited yet" for a man whose Education tab says
// "Studied in United Kingdom" (a degree earned there) and whose only UK visa expired in 1996. A degree abroad is a country visited.
// An expired visa still does not read as a "valid visa held". Inline fixture; nothing reads his save.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { getCountryMapStatus } = await import('../src/ui/worldMap.js');
const mk = () => { const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; return S; };
{ const S = mk(); assert.equal(getCountryMapStatus(S).gbr, 'none', 'nothing abroad: not visited'); }
{ const S = mk(); S.education.degreeCountries = { business: 'gbr' };
  S.legal.touristVisas = [{ id: 'uk_visitor', regionLabel: 'UK Standard Visitor', issuedYear: 1994, expiresYear: 1996 }];
  assert.equal(getCountryMapStatus(S).gbr, 'visited', 'studied in the UK: visited, though the only visa expired'); }
{ const S = mk(); S.education.degreeCountries = { business: 'egy' };
  assert.equal(getCountryMapStatus(S).egy, 'home', 'a degree at home changes nothing'); }
{ const S = mk(); S.legal.touristVisas = [{ id: 'uk_visitor', regionLabel: 'UK Standard Visitor', issuedYear: 1997, expiresYear: 2000 }];
  assert.equal(getCountryMapStatus(S).gbr, 'visa', 'a live visa still reads as a visa held'); }
console.log('v224 map counts a degree abroad as visited - OK');
