// The Overview prints payroll once: a business with a team and no settled month shows the plan line and no second "Payroll a month" line.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');
const s = createNewLifeState({ country: 'usa', seed: 5 }); ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e8;
const b = createBusiness(s, 'cafe', 'Corner Cafe', { mode: 'full_time' }).biz;
b.staff = [{ id: 'x', name: 'A Barista', role: 'barista', wageLocal: 1800 }];
const text = renderBusinessWorkspace(s, b, 'overview').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.equal((text.match(/Payroll a month/g) || []).length, 1, 'payroll a month is printed once: ' + text);
assert.match(text, /Payroll a month: wages to the roster 1,800 USD/);
assert.ok(!/carries no wage bill of its own/.test(text));
console.log('PASS v222-one-payroll-line');
