/* Nasr City 2000: 610 EGP/m2 is 2026 money era-scaled in 2000.
   Card and month read monthlyRentLocal; basis must say it was scaled. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { listCommercialPremises } = await import('../src/systems/businessPremises.js');
const S = { country:'egy', city:'Cairo', year:2000, month:5, housing:{properties:[]}, career:{businesses:[]}, money:{cash:1e9} };
const u = listCommercialPremises(S, 'Cairo', 'egy', 'egy', null, 'Nasr City').find(x => x.typeKind==='shop' && x.areaM2===45);
assert.ok(u, 'Nasr City 45m2 shop exists');
assert.equal(u.rentPerSqm, 38, `610 era-scaled: ${u.rentPerSqm}`);
assert.equal(u.monthlyRentLocal, u.rentPerSqm * 45, `quoted rent ${u.monthlyRentLocal}`);
assert.match(u.rentBasis, /\. The source figure is a 2026 asking rent, scaled to this year by the general price index$/, u.rentBasis);
const st = listCommercialPremises({ ...S, country:'deu', city:'Stuttgart' }, 'Stuttgart', 'deu', 'deu', null, null).find(x => x.typeKind==='shop' && x.areaM2===45);
assert.ok(st && /^BASELINE ESTIMATE/.test(st.rentBasis) && !/2026 asking rent/.test(st.rentBasis), 'baseline row carries no source-figure note: ' + (st && st.rentBasis));
console.log('PASS shop-rent-era-label', u.monthlyRentLocal, u.rentBasis);
