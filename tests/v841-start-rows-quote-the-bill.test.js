// v841 - THE START ROW QUOTES WHAT THE CARD QUOTES, AND SAYS WHICH MONTH IT IS.
// History: the row read openingProjection(...).cost, which is capital plus first stock only, so it left the first month's
// rent and the onboarding off every figure it printed (eight of nine shops under-quoted on the audit fixture), and it
// printed projectMonth's third month under the words "a month", so one number stood in for the month he pays and the month
// it settles into. The row now reads the same ledger cost the card's "To open" reads and prints the card's "First month",
// labelled as the first month. v841 also gives a locked row's reason its own line: it sat in the money column with
// white-space:nowrap and ran backwards across the shop's name.
// Not covered on purpose: the business money figures themselves (capital, stock, rent, payroll, the month engine) are the
// builder's; this test only checks that the two screens print the same ones.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAllBusinessVentures } from '../src/systems/careerEducationEngine.js';
import { findVentureRow } from '../src/systems/businessEngine.js';
import { launchDistrictQuote, launchUnitFor } from '../src/systems/businessPremises.js';
import { renderStartScreen, renderLaunchScreen } from '../src/ui/businessScreens.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function fixture({ cash = 650000, job = false } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 23 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = cash;
  if (job) {
    S.career.employed = true;
    S.career.job = { title: 'Clerk', employer: 'Cairo Textiles', hoursPerWeek: 40, wageLocal: 4000, startYear: 2025, startMonth: 1 };
  }
  return S;
}

/* Each start row, read off the markup the player sees. */
function rowsOf(html) {
  const out = [];
  for (const m of html.matchAll(/<button class="bd-start([^"]*)" data-action="biz-plan" data-type="([^"]+)">([\s\S]*?)<\/button>/g)) {
    const body = m[3];
    const fig = (body.match(/<span class="bd-start-fig">([\s\S]*?)<\/span>/) || [])[1] || '';
    out.push({
      id: m[2],
      locked: /is-locked/.test(m[1]),
      name: ((body.match(/<span class="bd-start-name">([^<]*)/) || [])[1] || '').replace(/&amp;/g, '&'),
      cost: ((fig.match(/<strong>([^<]*)<\/strong>/) || [])[1] || '').trim(),
      month: ((fig.match(/<small>([^<]*)<\/small>/) || [])[1] || '').trim(),
      settles: ((fig.match(/settles at ([^<]*)</) || [])[1] || '').trim(),
      why: ((body.match(/<span class="bd-start-why">([^<]*)<\/span>/) || [])[1] || '').trim(),
      figText: fig
    });
  }
  return out;
}

/* The card's own figures, read off the markup. */
function cardOf(html) {
  const open = ((html.match(/To open<\/span><strong>([^<]*)<\/strong>/) || [])[1] || '').trim();
  const first = ((html.match(/First month[\s\S]{0,240}?<span class="bd-row-value">([^<]*)<\/span>/) || [])[1] || '').trim();
  const steady = ((html.match(/Steady month[\s\S]{0,240}?<span class="bd-row-value">([^<]*)<\/span>/) || [])[1] || '').trim();
  return { open, first, steady };
}

