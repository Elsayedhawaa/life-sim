// v225: a booking by id for a procedure the player's sex cannot have is refused by the engine, not only hidden by the list; the list and the
// booking read one table. The procedure rows carry no "+N Looks" game chip. Inline fixture.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const L = await import('../src/systems/completeLifeSystems.js'); const V = await import('../src/ui/views.js');
const mk = g => { const S = sc.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: g }); sc.ensureExtendedState(S); S.year = 2005; S.month = 5; S.player.age = 30; S.money.cash = 90000000; return S; };
for (const [id, only] of Object.entries(L.SURGERY_ONLY_FOR)) {
  const other = only === 'f' ? 'm' : 'f';
  const S = mk(other); const cash = S.money.cash;
  const r = L.undergoSurgeryOrFertility(S, 'surgery', id);
  assert.equal(r.ok, false, `${id}: refused for a ${other}`); assert.equal(S.money.cash, cash, `${id}: nothing was charged`);
  assert.ok(!(S.medical.surgeryYears || {})[id], `${id}: not recorded as done`);
}
{ const S = mk('f'); const r = L.undergoSurgeryOrFertility(S, 'surgery', 'breast_aug'); assert.equal(r.ok !== false, true, 'a woman can still book breast augmentation: ' + (r.msg || '')); }
{ const S = mk('m'); assert.equal(L.undergoSurgeryOrFertility(S, 'surgery', 'hair_transplant').ok !== false, true, 'a man can book a hair transplant'); }
const page = g => V.renderLifestyleTabHtml(mk(g), { lifeSub: 'medical' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
for (const g of ['m', 'f']) assert.ok(!/\+\d+ Looks/.test(page(g)), 'no "+N Looks" chip');
console.log('v225 surgery booking refuses the other sex - OK');
