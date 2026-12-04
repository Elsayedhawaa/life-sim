/* The crisis warning in the Gazette and the payslip are one fact, not two. The pay cut comes from the same function in both
   sentences, and a freeze year that has already passed is never printed. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { warnCrisisYear, crisisInfo } = await import('../src/systems/careerConsequences.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { WORLD_EVENTS, eventAffectsCountry, payPercentFor } = await import('../src/systems/worldEvents.js');
const life = (country, year, month, track) => {
  const S = createNewLifeState({ seed: 777, country, birthYear: year - 35, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = 35; S.money.cash = 5_000_000;
  S.career.employed = true;
  S.career.job = { monthlyGross: 100000, employer: 'Test Bank', title: 'Clerk', track, workMode: 'standard' };
  return S;
};
const gazette = (S) => (S.journal || []).map(j => j.text || j).find(t => /headhunters are calling less/.test(t));
let checked = 0;
for (const ev of WORLD_EVENTS) {
  const countries = ev.effects?.countries ? Object.keys(ev.effects.countries) : ['egy', 'usa'];
  for (const country of countries) {
    const eff = eventAffectsCountry(ev, country);
    if (!eff || eff.salary === undefined || !((eff.business ?? 1) < 1)) continue;
    for (const track of ['finance', 'teaching', 'tech']) {
      const S = life(country, ev.startYear, ev.startMonth, track);
      const info = crisisInfo(S);
      if (!info.crisis) continue;
      const w = warnCrisisYear(S, info);
      const line = gazette(S);
      const pct = payPercentFor(S, S.career.job);
      if (!line) continue;
      assert.ok(!/frozen through/.test(line), ev.id + ': the Gazette does not say frozen');
      const m = line.match(/runs at (\d+)% while it lasts/);
      if (pct !== 100) {
        assert.ok(m, ev.id + '/' + country + '/' + track + ': the Gazette gives the pay percentage');
        assert.equal(Number(m[1]), pct, ev.id + ': Gazette percentage is the function value');
        settleHouseholdMonth(S);
        const slip = (S.ledger || []).find(l => /^Pay from Test Bank/.test(l.label || ''));
        const sm = slip && slip.label.match(/pay at (\d+)%/);
        assert.ok(sm, ev.id + ': the payslip names the percentage');
        assert.equal(Number(sm[1]), Number(m[1]), ev.id + '/' + country + '/' + track + ': Gazette and payslip print one percentage');
        checked++;
      }
    }
  }
}
assert.ok(checked >= 10, 'enough event/country/track cases were measured: ' + checked);
/* a freeze year that has passed does not print */
const old = life('egy', 2019, 12, 'tech');
warnCrisisYear(old, { events: [{ id: 'stale_fixture', name: 'Old Downturn', endYear: 2018 }] });
const oldLine = gazette(old) || '';
assert.ok(!/2018/.test(oldLine), 'a freeze that ended in 2018 is not printed in 2019: ' + oldLine);
assert.ok(!/no raises through/.test(oldLine), 'no raise freeze is claimed when none was set');
console.log('gazette pay matches payslip ok: ' + checked + ' cases');
