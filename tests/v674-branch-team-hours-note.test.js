// v674: a part-time branch's Team tab prints the roster's bill and what the month charged, and says why they differ - the
// 18/40 share. The sentence is payrollHoursNote, the one owner of those words, and it prints only where the two figures on
// the screen actually disagree: a roster already priced part-time has nothing to explain and a full-time shop pays no factor.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e9;
const parent = createBusiness(S, 'cafe', 'Corner Cafe', { mode: 'part_time' }).biz;
parent.lastPL = { year: 2025, month: 2, revenue: 5000, costs: 4200, tax: 0, net: 800, items: [], capacity: [] };
const roster = [{ id: 'e1', name: 'Mona Fahmy', role: 'barista', wageLocal: 1520, skill: 55, morale: 40 }, { id: 'e2', name: 'Hala Said', role: 'barista', wageLocal: 760, skill: 45, morale: 40 }];
// a shop already on the books: its roster is not priced by mode (v669), so the part-time factor still applies to it
const branch = { ...parent, id: 'branch1', isBranch: true, parentBusinessId: parent.id, name: 'Corner Cafe Nasr City', city: 'Cairo', staff: roster, demandAnchorV656: false, rotaByModeV673: false };
// the month charged the 18/40 share of a roster priced full-time
const short = { ...branch, lastPL: { ...parent.lastPL, staffWages: 1026, wages: 1026, benefits: 0, manager: 0 } };
const html = renderBusinessWorkspace(S, short, 'team');
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(text, /Payroll a month 2,280/, 'the roster bill prints: ' + text);
assert.match(text, /Wages charged last month 1,026/, 'and what the month charged prints beside it');
assert.match(text, /Part-time: the shop opens 18 of the 40 hours a week, so the month charges 45% of the roster/, 'the note explains the pair');
assert.match(text, /The roster line above is the full-time bill, the charged line is what the month took\./, 'and says which line is which');
// a roster already priced part-time charged in full: the two figures agree, so there is nothing to explain
const paid = { ...branch, lastPL: { ...parent.lastPL, staffWages: 2280, wages: 2280, benefits: 0, manager: 0 } };
assert.ok(!renderBusinessWorkspace(S, paid, 'team').includes('Part-time:'), 'no note where the two bills agree');
// a full-time shop pays no factor
const full = { ...branch, mode: 'full_time', lastPL: { ...parent.lastPL, staffWages: 2280, wages: 2280, benefits: 0, manager: 0 } };
assert.ok(!renderBusinessWorkspace(S, full, 'team').includes('Part-time:'), 'no note on a shop that pays its full roster');
// a branch with no settled month has no charge to explain
assert.ok(!renderBusinessWorkspace(S, { ...branch, lastPL: null }, 'team').includes('Part-time:'), 'no note before the first month settles');
console.log('v674 branch team hours note: ok');
