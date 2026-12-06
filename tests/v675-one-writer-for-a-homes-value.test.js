// v675 - ONE WRITER FOR A HOME'S VALUE. The monthly settlement, the TRY
// redenomination and the change of country each rewrote valueInPlayerMoney as a bare
// currency conversion of nativeValue: no house-price index, no improvements.
// The settlement's write sat at the top of the property loop and the landlord
// tick repaired it at the end of the same loop, so every reader in between saw
// a number no model produced. This is the guard: a source scan that fails the
// day a second place writes the field, plus a live check that the writer is
// what leaves a value behind after a tick.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../src/', import.meta.url).pathname;
const PROJECT = new URL('../', import.meta.url).pathname;
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
})(ROOT);

// 1. No file other than the owner puts a number into a home's valueInPlayerMoney, and
//    no file other than the owner converts a home's nativeValue at all.
{
  const offenders = [];
  for (const f of files) {
    const rel = path.relative(PROJECT, f);
    if (rel === 'src/systems/propertyValue.js') continue;
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/(^|[^.\w])prop\.valueInPlayerMoney\s*=/.test(line)) offenders.push(`${rel}:${i + 1} writes prop.valueInPlayerMoney`);
      if (/convertCurrency\(\s*(Number\(\s*)?prop\.nativeValue/.test(line)) offenders.push(`${rel}:${i + 1} converts prop.nativeValue`);
    });
  }
  assert.deepEqual(offenders, [], 'only propertyValue.js may write a home\'s value or convert its native price: ' + offenders.join(' | '));
}

// 2. The three places that used to do it by hand now call the writer, and none
//    of them touches the field itself.
{
  const src = fs.readFileSync(path.join(ROOT, 'systems/economyEngine.js'), 'utf8');
  const bodyOf = (name) => {
    const start = src.indexOf('function ' + name);
    assert.ok(start > 0, name + ' is still in economyEngine.js');
    let depth = 0, i = src.indexOf('{', start), begun = false;
    for (; i < src.length; i++) {
      if (src[i] === '{') { depth++; begun = true; }
      else if (src[i] === '}') { depth--; if (begun && depth === 0) return src.slice(start, i + 1); }
    }
    throw new Error('unbalanced body for ' + name);
  };
  for (const name of ['scaleStoredTurkishLira', 'settleHouseholdMonthRows', 'convertFinancesOnCountryMove']) {
    const body = bodyOf(name);
    assert.ok(!/prop\.valueInPlayerMoney\s*=/.test(body), name + ' does not write prop.valueInPlayerMoney itself');
    assert.ok(!/convertCurrency\(\s*(Number\(\s*)?prop\.nativeValue/.test(body), name + ' does not convert nativeValue itself');
  }
  /* Two of them re-express the value themselves, so they must go through the writer. The settlement does not re-express it
     at all any more: it leaves the field alone and the landlord tick writes it, which is the point of the change. */
  for (const name of ['scaleStoredTurkishLira', 'convertFinancesOnCountryMove']) {
    assert.ok(bodyOf(name).includes('setPropertyValueLocal(S, prop)'), name + ' writes a home\'s value through the one writer');
  }
  assert.ok(bodyOf('settleHouseholdMonthRows').includes('tickLandlordMonth(S, prop'), 'the settlement lets the tick own the value');
}

// 3. Live: a tick leaves the owner's number behind, not a bare conversion.
{
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
  const { propertyValueLocal } = await import('../src/systems/propertyValue.js');
  const { tickLandlordMonth } = await import('../src/systems/propertyLandlord.js');
  const { convertCurrency, housePriceFactor } = await import('../src/data/economy.js');

  const S = createNewLifeState({ seed: 21, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5;
  const prop = {
    id: 'h1', name: 'A New Town terrace', country: 'gbr', city: 'Edinburgh', areaM2: 125, shape: 'house',
    rooms: 4, conditionPct: 100, valueYear: 1995, nativeValue: 374591, improvementNative: 0, monthsLeft: 0,
  };
  S.housing.properties = [prop];

  prop.valueInPlayerMoney = propertyValueLocal(S, prop); /* what the load path leaves, so the tick starts from a real value */
  const before = prop.valueInPlayerMoney;
  tickLandlordMonth(S, prop);

  const owned = propertyValueLocal(S, prop);
  const bare = Math.round(convertCurrency(prop.nativeValue, prop.country, S.country, S.year));
  assert.equal(prop.valueInPlayerMoney, owned, 'the value left behind is the owner\'s');
  assert.notEqual(owned, bare, 'and it is not a bare conversion of the stored price');
  assert.ok(housePriceFactor('gbr', 1998) > housePriceFactor('gbr', 1995), 'the index rose over these years, so the two differ');
  assert.ok(before > bare, 'the grown value is above the bare conversion on this home');

  /* The observable the old code got wrong: the market-rent estimate the tick stores was computed from the bare
     conversion, so it was understated by the index every month. It must be the rent of the grown value. */
  const { residentialGrossYield } = await import('../src/data/residentialYields.js');
  const valueNativeNow = Math.round(convertCurrency(owned, S.country, prop.country, S.year));
  const rentOfGrown = Math.max(1, Math.round(valueNativeNow * residentialGrossYield(prop.country, S.year) / 12));
  const rentOfBare = Math.max(1, Math.round(prop.nativeValue * residentialGrossYield(prop.country, S.year) / 12));
  /* The stored figure carries the month's market cycle on top of the yield, so it is compared to the rent of the grown
     value rather than to the bare one: it must sit with the first and nowhere near the second. */
  assert.ok(Math.abs(prop.marketRentNative - rentOfGrown) / rentOfGrown < 0.10,
    `the market-rent estimate ${prop.marketRentNative} is the rent of the grown value ${rentOfGrown}`);
  assert.ok(rentOfGrown > rentOfBare * 1.20, 'and that is materially above the rent of the bare conversion ' + rentOfBare);
  console.log('v675 one writer: 3 source checks, 1 live tick check, market rent read off the grown value');
}
