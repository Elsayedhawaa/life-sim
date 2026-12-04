// v223: the +18% pay bonus for a new board licence matches the job's track to the board's degree with the same qualification match the
// gate uses, so a track written "Medicine" earns the bonus where "medicine" always did.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sitExamOrLicensingBoard } = await import('../src/systems/completeLifeSystems.js');
function sitWith(track) {
  for (let seed = 1; seed < 60; seed++) {
    const S = createNewLifeState({ seed, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
    ensureExtendedState(S); S.year = 2010; S.month = 5; S.player.age = 40; S.money.cash = 50000000; S.player.vitals.smarts = 100;
    S.education.degrees = ['medicine']; S.career.job = { track, monthlyGross: 10000, level: 3 };
    if (sitExamOrLicensingBoard(S, 'board', 'lic_egy_syndicate_med').ok && S.credentials.licenses.includes('lic_egy_syndicate_med')) return S.career.job.monthlyGross;
  }
  return null;
}
assert.equal(sitWith('medicine'), 11800, 'a matching track earns the bonus');
assert.equal(sitWith('Medicine'), 11800, 'a differently written track earns it too');
assert.equal(sitWith('finance'), 10000, 'an unrelated track earns nothing');
console.log('v223 board pay bonus uses the same match - OK');
