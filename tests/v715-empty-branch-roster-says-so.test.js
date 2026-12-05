// v715: a branch Team tab with nobody on the roster says it is empty and opens the hiring desk. The sentence is the hiring
// desk's own, printed from one owner, so the two screens cannot drift apart.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
const parent = createBusiness(S, 'cafe', 'Corner Cafe', { mode: 'part_time' }).biz;
parent.lastPL = { year: 2025, month: 2, revenue: 5000, costs: 4200, tax: 0, net: 800, items: [], capacity: [] };
const branch = { ...parent, id: 'branch1', isBranch: true, parentBusinessId: parent.id, name: 'Corner Cafe Nasr City', city: 'Cairo', staff: [], lastPL: { ...parent.lastPL } };
S.career.businesses = [parent, branch];
const empty = renderBusinessWorkspace(S, branch, 'team');
assert.ok(empty.includes('No staff yet, it is just you.'), 'the empty roster says so');
assert.match(empty, /<button class="bd-link" data-action="biz-tab" data-area="more-team">Hiring and shifts<\/button>/, 'and the way to hire is pressable from this tab');
const desk = renderBusinessWorkspace(S, branch, 'more-team');
assert.ok(desk.includes('No staff yet, it is just you.'), 'the hiring desk still says it');
const roles = readFileSync(new URL('../src/systems/businessRoles.js', import.meta.url), 'utf8');
const screens = readFileSync(new URL('../src/ui/businessScreens.js', import.meta.url), 'utf8');
const copies = (roles + screens).split('No staff yet, it is just you.').length - 1;
assert.equal(copies, 1, 'the sentence is written once, in businessRoles.js');
const staffed = { ...branch, staff: [{ id: 'e1', name: 'Mona Fahmy', role: 'barista', wageLocal: 900, skill: 55, morale: 40 }] };
const withStaff = renderBusinessWorkspace(S, staffed, 'team');
assert.ok(!withStaff.includes('No staff yet'), 'a staffed branch does not claim to be empty');
assert.ok(!withStaff.includes('data-area="more-team"'), 'and does not offer the way out');
console.log('v715 empty branch roster says so: ok');
