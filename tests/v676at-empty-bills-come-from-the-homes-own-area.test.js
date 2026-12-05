/* An empty home's bills come from its own floor area. Every empty home used to be charged the country's basket
   utilities whatever its size, so a 125 m2 flat and a 140 m2 flat printed one figure and a 390 m2 villa printed the
   same one. A home with no area recorded is not priced at all: the card says so instead of printing a number nobody
   can check, and the ledger charges nothing rather than invent one. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { voidMonthCostLocal, voidMonthCostPriced, BILLS_REFERENCE_AREA_M2 } = await import('../src/systems/propertyLandlord.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970 }); ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
const home = (id, area) => ({ id, name: `Home ${id}`, shape: 'apartment', country: 'egy', areaM2: area, valueLocal: 2000000, rentedOut: true, tenantMode: 'long_term', conditionPct: 90,
  landlord: { tenant: null, deposit: { months: 0, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 0, count: 0, renewalOffered: false }, damage: [], pendingMoves: [] } });

assert.equal(BILLS_REFERENCE_AREA_M2, 100, 'the reference home is stated');
const small = home('a', 125), large = home('b', 140), ref = home('c', 100);
assert.notEqual(voidMonthCostLocal(S, small), voidMonthCostLocal(S, large), 'two homes of different size do not share one bill figure');
assert.equal(voidMonthCostLocal(S, large), Math.round(voidMonthCostLocal(S, ref) * 1.4), 'a home half again the reference area pays half again');
assert.ok(voidMonthCostLocal(S, small) < voidMonthCostLocal(S, large), 'the bigger home costs more');

/* No area: not priced, not guessed, and the card says which. */
const unknown = home('d', undefined);
assert.equal(voidMonthCostPriced(S, unknown), false, 'a home with no area is not priced');
assert.equal(voidMonthCostLocal(S, unknown), 0, 'and the ledger charges nothing for bills it cannot price');
S.housing.properties = [unknown];
const card = strip(renderLandlordSectionHtml(S));
assert.match(card, /no floor area is recorded for the empty flat, so its bills cannot be priced here\./, 'the card says it cannot price the bills: ' + card.slice(0, 600));
assert.ok(!/in bills/.test(card), 'and prints no bill figure at all');

S.housing.properties = [large];
const priced = strip(renderLandlordSectionHtml(S));
assert.match(priced, /still costs [\d,]+ EGP\/mo in bills\./, 'a home with an area prices its bills: ' + priced.slice(0, 600));
console.log('PASS v676at-empty-bills-come-from-the-homes-own-area');
