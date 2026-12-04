/* v649 - the two journal lines v648 changed but did not drive: the taxi-year
   line (hardLife month tick) and the swimming-at-weekends line (the choice's
   effect). Both print "about" money through aboutMoney: three significant
   figures. Fixtures: Egypt 2024, birth year 1990 (age 34 follows from it). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickHardLife } from '../src/data/eventsHardLife.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx } from '../src/systems/eventEngine.js';

const fresh = () => {
  const S = ensureExtendedState(createNewLifeState({ seed: 72, country: 'egy', birthYear: 1990 }));
  S.year = 2024; S.month = 6; S.player.age = 34; S.pacing = 'monthly'; S.money.cash = 1_000_000;
  return S;
};
const sig = (t) => { const d = String(t).replace(/[^\d]/g, "").replace(/^0+/, ""); const dec = String(t).includes(".") ? d : d.replace(/0+$/, ""); return Math.max(1, dec.length); };

/* 1. the taxi year ends: 1,234 a month for 12 months = 14,808 EGP, read as 14,800 */
{
  const S = fresh();
  S.hardLife = { timers: [{ kind: 'taxi_home', from: S.year * 12 + S.month - 12, months: 12, cost: 1234 }] };
  tickHardLife(S);
  const line = S.journal.map(j => j.text).find(t => /A year of taxis/.test(t));
  assert.ok(line, 'the taxi-year line is written when the timer ends');
  assert.ok(line.includes('about 14,800 EGP'), `14,808 reads 14,800, got: ${line}`);
  assert.ok(sig(line.match(/about ([\d,]+) EGP/)[1]) <= 3, 'three significant figures');
}

/* 2. swimming at weekends: the second choice's journal line, across eras */
for (const [country, year] of [['egy', 1995], ['egy', 2000], ['egy', 2010], ['egy', 2024], ['egy', 2030], ['usa', 2024], ['deu', 2015]]) {
  const S = fresh(); S.country = country; S.year = year;
  const e = ALL_RANDOM_LIFE_EVENTS.find(x => x.id === 'ev_health_swimming' || x.key === 'ev_health_swimming');
  const sc = e.build(S, resolveEventCtx(S));
  sc.choices[1].effect(S);
  const line = S.journal.map(j => j.text).find(t => /swam at weekends/.test(t));
  assert.ok(line, 'the weekend-swim line is written');
  const m = line.match(/about ([\d,]+(?:\.\d+)?) [A-Z]{3} a month/);
  assert.ok(m, `${country} ${year}: states a figure after "about": ${line}`);
  assert.ok(sig(m[1]) <= 3, `${country} ${year}: "about ${m[1]}" has at most three significant figures`);
}
console.log('ok v649 taxi and swimming about');
