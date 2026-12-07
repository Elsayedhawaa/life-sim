// v675 - ONE WRITER FOR A PLOT, AND A READER THAT DOES NOT WRITE. Land is the one
// holding whose value is a pure function of the catalogue: landValueNow recomputed
// it on every read and nothing ever wrote it back, so his 5th Settlement deed
// carried a stored value no reader could see and no path could correct.
//
// The cure is not a write on every render. That would let a catalogue edit reach a
// plot the player already owns at the next render, with no migration and no journal
// line. Land now follows the path a home already takes: the writer persists at named
// events (the purchase, a change of country, the load reprice and the monthly
// settlement) and a reader reads. These five guards hold that:
//   1. a source scan: only the owner touches a plot's stored value;
//   2. the load reprice writes the owner's answer over a stale deed;
//   3. a reader never writes, so a catalogue edit cannot reach an owned plot by
//      being looked at;
//   4. after the reprice the stored value equals what the writer computes, for a
//      deed in each country, so a catalogue change that leaves them disagreeing is
//      a red test and a person's decision;
//   5. aligning a plot is invisible: it moves no net worth the player sees and says
//      nothing in his journal, because the page was already counting the writer's
//      figure.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pairableLandRow } from '../src/data/egyptDevelopmentCosts.js';
import { eraLocalHouseCost } from '../src/data/economy.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, computeNetWorthLocal } = await import('../src/core/schema.js');
const { migrateV675LandAlignment } = await import('../src/core/gameLoop.js');
const { LAND_PLOTS, landValueNow, setLandValueLocal, landNativeValueNow } = await import('../src/data/megaRealEstate.js');

const state = (seed) => {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5;
  return S;
};
const deed = (id, catalogId, country, areaM2) => ({ id, catalogId, name: 'A plot', country,
  city: country === 'egy' ? 'New Cairo' : 'Manchester', areaM2, nativeValue: 0, valueLocal: 0, buildProject: null });

// 1. A plot's saved value is the owner's alone.
{
  const ROOT = new URL('../src/', import.meta.url).pathname;
  const PROJECT = new URL('../', import.meta.url).pathname;
  const OWNER = 'src/data/megaRealEstate.js';
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
    }
  })(ROOT);
  const offenders = [];
  for (const f of files) {
    const rel = path.relative(PROJECT, f);
    if (rel === OWNER) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/\b(land|lnd)\.(nativeValue|valueLocal)\s*=/.test(line)) offenders.push(`${rel}:${i + 1} writes a plot's value`);
      if (/\b(land|lnd)\.(nativeValue|valueLocal)\b/.test(line)) offenders.push(`${rel}:${i + 1} reads a plot's saved value`);
    });
  }
  assert.deepEqual(offenders, [], 'only megaRealEstate.js may touch a plot\'s saved value: ' + offenders.join(' | '));
}

// 2. The reprice writes the owner's answer over a stale deed, and the alignment does it once.
{
  const S = state(51);
  S.housing.lands = [deed('lnd_2071', 'land_nc_5th', 'egy', 500)];
  const land = S.housing.lands[0];
  land.nativeValue = 881225; land.valueLocal = 881225; /* the stale deed as it sits in his save */

  const owed = setLandValueLocal(S, { ...land }); /* what the writer would put there, computed on a copy */
  assert.ok(owed > 0, 'the catalogue answers a value for that plot: ' + owed);
  assert.notEqual(land.valueLocal, owed, 'and the deed on disk is stale');

  migrateV675LandAlignment(S);
  assert.equal(land.valueLocal, owed, 'the alignment writes the owner\'s answer over the stale figure');
  assert.equal(land.nativeValue, owed, 'both stored fields, not one');

  const snapshot = JSON.stringify(land);
  migrateV675LandAlignment(S);
  assert.equal(JSON.stringify(land), snapshot, 'a second run changes nothing');
  assert.equal(S.migrations.v675LandAlignment, true, 'and the flag is what says so');
}

