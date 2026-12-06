// A home's value changes once a year by its own country's house-price index and the year's exchange rate, and the yearly step says so.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickAssetsAnnually } = await import('../src/systems/economyEngine.js');
const { setPropertyValueLocal } = await import('../src/systems/propertyValue.js');
const { housePriceFactor, convertCurrency } = await import('../src/data/economy.js');


const S = createNewLifeState({ country: 'egy', seed: 782, birthYear: 1972 });
ensureExtendedState(S);
S.year = 1998; S.player.age = 26;
const mk = (id, country, native, vy) => ({ id, name: id, country, nativeValue: native, valueYear: vy, valueInPlayerMoney: 0, rentable: false, tenantRent: 0 });
S.housing.properties = [mk('Flat', 'gbr', 443067, 1995), mk('Villa', 'egy', 10027692, 1996)];
for (const p of S.housing.properties) setPropertyValueLocal(S, p);
const before = S.housing.properties.map(p => p.valueInPlayerMoney);
S.year = 1999; S.journal = [];
tickAssetsAnnually(S);
const after = S.housing.properties.map(p => p.valueInPlayerMoney);
const owner = S.housing.properties.map(p => { const v = p.valueInPlayerMoney; setPropertyValueLocal(S, p); return [v, p.valueInPlayerMoney]; });
const idx = c => housePriceFactor(c, 1999) / housePriceFactor(c, 1998);
const fx = convertCurrency(1, 'gbr', 'egy', 1999) / convertCurrency(1, 'gbr', 'egy', 1998);
assert.ok(Math.abs(after[0] / before[0] - idx('gbr') * fx) < 0.0005, `UK flat moves by its index and the rate only: ${after[0] / before[0]}`);
assert.ok(Math.abs(after[1] / before[1] - idx('egy')) < 0.0005, `Egyptian villa moves by the Egyptian index only: ${after[1] / before[1]}`);
for (const [a, b] of owner) assert.equal(a, b, 'the owner agrees with the yearly step, so a later repricing moves nothing');
const lines = S.journal.filter(e => /is now worth/.test(e.text));
assert.equal(lines.length, 2, 'one line per home');
const flat = lines.find(l => /^Flat/.test(l.text)), villa = lines.find(l => /^Villa/.test(l.text));
assert.match(flat.text, /United Kingdom house prices rose/);
assert.match(flat.text, /exchange rate moved/);
assert.doesNotMatch(villa.text, /exchange rate/);
console.log('property-yearly-value-one-writer: ok');
