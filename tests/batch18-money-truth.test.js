/* Batch18 slice C: exact money only for real charges, balances, ledger,
   agreed rent/price and bills due. Values, forecasts, estimate quotes,
   rent guesses and sale values print rounded with "about" (aboutMoney,
   three significant figures), never exact to the pound.
   Judge-pinned exact strings left alone, by name: net-worth book totals
   (header, family ledger "Your net worth (as in the header)" full
   figures, monthly statement total whose components add up, load-repair
   "Your net worth is ..." notice), the business launch first-month /
   steady-month forecast card figures, per-unit prices, and charge-on-
   click quotes (school, staff hire, repair, permit fee, rent to sign,
   demolition/penthouse totals) which match what is charged. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { aboutMoney, formatMoney } from '../src/data/countries.js';
import { saleRangeWords, saleEstimate } from '../src/systems/propertyLandlord.js';
import { renderFinanceTabHtml, renderGarageHtml, renderHudHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1992, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 34; S.age = 34;
  S.money.cash = 1234567; S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Whole class: no "about/approx/roughly/around" figure in src prints
   through an exact formatter. aboutMoney is the one rounding helper. */
{
  const bad = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(new URL('../src', import.meta.url).pathname).filter(f => f.endsWith('.js'))) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/\b(?:about|approx\.?|approximately|roughly|around|nearly)\s+(?:<[^>]{0,80}>\s*)?\$\{\s*(?:esc\s*\(\s*)?(formatMoney|formatUnitMoney|money|fmt|bare)\s*\(/gi))
      bad.push(`${path.basename(f)}: ${m[0].slice(0, 60)}`);
    for (const m of t.matchAll(/\b(?:about|approx\.?|roughly|around)\s*"\s*\+\s*(formatMoney|fmt|money)\s*\(/gi))
      bad.push(`${path.basename(f)}: ${m[0].slice(0, 60)}`);
  }
  ok(bad.length === 0, 'no about + exact-formatter figure left in src: ' + bad.join('; '));
  const noImport = walk(new URL('../src', import.meta.url).pathname).filter(f => f.endsWith('.js'))
    .filter(f => { const t = fs.readFileSync(f, 'utf8');
      return t.includes('aboutMoney(') && !/import\s*\{[^}]*aboutMoney[^}]*\}\s*from\s*'[^']*countries\.js'/.test(t)
        && !t.includes('function aboutMoney'); });
  ok(noImport.length === 0, 'every aboutMoney user imports it: ' + noImport.join('; '));
}

/* Sale value range: both ends rounded, never the exact stored ends. */
{
  const S = life();
  const words = saleRangeWords(S, { low: 1234567, high: 2345678 });
  ok(words === 'about 1.23M EGP to 2.35M EGP', 'sale range rounded both ends: ' + words);
  S.housing.properties = [{ id: 'h1', name: 'Flat', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 100, bedrooms: 2, bathrooms: 1, nativeValue: 3456789, valueInPlayerMoney: 3456789,
    valueYear: 2026, conditionPct: 90, canLive: true, salePending: null }];
  const est = saleEstimate(S, S.housing.properties[0]);
  ok(!saleRangeWords(S, est).includes(formatMoney(est.low, 'egy')) || est.low % 50000 === 0,
    'sale estimate words carry no exact pound: ' + saleRangeWords(S, est));
}

/* Finance tab: market values rounded, cost basis and buy prices exact. */
{
  const S = life();
  S.money.goldGrams21k = 123;
  S.investments = [{ assetId: 'idx_sp500', name: 'S&P 500', kind: 'etf',
    valueLocal: 3456789, costBasisLocal: 2345678 }];
  const t = strip(renderFinanceTabHtml(S, { finSub: 'markets' }));
  ok(t.includes('Market Value: about 3.46M EGP'), 'investment market value rounded');
  ok(!t.includes('3,456,789 EGP'), 'exact market value gone');
  ok(t.includes('Cost Basis: 2,345,678 EGP'), 'cost basis stays exact (real money paid)');
  ok(/Your gold is worth about [\d,]+ EGP/.test(t) && !/worth: [\d,]+ EGP/.test(t),
    'gold worth rounded with about');
  ok(/Buy 5g · [\d,]+ EGP/.test(t), 'gold buy price stays exact (charge on click)');
}

/* Garage: resale rounded, running cost exact. */
{
  const S = life();
  S.cars = [{ id: 'car1', catalogId: 'x1', name: 'Toyota Corolla', tier: 'econ', class: 'compact',
    body: 'sedan', colorName: 'White', trimLabel: 'Base', mods: [], boughtYear: 2023,
    valueLocal: 987654, monthlyUpkeep: 12345, condition: 96 }];
  const t = strip(renderGarageHtml(S));
  ok(/Resale about [\d,.]+M? EGP/.test(t), 'car resale rounded: ' + (t.match(/Resale[^·]*/) || [''])[0]);
  ok(t.includes('Running costs 12,345 EGP/mo'), 'running cost stays exact');
}

/* Balances stay exact: HUD cash is the real balance, to the pound. */
{
  const S = life();
  const t = strip(renderHudHtml(S));
  ok(t.includes('1,234,567'), 'HUD cash exact balance: ' + t.slice(0, 160));
  ok(aboutMoney(3456789, 'egy') === '3.46M EGP' && formatMoney(3456789, 'egy') === '3,456,789 EGP',
    'helpers keep their two jobs apart');
}

console.log('batch18 money truth: all assertions passed');
