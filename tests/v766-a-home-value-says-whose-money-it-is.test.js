/* v766 (parent ruling, 6 Dec 2026) - A HOME'S VALUE SAYS WHOSE MONEY IT IS. valueLocal on a home held the figure he sees, which is
   his own money, but the name said only "local", the same word a premises record used for a currency the caller chose. A home's
   figure is now valueInPlayerMoney and it converts nowhere: the number he had is the number he keeps. The load moves an old record
   across once, deletes the old name, and a second load does not move it again.
   Cases: an old record moves with its figure; a home abroad keeps its number because it was already his money; a record already on
   the new name (or holding both) is left alone; and two loads through the game's own load path leave the card and the wallet as they
   were. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { migrateHomeValueInPlayerMoney, propertyValueLocal } from '../src/systems/propertyValue.js';

const open = () => {
  const S = createNewLifeState({ country: 'egy', seed: 44 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 6; S.player.age = 34; S.money.cash = 900000;
  S.housing.properties = [];
  return S;
};

/* case 1: an old record moves across with the figure it held, and the old name goes */
{
  const S = open();
  S.housing.properties = [{ id: 'h1', name: 'Villa', country: 'egy', nativeValue: 11641669, valueYear: 1996, valueLocal: 11641669 }];
  assert.equal(migrateHomeValueInPlayerMoney(S), 1, 'one home moved');
  assert.equal(S.housing.properties[0].valueInPlayerMoney, 11641669, 'the figure he had is the figure he keeps');
  assert.equal(S.housing.properties[0].valueLocal, undefined, 'and the old name is gone');
}

/* case 2: a home abroad keeps its number, because a home's value was always his money and this is a rename, not a change of basis */
{
  const S = open();
  S.housing.properties = [{ id: 'h2', name: 'Manchester flat', country: 'gbr', nativeValue: 479441, valueYear: 1995, valueLocal: 902880 }];
  assert.equal(migrateHomeValueInPlayerMoney(S), 1);
  assert.equal(S.housing.properties[0].valueInPlayerMoney, 902880, 'no conversion on the way across');
  assert.equal(S.housing.properties[0].nativeValue, 479441, 'and the native price is untouched');
}

/* case 3: a record already on the new name is left exactly as it is, and one holding both keeps the new figure */
{
  const S = open();
  S.housing.properties = [
    { id: 'h3', name: 'Cairo flat', country: 'egy', nativeValue: 480000, valueYear: 1998, valueInPlayerMoney: 480000 },
    { id: 'h4', name: 'Half-moved', country: 'egy', nativeValue: 300000, valueYear: 1998, valueInPlayerMoney: 310000, valueLocal: 300000 },
  ];
  assert.equal(migrateHomeValueInPlayerMoney(S), 1, 'only the half-moved one is touched');
  assert.equal(S.housing.properties[0].valueInPlayerMoney, 480000);
  assert.equal(S.housing.properties[1].valueInPlayerMoney, 310000, 'the figure already on the new name wins');
  assert.equal(S.housing.properties[1].valueLocal, undefined, 'and the old name is deleted');
  assert.equal(propertyValueLocal(S, S.housing.properties[0]), 480000, 'the reader reads the new name');
}

/* case 4: the game's own load path, twice: the card and the wallet come out as they went in, and the second load is inert */
{
  const store = new Map();
  const saved = globalThis.localStorage;
  globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
  try {
    const { saveGameToStorage, loadGameFromStorage } = await import('../src/core/gameLoop.js');
    const S = open();
    S.housing.properties = [
      { id: 'h5', name: 'Villa', country: 'egy', nativeValue: 11641669, valueYear: 1998, valueLocal: 11641669, conditionPct: 100 },
      { id: 'h6', name: 'Flat', country: 'egy', nativeValue: 480000, valueYear: 1998, valueLocal: 480000, conditionPct: 100 },
    ];
    S.housing.currentHomeId = 'h5';
    saveGameToStorage(S);
    const raw = JSON.parse(store.get([...store.keys()][0]));
    assert.equal(raw.housing.properties[0].valueLocal, 11641669, 'the save on disk still holds the old name');
    const cash0 = raw.money.cash;
    const first = loadGameFromStorage();
    assert.equal(first.housing.properties[0].valueInPlayerMoney, 11641669, 'first load keeps the villa');
    assert.equal(first.housing.properties[1].valueInPlayerMoney, 480000, 'first load keeps the flat');
    assert.equal(first.housing.properties[0].valueLocal, undefined, 'the old name is gone from the loaded record');
    assert.equal(first.money.cash, cash0, 'the load takes no draw');
    const written = JSON.parse(store.get([...store.keys()][0]));
    assert.equal(written.housing.properties[0].valueInPlayerMoney, 11641669, 'and the save is written back on the new name');
    const second = loadGameFromStorage();
    assert.equal(second.housing.properties[0].valueInPlayerMoney, 11641669, 'a second load does not move it');
    assert.equal(second.housing.properties[1].valueInPlayerMoney, 480000, 'a second load does not move the flat');
    assert.equal(second.money.cash, cash0, 'and no draw on the second load either');
  } finally {
    if (saved) globalThis.localStorage = saved; else delete globalThis.localStorage;
  }
}

console.log('v766 home value in player money: ok');
