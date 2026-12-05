// The arrears balance is rent and only rent. The deposit is a separate pot the engine pays that rent out of when the tenancy ends,
// so a row that says the deposit is "included" in the balance is telling the player part of the rent is already covered when it is
// not. The row says what the deposit is held against, and what it would leave if they went.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const S = openSave();
const prop = S.housing.properties.find(p => p.landlord && p.landlord.tenant && (S.people[p.landlord.tenant.personId] || {}).firstName === 'Karim');
assert.ok(prop, 'the fixture holds the villa');
const t = prop.landlord.tenant;
const dep = Math.round(prop.landlord.deposit.amountLocal);
const owed = P.tenantArrearsLocal(S, prop, t);
assert.equal(owed, 446698, 'his villa owes eight months of rent');
assert.equal(dep, 140086, 'and he holds a two-month deposit');
// the balance is rent only: the journal adds one month's rent at a time and never the deposit
const lines = (S.journal || []).filter(e => /Karim Soliman is late with the rent/.test(String(e.text || e.msg || '')));
assert.ok(lines.length >= 8, 'the journal carries the month-by-month accrual: ' + lines.length);
const amounts = lines.map(e => Number(String(e.text || e.msg).match(/([\d,]+) EGP now owed/)[1].replace(/,/g, ''))).slice(0, 8).reverse();
assert.equal(amounts.length, 8, 'eight months behind');
for (let i = 1; i < amounts.length; i++) {
  const step = amounts[i] - amounts[i - 1];
  assert.ok(step > 50000 && step < 60000, 'each month adds one month of rent (' + step + '), never the deposit: ' + amounts.join(' -> '));
}
assert.equal(amounts[amounts.length - 1], owed, 'and the last line is the balance on the row');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const row = flat(renderPeopleTabHtml(S));
assert.match(row, new RegExp(`owes 446,698 EGP, with the 140,086 EGP deposit you hold against it, which would leave 306,612 EGP if they went`), 'the row names the deposit as held against the debt, and what it would leave: ' + row.slice(row.indexOf('Karim'), row.indexOf('Karim') + 300));
assert.ok(!/including the [\d,]+ EGP deposit/.test(row), 'and never claims the deposit is part of the rent owed');
// the same balance on both screens once the tenancy holds a receivable
const rec = P.adoptTenancyArrears(S, prop, t);
assert.ok(rec && Math.round(rec.balance) === 446698, 'adoption keeps the balance at the rent owed');
const after = flat(renderPeopleTabHtml(S));
assert.match(after, /owes 446,698 EGP/, 'People still prints the rent owed after the receivable exists');
console.log('PASS v676cs-the-deposit-is-held-against-the-debt');
