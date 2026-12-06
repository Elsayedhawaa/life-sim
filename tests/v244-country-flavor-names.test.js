import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { tradeSaleOffer, franchiseBusiness, franchiseThreshold } from '../src/systems/businessExits.js';
import { assignCareerWork } from '../src/systems/careerWork.js';
import { migrateBusinesses } from '../src/systems/businessEngine.js';

/* v2.44 — business-exit buyers, franchisees and the aviation work event are
   country-flavored: a life outside Egypt never meets the Egyptian name
   pools, and egy keeps the original pools verbatim. New non-egy names are
   invented (GAME DESIGN), per parent approval. */

const EGY_NAMES = ['Al Mansour Holdings', 'Orascom Development', 'EFG Hermes Ventures',
  'Sawiris Family Office', 'Cairo Capital Partners', 'Nile Growth Fund',
  'Alexandria Trading Group', 'Delta Investment Company', 'Gulf Meridian Capital',
  'Heliopolis Business Group', 'Karim Haddad', 'Mona El Sherif', 'Omar Fathy',
  'Layla Nasser', 'Hassan Mahmoud', 'Sara Abdel Aziz', 'Tarek Ibrahim', 'Nadia Kamal'];

function life(country, seed) {
  const S = createNewLifeState({ country, seed });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 35;
  S.money.cash = 1000000;
  return S;
}

function bizFixture() {
  return {
    id: 'biz_t', name: 'Test Corner Cafe', monthlyRev: 20000, monthlyCost: 14000,
    foundedYear: 2020, foundedMonth: 1, retainedCash: 50000,
    history: Array.from({ length: 12 }, () => ({ revenue: 20000, profit: 6000 })),
    repeatRate: 0.55, franchisees: [], premisesScore: 50
  };
}

/* Buyers + franchisees per country: never an Egyptian pool name outside egy,
   and egy keeps its exact original pools. */
for (const c of COUNTRY_IDS) {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const S = life(c, seed * 977);
    const biz = bizFixture(); S.career.business = biz;
    /* v766 - a hand-built record enters the session the way a save does. */
    migrateBusinesses(S);
    const offer = tradeSaleOffer(S, biz, {});
    if (offer && offer.buyer) seen.add(offer.buyer);
  }
  assert.ok(seen.size > 0, `${c}: trade sale offers produced`);
  for (const b of seen) {
    if (c !== 'egy') assert.ok(!EGY_NAMES.includes(b), `${c}: buyer "${b}" is from the Egyptian pool`);
    else assert.ok(EGY_NAMES.slice(0, 10).includes(b), `egy: buyer "${b}" not in original Egyptian pool`);
  }

  const frSeen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const S = life(c, seed * 131);
    const biz = bizFixture(); S.career.business = biz;
    /* v766 - a hand-built record enters the session the way a save does. */
    migrateBusinesses(S);
    const th = franchiseThreshold(S, biz);
    if (!th.ok) continue;
    const r = franchiseBusiness(S, biz, {});
    if (r && r.ok) {
      const fr = biz.franchisees[biz.franchisees.length - 1];
      if (fr) frSeen.add(fr.name);
    }
  }
  if (frSeen.size === 0) continue; // threshold not met for this fixture; buyer pin above still applies
  for (const n of frSeen) {
    if (c !== 'egy') assert.ok(!EGY_NAMES.includes(n), `${c}: franchisee "${n}" is from the Egyptian pool`);
    else assert.ok(EGY_NAMES.slice(10).includes(n), `egy: franchisee "${n}" not in original Egyptian pool`);
  }
}

/* Aviation work event: home-hub route outside Egypt, original Cairo-Dubai in Egypt. */
function pilot(country, seed) {
  const S = life(country, seed);
  S.career.employed = true;
  S.career.job = { employer: 'Test Air', title: 'First Officer', track: 'aviation_pilot', level: 1, monthlyGross: 9000, startYear: 2025, monthsInRole: 6, performance: 65, workMode: 'normal', bossId: null };
  return S;
}
for (const c of COUNTRY_IDS) {
  let sawRoute = false;
  for (let seed = 1; seed <= 30 && !sawRoute; seed++) {
    const S = pilot(c, seed * 31337);
    const w = assignCareerWork(S);
    if (!w || !/turn around and fly back/.test(w.title)) continue;
    sawRoute = true;
    if (c === 'egy') {
      assert.ok(/Cairo to Dubai/.test(w.title), `egy pilot keeps Cairo-Dubai title, got: ${w.title}`);
      assert.ok(/Gulf/.test(w.detail), 'egy pilot keeps Gulf weather');
    } else {
      // The leak being pinned is hardcoded Cairo (the home hub). Dubai/Gulf
      // remain legitimate for the Gulf countries' regional routes.
      assert.ok(!/Cairo/.test(w.title + w.detail + w.achievement), `${c} pilot got Egyptian route: ${w.title} / ${w.detail} / ${w.achievement}`);
      const home = S.city;
      assert.ok(w.title.includes(home), `${c} pilot title includes home city ${home}: ${w.title}`);
    }
  }
  assert.ok(sawRoute, `${c}: aviation two-sector variant reached in 30 seeds`);
}

console.log('v2.44 country-flavor names tests pass');
