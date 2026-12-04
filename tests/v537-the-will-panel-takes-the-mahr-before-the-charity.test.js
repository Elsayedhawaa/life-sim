// v537: the will panel's printed numbers follow from one another. Estate, then the deferred mahr (a debt paid first), what is left,
// the charity share of what is left, what is divided. Read off the rendered panel, not the source.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { renderWillHeirSection } = await import('../src/systems/businessLegacy.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ');
const n = s => Number(String(s).replace(/,/g, ''));
const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'egy', birthYear: 1960 }));
S.year = 2024; S.month = 6; S.player.religion = 'muslim'; S.money.cash = 160000; S.money.savings = 60000;
const wife = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', birthYear: 1964 });
S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
S.marriage.couples = [{ id: 'cpl', partners: ['player', wife.id], stage: 'married', money: { mahrDeferred: 77025, mahrDeferredPaid: 0 } }];
S.willPlan = { charityPct: 33, primaryHeirId: null, draftedYear: 2024 };
const t = plain(renderWillHeirSection(S));
const estate = n((t.match(/the estate is ([\d,]+) EGP/) || [])[1]);
const mahr = n((t.match(/Deferred mahr owed to Nour[^:]*: ([\d,]+) EGP\. That leaves ([\d,]+) EGP/) || [])[1]);
const left = n((t.match(/That leaves ([\d,]+) EGP/) || [])[1]);
const pct = n((t.match(/leaves (\d+)% of that \(([\d,]+) EGP\) to charity, so ([\d,]+) EGP is divided/) || [])[1]);
const charity = n((t.match(/leaves \d+% of that \(([\d,]+) EGP\)/) || [])[1]);
const divided = n((t.match(/so ([\d,]+) EGP is divided/) || [])[1]);
assert.ok(estate > 0 && mahr === 77025 && left > 0 && charity > 0 && divided > 0, t.slice(0, 500));
assert.equal(estate - mahr, left, 'the estate less the mahr is what is left');
assert.equal(Math.round(left * 33 / 100), charity, '33% of what is left is the charity figure');
assert.equal(left - charity, divided, 'what is left less the charity is what is divided');
const lines = [...renderWillHeirSection(S).matchAll(/<span class="figs">([\d,]+)/g)].map(m => n(m[1]));
assert.ok(Math.abs(lines.reduce((a, b) => a + b, 0) - divided) <= 1, 'the share lines add to what is divided');
/* no mahr: the sentence reads as before, charity of the estate */
S.marriage.couples[0].money.mahrDeferredPaid = 77025;
const t2 = plain(renderWillHeirSection(S));
assert.ok(!/Deferred mahr/.test(t2) && /leaves 33% of it/.test(t2), t2.slice(0, 300));
console.log('v537 ok');
