import assert from 'node:assert/strict';
/* v223 B - THE HIRE QUOTE IS THE WAGE THE HIRE CHARGES. The "Hire an employee" list priced each role with
   roleWageLocal(S, role, country) and no business, which is the country's band wage. The press charges
   hireWageFor, which passes the business so a food shop is paid the sourced cafe posting. The list said
   Chef 990 and the press took 446. Both now read hireWageFor. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderStaffListHtml } = await import('../src/systems/businessRoles.js');
const { hireBusinessEmployee, hireWageFor, staffRolesForType } = await import('../src/systems/businessStaff.js');

const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 5000000;
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', city: 'Cairo', level: 1, maxLevel: Infinity, volatility: 0, monthlyRev: 30000, capitalInvested: 500000, totalCapitalIn: 500000, debtLocal: 0, staff: [] };
S.career.businesses = [biz]; S.career.business = biz;
const html = renderStaffListHtml(S, biz);
const roles = staffRolesForType(biz).filter(r => String(r).toLowerCase() !== 'manager');
assert.ok(roles.length >= 2, 'the cafe hires more than one role');
const num = n => Math.round(n).toLocaleString('en-US');
let checked = 0;
for (const role of roles) {
  const quote = hireWageFor(S, biz, role);
  const m = html.match(new RegExp(`data-role="${role}"[^>]*>[^<]*</button><span class="biz-hire-quote">([^<]*)</span>`));
  assert.ok(m, `the hire list has a quote for ${role}`);
  assert.ok(m[1].includes(`${num(quote)} EGP`), `the list quotes ${role} at the wage the hire charges (${num(quote)}), not ${m[1].trim()}`);
  const S2 = structuredClone(S); const b2 = S2.career.businesses[0];
  const before = S2.money.cash;
  const r = hireBusinessEmployee(S2, b2, role);
  assert.ok(r.ok, `hired ${role}`);
  assert.equal(before - S2.money.cash, quote, `the cash taken for ${role} equals the quote on the list`);
  checked++;
}
console.log(`v223 B: ${checked} hire quotes equal their charge - OK`);
