/* The Ownership menu row says "will, heir, registered owner"; the screen showed the owner and no heir. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const bs = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5;
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000, repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: 50000, totalCapitalIn: 50000, staff: [], history: [], foundedYear: 1997, foundedMonth: 1 };
S.career.businesses = [biz];
const html = bs.renderBusinessWorkspace(S, biz, 'more-succession');
assert.ok(typeof html === 'string', 'found a renderer for the Ownership desk: ' + 'no string');
const text = html.replace(/<[^>]+>/g, ' ');
assert.ok(/Heir\s+Not named/.test(text), 'no heir named prints "Heir  Not named": ' + text.slice(0, 300));
const kid = Object.values(S.people).find(p => p && p.alive && p.id !== 'player' && p.fullName);
assert.ok(kid, 'someone alive to name');
biz.heirId = kid.id;
const named = bs.renderBusinessWorkspace(S, biz, 'more-succession').replace(/<[^>]+>/g, ' ');
assert.ok(named.includes(kid.fullName), 'the named heir prints');
console.log('v223 T8: the ownership screen has an heir row - OK');
