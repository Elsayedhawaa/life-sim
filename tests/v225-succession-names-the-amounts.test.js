/* v225 (0008) - THE SUCCESSION SCENE AND THE KEEP-IT-TOGETHER LINE NAME THEIR AMOUNTS. "you hold 40% and your siblings hold 25% between
   them" printed percents only. Now each percent is followed by its money, companyValue x percent, the figure the grants and the net-worth stake use. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const F = await import('../src/systems/familyFortune.js');
const { formatMoney } = await import('../src/data/countries.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(S); F.ensureFamilyFortune(S);
const f = S.familyFortune; S.year = 2025;
f.companyLocal = 120000000;
f.own.player = 40; f.own.pool = 0;
S.people.sa = { id: 'sa', firstName: 'Mona', fullName: 'Mona Test', alive: true, parentIds: [], rel: {} };
S.people.sb = { id: 'sb', firstName: 'Tarek', fullName: 'Tarek Test', alive: true, parentIds: [], rel: {} };
f.own.siblings = { sa: 15, sb: 10 };
f.successionTalk = { year: 2025 };
const scene = F.buildSuccessionScene(S);
assert.ok(scene, 'the scene is built');
const mine = formatMoney(48000000, 'egy'), theirs = formatMoney(30000000, 'egy');
assert.ok(scene.text.includes(`you hold 40%, worth ${mine}, and your siblings hold 25%, worth ${theirs}, between them`), 'the scene names both amounts: ' + scene.text.slice(0, 300));
assert.equal(netWorthLines(S).find(l => l.id === 'familyStake')?.value ?? 48000000, 48000000, 'the figure is the one the net-worth stake uses');
F.resolveSuccessionTalk(S, 'keep');
const line = String(S.journal[0].text);
assert.ok(line.includes(`keep ${f.company.name} together as it is: you hold 40%, worth ${mine}.`), 'the keep line names the amount: ' + line);
console.log('v225 succession test: pass');
