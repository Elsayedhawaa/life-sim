import assert from 'node:assert/strict';
/* v223 B2 - A PROMOTION PAYS WHAT A HIRE OF THAT ROLE PAYS. promoteBusinessEmployee and the promote buttons priced the new
   role with roleWageLocal and no business (the country band wage), while a hire of the same role is charged hireWageFor
   (the sourced posting for a food shop). Promoting a cleaner to cashier paid the band wage (10,000), a hired cashier the posting (7,700).
   Both now read hireWageFor. Only the wage a promotion sets from now on moves; no stored wage is restated. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderStaffListHtml, promoteBusinessEmployee, promotionTargetsFor } = await import('../src/systems/businessRoles.js');
const { hireBusinessEmployee, hireWageFor, ensureStaffArray } = await import('../src/systems/businessStaff.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 5000000;
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', city: 'Cairo', level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 30000, capitalInvested: 500000, totalCapitalIn: 500000, debtLocal: 0, staff: [] };
S.career.businesses = [biz]; S.career.business = biz;
assert.ok(hireBusinessEmployee(S, biz, 'cleaner').ok, 'hired a cleaner');
const emp = ensureStaffArray(S, biz)[0];
emp.skill = 90;
const targets = promotionTargetsFor(S, biz, emp);
assert.ok(targets.includes('cashier'), 'the cleaner can move up to cashier');
const t = 'cashier'; // band wage 10,000, posting wage 7,700: the two lookups disagree on this role (manager and waiter agree, so they would not prove anything)
const num = n => Math.round(n).toLocaleString('en-US');
const html = renderStaffListHtml(S, biz, emp.id);
const btn = (html.match(new RegExp(`data-action="biz-promote"[^>]*data-role="${t}"[^>]*>`)) || [''])[0];
assert.ok(btn.includes(`wage ${num(hireWageFor(S, biz, t))} EGP`), `the promote button quotes ${t} at the hire wage ${num(hireWageFor(S, biz, t))}: ${btn.slice(-120)}`);
const before = emp.wageLocal;
const r = promoteBusinessEmployee(S, biz, emp.id, t);
assert.ok(r.ok, 'promoted');
assert.equal(emp.wageLocal, hireWageFor(S, biz, t), 'the promoted wage equals the wage a hire of that role is charged');
assert.notEqual(emp.wageLocal, before, 'the wage moved');
console.log('v223 B2: a promotion pays the hire wage - OK');