for (const job of [false, true]) {
  for (const cash of [650000, 2000000]) {
    const S = fixture({ cash, job });
    const ventures = listAllBusinessVentures(S) || [];
    const rows = rowsOf(renderStartScreen(S, ventures, {}));
    assert.ok(rows.length > 40, `the list drew ${rows.length} rows`);
    let checked = 0;
    for (const row of rows) {
      const bp = findVentureRow(S, row.id);
      if (!bp) continue;
      const card = cardOf(renderLaunchScreen(S, bp, {}));
      /* A card that refuses to price (a degree he lacks) prints the lock where the bill would go, so there is no figure to
         agree with; those rows are checked on their reason below. Every card that does quote a bill must agree to the pound. */
      if (card.open) assert.equal(row.cost, card.open, `${row.name}: the row quotes ${row.cost}, the card's To open is ${card.open}`);
      if (row.locked) {
        assert.ok(row.why, `${row.name}: a locked row names its reason`);
        assert.equal(row.month, '', `${row.name}: a locked row prints no month (got "${row.month}")`);
        assert.ok(!/startup capital|Needs a|degree/i.test(row.figText), `${row.name}: the reason is not in the money column`);
      } else {
        /* The month line may end with the way it is priced ("· part-time", "· manager-run"); the figure before it is the card's. */
        const monthFigure = row.month.replace(/ · (part-time|manager-run)$/, '');
        assert.equal(monthFigure, card.first ? `${card.first} first month` : monthFigure,
          `${row.name}: the row's month is the card's first month (row "${row.month}", card "${card.first}")`);
        assert.ok(!/\ba month\b/.test(row.month), `${row.name}: the row no longer calls one month "a month"`);
        /* One month on the row: the month he pays, labelled. The settled month is the card's, where it is explained. */
        assert.equal(row.settles, '', `${row.name}: the row prints one month, not a second one (got "${row.settles}")`);
      }
      checked++;
    }
    assert.ok(checked > 40, `checked ${checked} rows against their cards`);
  }
}

/* THE DOOR HE DOES NOT PICK. With no street picked the card prices the engine's default unit, which rents an average street;
   on the Cairo shop that is dearer than every street the card lists, and the card used to charge it without a word. */
{
  const S = fixture({ cash: 650000 });
  const bp = findVentureRow(S, 'cafe');
  const quote = launchDistrictQuote(S, 'cafe', null, S.city);
  const units = (quote.rows || []).map(r => ({ district: r.district, rent: Math.round(Number((launchUnitFor(S, 'cafe', r.district, S.city) || {}).monthlyRentLocal) || 0) })).filter(u => u.rent > 0);
  assert.ok(units.length >= 2, 'the card lists more than one street');
  const cheap = units.reduce((a, b) => (b.rent < a.rent ? b : a));
  const dear = units.reduce((a, b) => (b.rent > a.rent ? b : a));
  const def = Math.round(Number(quote.rent) || 0);
  assert.ok(def > cheap.rent, `the default door (${def}) really is dearer than ${cheap.district} (${cheap.rent}) on this fixture`);

  const html = renderLaunchScreen(S, bp, {});
  const note = (html.match(/No street picked:[^<]*/) || [])[0] || '';
  assert.ok(note, 'the card says what the default door costs');
  assert.ok(note.includes(def.toLocaleString('en-US')), `the note names the default rent ${def}: "${note}"`);
  /* v841 (third commit): the note names the unit and the floor, the rent charged, and what doing nothing costs against the
     cheapest street. It no longer prints the range, so this pins the words it prints now. */
  assert.ok(note.includes('Small shop'), `the note names the unit: "${note}"`);
  assert.ok(note.includes('45 m2'), `the note names the floor: "${note}"`);
  assert.ok(note.includes(cheap.rent.toLocaleString('en-US')), `the note names the cheapest street's rent ${cheap.rent}: "${note}"`);
  assert.ok(note.includes(cheap.district), `the note names the street that saves: "${note}"`);
  assert.ok(note.includes((def - cheap.rent).toLocaleString('en-US')), `the note says what doing nothing costs (${def - cheap.rent}): "${note}"`);
  /* The note's numbers are the card's own rents, not a second estimate. */
  for (const u of units) {
    const q = launchDistrictQuote(S, 'cafe', u.district, S.city);
    assert.equal(Math.round(Number(q.rent) || 0), u.rent, `${u.district}: the note's rent is the rent the card charges for that street`);
  }
  /* Picking a street retires the note, and the card prices that street. */
  const picked = renderLaunchScreen(S, bp, { bizLaunchDistrict_cafe: cheap.district });
  assert.ok(!/No street picked:/.test(picked), 'the note goes once a street is picked');
  assert.ok(picked.includes(cheap.rent.toLocaleString('en-US')), `the picked card prices ${cheap.district} at ${cheap.rent}`);
}

console.log('v841 start rows quote the bill: pass');
