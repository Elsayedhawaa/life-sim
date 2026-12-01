// w446: the Education, People and Finance tabs must not wear the country street scene that
// belongs to the Timeline, and must not repeat each other's picture for the same moment.
// (Reported: a US save showed the same Chicago brownstone on Education, People and Finance.)
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { pickDynamicBanner, COUNTRY_SCENES } = await import('../src/ui/views.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
let n = 0, pairs = 0;
for (const c of COUNTRY_IDS) for (let turn = 0; turn < 120; turn++) for (const age of [20, 40]) {
  const S = { country: c, turn, month: 1 + turn % 12, year: 2000 + (turn % 27), seed: 3 + turn, player: { age }, education: { degrees: turn % 2 ? ['x'] : [], university: turn % 3 ? 'u' : null }, career: {}, housing: {}, legal: {}, money: {} };
  const own = COUNTRY_SCENES[c] && COUNTRY_SCENES[c].scene;
  const edu = pickDynamicBanner(S, 'education'), peo = pickDynamicBanner(S, 'people', 'circle'), fin = pickDynamicBanner(S, 'finance', '');
  for (const [name, f] of [['education', edu], ['people', peo], ['finance', fin]]) {
    if (own) assert.notEqual(f, own, `${c} ${name} shows the Timeline street scene ${own} (turn ${turn})`);
    n++;
  }
  // the three tabs must not be the same picture as each other on a country that has a street scene
  if (own) { assert.ok(!(edu === peo && peo === fin), `${c} turn ${turn}: all three tabs share ${edu}`); assert.notEqual(edu, peo, `${c} turn ${turn}: Education and People share ${edu}`); assert.notEqual(peo, fin, `${c} turn ${turn}: People and Finance share ${peo}`); assert.notEqual(edu, fin, `${c} turn ${turn}: Education and Finance share ${edu}`); pairs++; }
}
assert.ok(n > 1500 && pairs > 500, `exercised ${n} banners, ${pairs} country-scene cases`);
console.log(`w446 tab banners: ok (${n} banners, ${pairs} street-scene cases)`);
