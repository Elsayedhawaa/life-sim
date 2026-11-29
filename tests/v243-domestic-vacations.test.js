import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { ALL_VACATIONS } from '../src/data/megaCareerEduMedical.js';
import * as v from '../src/ui/views.js';

/* v2.43 — every playable country has at least three leisure destinations,
   so a life born anywhere has real domestic getaways, and the
   domestic-first ordering (v2.42) shows them first. */

function life(country) {
  const S = createNewLifeState({ country, seed: 70243 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 30;
  S.money.cash = 500000;
  return S;
}

const leisure = ALL_VACATIONS.filter(x => !x.pilgrimage);

for (const c of COUNTRY_IDS) {
  const own = leisure.filter(x => x.country === c);
  assert.ok(own.length >= 3, `${c} has ${own.length} leisure destinations (<3)`);
}

/* New rows are well-formed: same fields the flagship rows carry. */
for (const id of ['vac_dom_swe_westcoast', 'vac_dom_swe_lapland', 'vac_dom_swe_gotland',
  'vac_dom_nld_texel', 'vac_dom_nld_giethoorn', 'vac_dom_sgp_sentosa', 'vac_dom_sgp_ubin',
  'vac_dom_che_interlaken', 'vac_dom_tur_pamukkale', 'vac_dom_aus_oceanrd',
  'vac_dom_bra_floripa', 'vac_dom_fra_loire']) {
  const row = ALL_VACATIONS.find(x => x.id === id);
  assert.ok(row, `${id} exists`);
  for (const f of ['name', 'country', 'region', 'baseFlightUSD', 'tier', 'days_typical', 'best', 'safety', 'language', 'tag']) {
    assert.ok(row[f] !== undefined, `${id}.${f} set`);
  }
  assert.ok(Number.isFinite(row.baseFlightUSD) && row.baseFlightUSD > 0 && row.baseFlightUSD < 2000, `${id} price anchor sane`);
}

/* Swedish life: Swedish getaways lead the travel subtab, Egypt's do not appear before them. */
{
  const S = life('swe');
  const h = v.renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  const iSwe = h.search(/Gothenburg|Abisko|Gotland/);
  const iEgy = h.search(/Sharm El Sheikh|North Coast \(Sahel\)/);
  assert.ok(iSwe > -1, 'Swedish destinations render for a Swedish life');
  assert.ok(iEgy === -1 || iSwe < iEgy, 'domestic getaways lead the list');
}

/* Singapore life: the two local escapes render. */
{
  const h = v.renderLifestyleTabHtml(life('sgp'), { lifeSub: 'travel' });
  assert.ok(h.includes('Sentosa Island Staycation'), 'Sentosa staycation renders');
  assert.ok(h.includes('Pulau Ubin'), 'Pulau Ubin weekend renders');
}

console.log('v2.43 domestic vacations tests pass');
