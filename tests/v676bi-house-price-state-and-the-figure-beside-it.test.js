// v676bi (play tester, May 1998 save): the Finance panel read "the property market in Egypt is Stable" and then, one line apart,
// "House prices: Stable, nothing in the world is pushing them either way" over "House prices -2% vs their era price", while the
// Real Estate panel read "Egypt rental market: Falling, Rents are falling." Two world events were pushing prices 2% down - short
// of the 3% band that counts as Falling - and the words did not know it. The panel now names its subject (house prices), says what
// the push is when there is one, and points at the rent cycle as the separate figure the other screen shows.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorldMarketPanelHtml } from '../src/ui/worldEvents.js';
import { getMarketState, worldSummaryLine, HOUSE_PRICE_STATE_BAND } from '../src/systems/worldEvents.js';
import { renderMarketCardHtml } from '../src/ui/propertyLandlord.js';

const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+/g, ' ').trim();
const quietLife = (year) => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: year - 30 }); ensureExtendedState(S); S.year = year; S.month = 6; S.player.age = 30; return S; };

/* his save: the two sentences that contradicted each other */
{
  const S = openSave(); closeScene(S);
  const st = getMarketState(S, 'egy');
  assert.equal(st.state, 'Stable', 'fixture: the state is Stable on his head');
  assert.equal(st.housePriceMult, 0.9801, 'fixture: and world events have moved prices 2% below their era price');
  const text = plain(renderWorldMarketPanelHtml(S));
  assert.ok(!/property market/i.test(text), 'the panel does not call a house-price figure the property market: ' + text.slice(0, 260));
  assert.match(text, /house prices in Egypt are Stable/, 'the summary sentence names house prices');
  assert.match(text, /House prices: Stable, world events are pushing them down 2%, short of the 3% that would count as falling/,
    'the state says what the push is instead of "nothing is pushing them": ' + text.slice(0, 420));
  assert.match(text, /World events: house prices -2% vs their era price · businesses -6% · pay -2%/, 'and the figures are labelled as the world-event push');
  assert.match(text, /Rents move on their own cycle, which the Rental Market card on Real Estate shows/, 'and the panel says which screen the rent cycle is on');
  /* the rent card is a different measure and still says so in its own words */
  const rent = plain(renderMarketCardHtml(S));
  /* v676cy - the state is a sentence of its own. It used to hang off a comma, and the screen read "Falling , Rents are falling." */
  assert.match(rent, /Egypt rental market: Falling\. Rents are falling/, 'the rent cycle is named as rents: ' + rent.slice(0, 200));
  assert.ok(!/\s,/.test(rent), 'and no comma carries a space before it: ' + rent.slice(0, 200));
}

/* a quiet world: the old sentence is still true, so it stays */
{
  const S = quietLife(2008);
  const st = getMarketState(S, 'egy');
  assert.equal(st.activeEvents.length, 0, 'fixture: 2008 is quiet');
  assert.equal(st.housePriceMult, 1, 'fixture: and nothing has moved prices');
  const text = plain(renderWorldMarketPanelHtml(S));
  assert.match(text, /House prices: Stable, nothing in the world is pushing them either way/, 'with no push, the sentence says there is none');
  assert.ok(!/short of the/.test(text), 'and no band is quoted where nothing moved');
}

/* the band is the state's own number: the words and the rule read one constant */
{
  assert.equal(HOUSE_PRICE_STATE_BAND, 0.03, 'the band is 3%');
  for (let y = 1970; y <= 2026; y++) {
    const st = getMarketState(quietLife(y), 'egy');
    const m = st.housePriceMult;
    const expected = m >= 1 + HOUSE_PRICE_STATE_BAND ? 'Rising' : m <= 1 - HOUSE_PRICE_STATE_BAND ? 'Falling' : 'Stable';
    assert.equal(st.state, expected, `year ${y}: the state follows the band at a multiplier of ${m}`);
  }
  /* a Stable year that still carries a push says so, and quotes the same band */
  const pushed = [1973, 1979, 1982, 1990, 1997, 1998, 2008, 2020]
    .map(y => quietLife(y))
    .find(S => { const st = getMarketState(S, 'egy'); return st.state === 'Stable' && Math.round((st.housePriceMult - 1) * 100) !== 0; });
  assert.ok(pushed, 'some year is Stable with a push on prices');
  const words = plain(renderWorldMarketPanelHtml(pushed));
  assert.match(words, /short of the 3% that would count as falling/, 'the sentence quotes the band it is measured against: ' + words.slice(0, 300));
  assert.ok(worldSummaryLine(pushed, 'egy').includes('house prices in Egypt are Stable'), 'the one-line summary names the same subject');
}
console.log('v676bi: the house-price state and the figure beside it are one measure, and the rent cycle is named as its own');
