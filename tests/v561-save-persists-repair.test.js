import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';

/* The repair has to reach the file, not only the settled month: a save that still stores a home business and a ghost
   manager opens that way again on any build without the repair. This reads the stored text back, not the live state. */
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
  key: i => [...store.keys()][i] ?? null,
  get length() { return store.size; }
};
const s = createNewLifeState({ country: 'egy', seed: 21 });
ensureExtendedState(s); s.year = 2026; s.month = 4; s.player.age = 36; s.money.cash = 5e7;
const r = createBusiness(s, 'roastery_chain', 'Hawaa Specialty', { mode: 'full_time' });
assert.ok(r.ok, r.msg);
const biz = s.career.businesses.find(b => b.typeId === 'roastery_chain');
biz.staff = [{ id: 'm1', name: 'Hassan Badawy', role: 'manager', skill: 60, wageLocal: 940, morale: 80 }];
biz.manager = { id: 'ghost', name: 'Yasser Fawzy', wage: 1737, skill: 79 };
biz.premises = { kind: 'home', unitId: 'home', label: 'Run from home', monthlyRentLocal: 0, conditionPct: 100 };
const branch = JSON.parse(JSON.stringify(biz));
branch.id = 'biz_branch'; branch.name = 'Hawaa Specialty, Second shop Alexandria'; branch.isBranch = true;
branch.parentBusinessId = 'biz_gone'; branch.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 565, conditionPct: 90, city: biz.city };
s.career.businesses.push(branch);

const { writeSave } = await import('../src/core/saveSafety.js');
writeSave(localStorage, s);
const key = [...store.keys()].find(k => { try { return !!JSON.parse(store.get(k)).career; } catch { return false; } });
assert.ok(key, 'a save was written');
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const loaded = loadGameFromStorage();
assert.ok(loaded, 'the save loads');
const stored = JSON.parse(store.get(key));
const storedBiz = stored.career.businesses.find(b => b.id === biz.id);
const storedBranch = stored.career.businesses.find(b => b.id === 'biz_branch');
assert.equal(storedBiz.premises.kind, 'rented', 'the stored record has a real unit, not a home');
assert.ok(storedBiz.premises.monthlyRentLocal > 0, 'and a rent');
assert.equal(storedBiz.manager.name, 'Hassan Badawy', 'the stored manager is the man on the roster');
assert.equal(storedBiz.manager.wage, 940, 'at the wage the month pays');
assert.equal(storedBranch.parentBusinessId, biz.id, 'the stored branch is under the parent that exists');
console.log('A repaired save is written back: unit, rent, manager and branch parent all stored, not only held in memory.');
