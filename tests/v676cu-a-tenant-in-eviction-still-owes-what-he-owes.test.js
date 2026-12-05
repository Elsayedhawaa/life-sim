// An eviction is a state of the tenancy, not a replacement for the money. While a case ran, the People row read "eviction running"
// and dropped the balance, so the screen that tells the player what he is owed stopped telling him at the moment he started chasing
// it, while Finance and Real Estate both still showed it.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const S = openSave();
const prop = S.housing.properties.find(p => p.landlord && p.landlord.tenant && (S.people[p.landlord.tenant.personId] || {}).firstName === 'Karim');
const t = prop.landlord.tenant;
const owed = P.tenantArrearsLocal(S, prop, t);
assert.equal(owed, 446698, 'his villa owes eight months of rent');
assert.match(flat(renderPeopleTabHtml(S)), /owes 446,698 EGP/, 'before the case the row carries the balance');
// start the case through the engine's own path
const started = P.startEviction(S, prop.id);
assert.ok(!started || started.ok !== false, 'the eviction starts: ' + JSON.stringify(started));
assert.ok(t.eviction, 'the tenancy is in a case');
const row = flat(renderPeopleTabHtml(S));
const seg = row.slice(row.indexOf('Karim'), row.indexOf('Karim') + 420);
assert.match(seg, /eviction running/, 'the row says the case is running: ' + seg);
assert.match(seg, /owes 446,698 EGP/, 'and it still says what he owes: ' + seg);
assert.match(seg, /with the 140,086 EGP deposit you hold against it/, 'with the deposit named as held against it');
assert.equal(P.tenantArrearsLocal(S, prop, t), owed, 'and the balance is untouched by starting the case');
console.log('PASS v676cu-a-tenant-in-eviction-still-owes-what-he-owes');
