/* v495 CONSTRUCTION IN A HISTORICAL YEAR. Egypt has no sourced house-price series, so every year before 2026 had no
   market at all: no construction cost, no materials bill, and a tender board that dealt nothing. Building cost is now
   scaled by the game's own general price index and the market says which basis it used. Also the site copy reads the
   crew list, and the crew card states the per-role gap in numbers. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { getMarket, constructionFor } from '../src/data/propertyMarket.js';
import { ensureConstruction, materialsForProject, formCrew, crewFormBlocker } from '../src/systems/companyConstruction.js';
import { renderSiteTabHtml } from '../src/ui/companyConstructionView.js';

/* the market exists in a historical year, is priced in that year's money, and names its basis */
for (const y of [1960, 1987, 2000, 2013]) {
  const m = getMarket('egy', y, 'cairo');
  assert.ok(m, `no market for ${y}`);
  const c = constructionFor(m);
  assert.ok(c && c.perSqm > 0, `no construction cost for ${y}`);
  assert.equal(m.indexBasis, 'general price index for this country and year, not a house-price series');
  assert.equal(m.landPricePerSqm, null, `${y}: land must stay refused without a land index`);
}
const m1987 = getMarket('egy', 1987, 'cairo'), m2026 = getMarket('egy', 2026, 'cairo');
assert.ok(constructionFor(m1987).perSqm < constructionFor(m2026).perSqm / 10, '1987 building cost is not period money');
assert.ok(constructionFor(m1987).perSqm > 50, '1987 building cost is implausibly small');

/* a tender board deals work in 1987 and every job can be priced */
function companyAt(year) {
  const S = createNewLifeState({ country: 'egy', seed: 1987 });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 22; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  ensureConstruction(S, b);
  return { S, b };
}
{
  const { S, b } = companyAt(1987);
  const c = ensureConstruction(S, b);
  const mat = materialsForProject(S, { country: 'egy', era: S.year, cityId: S.city, buildArea: 200, totalMonths: 6 }, c.supplierId);
  assert.ok(mat && mat.total > 0, 'materials cannot be priced in 1987');
  assert.ok(mat.perSqm === constructionFor(getMarket('egy', 1987, S.city)).perSqm, 'the materials bill is not on the market cost');
  const html = renderSiteTabHtml(S, b);
  assert.ok(!/Every crew is busy/.test(html), 'a company with no crews still says every crew is busy');
  assert.ok(/No crew is formed yet/.test(html), 'the site copy does not say no crew is formed');
  assert.ok(/The next crew needs/.test(html), 'the crew card does not state what the next crew needs');
  assert.ok(/Workers: \d+ free, 3 needed/.test(html), 'the crew card does not give the worker gap in numbers');
  assert.ok(/Site engineers: \d+ free, 1 needed/.test(html), 'the crew card does not give the engineer gap');
  assert.ok(/people on the books/.test(html) || /person on the books/.test(html), 'the crew card does not reconcile with the People list');
}
/* a company with crews on sites says so, and one with a free crew offers the bid */
{
  const { S, b } = companyAt(2026);
  const c = ensureConstruction(S, b);
  c.crews.push({ id: 'crew_x', name: 'Crew 1', engineerId: 'e1', workerIds: ['w1', 'w2', 'w3'], projectId: 'proj_1' });
  const html = renderSiteTabHtml(S, b);
  assert.ok(/Every one of the 1 crews is on a site/.test(html), 'a fully committed crew list is not reported as on site');
}
console.log('v495 construction 1987 ok');
