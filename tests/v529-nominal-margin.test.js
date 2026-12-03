import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { developDistrictQuote, marginDerivation, nominalProjection, buyPlot, startProject, advancePropertyDevelopment, unitSaleNow, projectIndex } from '../src/systems/propertyDev.js';
import { priceFactor } from '../src/data/economy.js';
const SAVE = '/tmp/save2-rich.json';
const mk = (year, month) => {
  const S = JSON.parse(fs.readFileSync(SAVE, 'utf8')); S.city = 'Alexandria'; S.year = year; S.month = month; S.money.cash = 9e12;
  S.propertyDev = { plots: [], projects: [], units: [], cityId: 'alexandria' }; return S;
};
test('one index: the project index is the price index', { skip: !fs.existsSync(SAVE) }, () => {
  const S = mk(2027, 6); const p = { country: 'egy', startYear: 2026 };
  assert.equal(projectIndex(S, p), priceFactor('egy', 2027) / priceFactor('egy', 2026));
});
test('the nominal figure is the played build, cost to the digit and revenue within the flats\' rounding', { skip: !fs.existsSync(SAVE) }, () => {
  for (const [y, m, d, sz, fl] of [[2026, 11, 'Smouha', 600, 5], [2027, 12, 'Smouha', 400, 3], [2030, 6, 'Sidi Gaber', 800, 8], [2026, 1, 'Sidi Gaber', 600, 5]]) {
    const S = mk(y, m); const q = developDistrictQuote(S, d, sz, fl); const x = marginDerivation(q.margin, sz, fl); const np = nominalProjection(S, x);
    const b = S.money.cash; buyPlot(S, { country: 'egy', era: y, city: 'Alexandria', sizeSqm: sz, floors: fl, district: d, perPlotSqm: q.perPlotSqm });
    const plot = S.propertyDev.plots.slice(-1)[0]; const land = b - S.money.cash;
    startProject(S, plot.id, { unitTypeId: 'apartment', buildKind: 'apartments' }); const pr = S.propertyDev.projects.slice(-1)[0];
    let g = 0; while (!pr.done && g++ < 40) { S.month = S.month % 12 + 1; if (S.month === 1) S.year++; advancePropertyDevelopment(S); }
    const rev = S.propertyDev.units.filter(u => u.projectId === pr.id).reduce((n, u) => n + unitSaleNow(S, u), 0);
    assert.equal(land + pr.cashOut, np.cost, d);
    assert.ok(Math.abs(rev - np.revenue) <= 20, d + ' revenue ' + rev + ' vs ' + np.revenue);
    assert.equal(pr.doneYear, np.doneYear); assert.equal(pr.doneMonth, np.doneMonth);
  }
});
test('a build inside one year has no nominal line', { skip: !fs.existsSync(SAVE) }, () => {
  const S = mk(2026, 1); const x = marginDerivation(developDistrictQuote(S, 'Smouha', 600, 5).margin, 600, 5);
  assert.equal(nominalProjection(S, x).crossesYear, false);
});