// 3. A reader never writes; the market listing row is the writer, and the catalogue is the loser.
{
  const S = state(52);
  S.housing.lands = [deed('lnd_x', 'land_nc_5th', 'egy', 500)];
  const land = S.housing.lands[0];
  setLandValueLocal(S, land);
  const stored = land.valueLocal;
  const row = LAND_PLOTS.find(l => l.id === 'land_nc_5th');
  const catalogueWas = row.ppm2026;
  const listing = pairableLandRow('New Cairo');
  const medianWas = listing.median, lowWas = listing.low;
  const journalBefore = S.journal.length;
  try {
    /* v902 - the catalogue row moves and the deed must not follow it. For a plot whose district has a listing row, the
       listing is the writer; the catalogue's derived share of the built rate is the loser and cannot overwrite it. */
    row.ppm2026 = catalogueWas / 2;
    assert.equal(landValueNow(S, land), stored, 'looking at the plot does not re-price it');
    assert.equal(land.valueLocal, stored, 'and it does not write either');
    assert.equal(S.journal.length, journalBefore, 'no journal line, because nothing moved');
    const fromCatalogue = eraLocalHouseCost(row.ppm2026 * 500, 'egy', 2026);
    assert.notEqual(landValueNow(S, land), fromCatalogue, 'the deed is the listing, not the halved catalogue row');

    /* The writer is what brings a new LISTING answer to the deed, and only a named event calls it. */
    row.ppm2026 = catalogueWas;
    if (listing.median != null) listing.median = medianWas / 2; else listing.low = lowWas / 2;
    const moved = setLandValueLocal(S, land);
    assert.ok(moved < stored, 'the writer brings the halved listing to the deed: ' + moved);
    assert.equal(land.valueLocal, moved);
    assert.notEqual(moved, fromCatalogue, 'and the figure it wrote is the listing, not the catalogue');
  } finally {
    row.ppm2026 = catalogueWas;
    listing.median = medianWas; listing.low = lowWas;
  }
}

// 4. After the reprice the stored value equals what the writer computes, for a deed
//    in each country. A catalogue change that breaks that is a red test.
{
  const S = state(53);
  S.housing.lands = [deed('lnd_eg', 'land_nc_5th', 'egy', 500), deed('lnd_gb', 'gbr_edinburgh_new_town_plot', 'gbr', 500)];
  const gbRow = LAND_PLOTS.find(l => l.country === 'gbr');
  if (!gbRow) { S.housing.lands.pop(); } else { S.housing.lands[1].catalogId = gbRow.id; }
  migrateV675LandAlignment(S);
  for (const land of S.housing.lands) {
    const computed = landNativeValueNow(S, land);
    assert.ok(computed > 0, 'the catalogue prices ' + land.id);
    const asLocal = setLandValueLocal(S, { ...land });
    assert.equal(landValueNow(S, land), asLocal, 'the stored value is the writer\'s answer for ' + land.id);
  }
}

// 5. Aligning a plot is invisible. His save opens on the same net worth the page
//    already counted, and no notice is said, because the page was counting the
//    writer's figure all along and only the stored field was behind.
{
  const S = state(54);
  /* A home bought this year does not move under the load reprice, so any movement here would be the plot's. */
  S.housing.properties = [{ id: 'h1', name: 'A flat', country: 'egy', city: 'Cairo', areaM2: 120, shape: 'apartment',
    rooms: 3, conditionPct: 100, valueYear: S.year, nativeValue: 900000, improvementNative: 0, monthsLeft: 0, valueInPlayerMoney: 900000 }];
  S.housing.lands = [deed('lnd_stale', 'land_nc_5th', 'egy', 500)];
  const land = S.housing.lands[0];
  setLandValueLocal(S, land);
  const aligned = land.valueLocal;
  /* What the page counted before this change: the deed at the writer's figure, because the reader computed it. */
  const worthAsCounted = computeNetWorthLocal(S);
  land.valueLocal = aligned + 418745; land.nativeValue = aligned + 418745; /* the phantom value, as his save carries it */
  const worthOnDisk = computeNetWorthLocal(S);
  assert.ok(worthOnDisk > worthAsCounted, 'the stored phantom is a number the page never counted');
  delete S.migrations.v675LandAlignment;
  delete S.migrations.propertyValueOwnerAnnounced;
  const journalBefore = S.journal.length;

  ensureExtendedState(S); /* the load path: land is repriced before the net-worth baseline is taken */

  assert.equal(land.valueLocal, aligned, 'the load reprice brings the deed to the writer\'s figure');
  assert.equal(computeNetWorthLocal(S), worthAsCounted, 'and the net worth he sees is the one the page already counted');
  const said = S.journal.slice(journalBefore).filter(x => /house-price history/.test(String(x.text || '')));
  assert.equal(said.length, 0, 'no notice is said for an alignment he cannot see: ' + said.map(x => x.text).join(' | '));
}
console.log('v675 land: one writer at named events, a reader that only reads, reprice at load and monthly, and an alignment he cannot see');
