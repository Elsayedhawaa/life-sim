import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import { launchPreviewMonth } from '../src/ui/businessScreens.js';

/* v786 - A STALL'S ROW IS ITS OWN PITCH'S MONTH, AND A SHOP'S ANCHOR IS STILL 45 m2.
   v768 anchored the takings rows at REFERENCE_ROTA_AREA (45 m2) because a shop's row is a shop's month, and v783b then named
   that 45 once for every demandFromFloor trade. The fruit stall is the one trade whose own opening unit is the pitch it is
   named for - launchUnitFor quotes it a 6 m2 market stall - so its 55,000 EGP row was divided by 7.5 while its rent stayed the
   pitch's: the card opened a crate-and-awning stall at 4,073 of takings against 5,286 of rent in Egypt 2024. The anchor is now
   the area of the unit the trade opens in, capped at 45, so the stall is priced at its own pitch and the shop keeps its month. */
const mk = (country, year) => {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'wealthy', birthYear: year - 29 });
  ensureExtendedState(S); S.year = year; S.month = 3; S.player.age = 29; S.money.cash = 1e9;
  return S;
};
const S = mk('egy', 2024);
const stall = B.findVentureRow(S, 'fruit_stall');
const shop = B.findVentureRow(S, 'retail_shop');
assert.equal(B.floorModelledAreaFor(S, stall), 6, 'the stall is anchored at the 6 m2 pitch it opens in');
assert.equal(B.floorModelledAreaFor(S, shop), 45, 'a shop trade keeps the 45 m2 reference v768 measured');

const card = launchPreviewMonth(S, 'fruit_stall', null, { mode: 'full_time', runBy: 'self' });
assert.ok(card && card.pl, 'the stall card priced a month');
assert.equal(Math.round(card.quote.unit.areaM2), 6, 'the card quotes the 6 m2 pitch');
assert.equal(Math.round(card.pl.rent), Math.round(card.quote.rent), 'and charges the pitch rent the card quoted');
const rev = Math.round(card.pl.revenue);
const oh = (card.pl.overheads || []).reduce((n, l) => n + (Number(l.amount) || 0), 0);
assert.ok(rev > 20000, 'the stall takes its own row, not a seventh of it (' + rev + ')');
assert.ok(Math.round(card.pl.net) > 0, 'and the first month is in the black, not a 6,478 loss (' + Math.round(card.pl.net) + ')');
assert.ok(oh < rev * 0.15, 'the overheads are the pitch\'s, and they are small beside the pitch\'s takings (' + Math.round(oh) + ')');

console.log('v786: a stall\'s row is its own pitch\'s month and a shop\'s anchor is still 45 m2 (stall ' + rev + ' takings, ' + Math.round(card.pl.net) + ' net).');
