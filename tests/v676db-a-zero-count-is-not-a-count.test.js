/* v676db - A COUNT OF NOTHING IS NOT A COUNT. With the cash filter on and nothing in reach, the deposits line read "You hold 1,000
   EGP, 0 of 21 deposits within reach with cash today" above a card that is not one of the 21 - a count describing something that is
   not on the screen, and no rewording makes a zero count useful (parent ruling, 6 Dec 2026). The line keeps the cash and drops the
   count; the fallback card says its own thing. Same rule on the land list. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const V = await import('../src/ui/views.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/* 1. filter on, nothing in reach: no zero count, the cash still stated, and the fallback card's own sentence. */
{
  const S = openSave();
  S.money.cash = 1000;
  const homes = strip(V.renderRealEstateTabHtml(S, { reAffordableOnly: true, reSub: 'compounds' }));
  assert.ok(!/0 of \d+ deposits/.test(homes), 'no zero count over the fallback home: ' + (homes.match(/You hold[^.]{0,120}/) || [''])[0]);
  assert.match(homes, /You hold 1,000 EGP\./, 'the line keeps the cash it does describe');
  assert.match(homes, /No deposit fits these funds yet\./, 'and the card says its own thing');

  const lands = strip(V.renderRealEstateTabHtml(S, { reAffordableOnly: true, reSub: 'lands' }));
  assert.ok(!/0 of \d+ prices/.test(lands), 'no zero count over the fallback plot: ' + (lands.match(/You hold[^.]{0,120}/) || [''])[0]);
  assert.match(lands, /Nothing is within reach yet\./, 'and the plot card says its own thing');
}

/* 2. filter on, something in reach: the count is printed, and it is not zero. */
{
  const S = openSave();
  const homes = strip(V.renderRealEstateTabHtml(S, { reAffordableOnly: true, reSub: 'compounds' }));
  const m = homes.match(/You hold [^.]*?, (\d+) of (\d+) deposits within reach with cash today\./);
  assert.ok(m, 'a count prints when the list it counts is on the screen: ' + (homes.match(/You hold[^.]{0,160}/) || [''])[0]);
  assert.ok(Number(m[1]) > 0, 'and it is not zero: ' + m[0]);
}

/* 3. filter off: the count describes the whole list, so a zero there is honest and stays. */
{
  const S = openSave();
  S.money.cash = 1000;
  const homes = strip(V.renderRealEstateTabHtml(S, { reAffordableOnly: false, reSub: 'compounds' }));
  assert.match(homes, /0 of \d+ deposits within reach/, 'the unfiltered list still counts what it cannot reach: ' + (homes.match(/You hold[^.]{0,120}/) || [''])[0]);
}
console.log('Passed v676db a zero count is not a count');
