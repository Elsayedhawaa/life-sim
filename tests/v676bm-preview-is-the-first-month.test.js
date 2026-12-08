import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { worldEventEffects } from '../src/systems/worldEvents.js';
import { launchPreviewMonth } from '../src/ui/businessScreens.js';

/* v676bm - THE CARD'S FIRST MONTH IS THE FIRST MONTH THE PLAYER GETS, AND IT IS THE SAME UNIT.
   v676bj/v676bk made the launch card quote the trade its own cheapest legal unit and price the overhead bill on that floor.
   Two things then had to be true together, and nothing pinned them: the unit the card quotes is the unit the press rents, and
   the month the card prints is the month the real settlement writes. Both were checked by hand while the work was done, and a
   hand check is not a guard: the first measurement of this pair disagreed by 14.5 per cent only because the probe called
   computeBusinessMonthFull directly, without the world's business-revenue multiplier that the live settlement passes
   (economyEngine: settleHouseholdMonth). Egypt 2024 is under two active crises at 0.873, and 44,202 x 0.873 = 38,588.
   So the guard settles a real launch the way the game does and compares it with the card. */
const CASES = [['egy', 2024], ['egy', 1998], ['gbr', 1998]];

for (const [country, year] of CASES) {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'wealthy', birthYear: year - 29 });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 29; S.money.cash = 1e9;
  const card = launchPreviewMonth(S, 'fruit_stall', null, { mode: 'full_time', runBy: 'self' });
  assert.ok(card && card.pl, country + ' ' + year + ': the card priced a month');
  const cardUnit = card.quote && card.quote.unit ? card.quote.unit : null;
  assert.ok(cardUnit, country + ' ' + year + ': the card quoted a unit');

  const res = B.createBusiness(S, 'fruit_stall', 'Stall', { runBy: 'self', mode: 'full_time', stockMonthUnits: card.monthUnits });
  assert.ok(res && res.ok, country + ' ' + year + ': the launch went through');
  const biz = S.career.businesses[S.career.businesses.length - 1];
  /* the card's unit is the unit the press rents */
  assert.equal(biz.premises.label, cardUnit.label, country + ' ' + year + ': the press rents the unit the card quoted');
  assert.equal(Math.round(biz.premises.monthlyRentLocal), Math.round(card.quote.rent), country + ' ' + year + ': at the rent the card quoted');

  /* the card's month is the month the live settlement writes, revenue and net */
  if (S.month === 12) { S.month = 1; S.year += 1; } else { S.month += 1; }
  settleHouseholdMonth(S);
  const pl = biz.lastPL;
  assert.ok(pl && Number(pl.revenue) > 0, country + ' ' + year + ': the first month settled');
  assert.equal(Math.round(pl.revenue), Math.round(card.pl.revenue), country + ' ' + year + ': the first month takes what the card said');
  assert.equal(Math.round(pl.net), Math.round(card.pl.net), country + ' ' + year + ': and keeps what the card said');
}

/* the multiplier that made the first hand measurement disagree is real, and it is in play in the case that disagreed: this
   assertion fails if the world effect ever becomes a no-op there, which would leave the comparison above passing for the
   wrong reason */
{
  const S = createNewLifeState({ country: 'egy', seed: 1, familyTier: 'wealthy', birthYear: 1995 });
  ensureExtendedState(S); S.year = 2024; S.month = 3;
  const eff = worldEventEffects(S, 'egy');
  assert.ok(Number(eff.businessRevenue) > 0 && Number(eff.businessRevenue) !== 1, 'Egypt 2024 carries a business-revenue multiplier: ' + eff.businessRevenue);
}

/* v680 + v676bk - THE CASE THAT WAS AMBIGUOUS: A STALL IN A RENTED 6 m2 PITCH RESELLS STOCK *AND* TRADES FROM RENTED
   PREMISES, so it owes both lines, and neither branch may shadow the other. On v680 alone the goods line was there and the
   catalogue remainder was not; on v676bk alone the floor-priced overheads were there and the goods line was not. The month is
   the sum of its named parts: goods at the trade's stock share of takings, the overheads the named lines price on the pitch it
   really stands on, and whatever the catalogue still charges it beyond those two. If either branch starts shadowing the other
   again this block goes red on the missing line, and if the composed month ever charges more than the sum of the three it goes
   red on the total, which is the double count the owner asked to be told about rather than shipped. */
for (const [country, year] of [['egy', 2024], ['gbr', 1998], ['egy', 1998]]) {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'wealthy', birthYear: year - 29 });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 29; S.money.cash = 1e9;
  const res = B.createBusiness(S, 'fruit_stall', 'Stall', { runBy: 'self', mode: 'full_time' });
  assert.ok(res && res.ok, country + ' ' + year + ': the stall launched');
  const biz = S.career.businesses[S.career.businesses.length - 1];
  if (S.month === 12) { S.month = 1; S.year += 1; } else { S.month += 1; }
  settleHouseholdMonth(S);
  const pl = biz.lastPL;
  const tag = country + ' ' + year + ': ';
  const lines = Array.isArray(pl.overheads) ? pl.overheads : (pl.overheads && pl.overheads.lines) || [];
  const ohTotal = lines.reduce((a, l) => a + Number(l.amount || l.value || l.local || 0), 0);
  const goods = Math.round(Number(pl.goods) || 0);
  const rest = Math.round(Number(pl.tradeCost) || 0);
  const other = Math.round(Number(pl.other) || 0);

  /* the goods line is there, at the trade's own stock share of the takings the month booked */
  assert.ok(goods > 0, tag + 'the month carries a goods line, not a zero');
  assert.equal(goods, Math.round(Number(pl.revenue) * 0.65), tag + 'goods is 65 per cent of the takings it booked');
  /* the overheads are the named lines on the pitch it stands on, not the catalogue unit's bill */
  assert.ok(ohTotal > 0, tag + 'the overheads are priced');
  assert.ok(ohTotal < Number(pl.revenue) * 0.15, tag + 'the overheads are the 6 m2 pitch\'s, not a 45 m2 shop\'s (' + Math.round(ohTotal) + ' against ' + Math.round(Number(pl.revenue) * 0.15) + ')');
  /* the rest of the catalogue cost survived, and the total is exactly the sum of the three */
  assert.ok(rest > 0, tag + 'the rest of the catalogue cost is still charged');
  assert.ok(Math.abs(other - (goods + ohTotal)) <= 2, tag + 'the month is goods plus overheads (trade cost inside overheads, v876): ' + other + ' = ' + goods + ' + ' + Math.round(ohTotal));
  assert.ok(other <= goods + ohTotal + 2, tag + 'the composed month does not charge more than the sum of the parts');
  /* neither line is the other one renamed: stock is the big one, the catalogue remainder is small change beside it */
  assert.ok(goods > rest * 2, tag + 'the goods line is stock, not the catalogue remainder under another name');
}

console.log('ok v676bm preview is the first month');
