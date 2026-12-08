import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderRealEstateTabHtml, renderDeedBoxHtml } from '../src/ui/views.js';

/* W128 — The Deed Box: held properties as parchment deeds, every word
   from the record; no invented acquisition lines or years. */
const s = createNewLifeState({ seed: 51, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(s);
s.year = 2035; s.player.age = 45;
s.housing.properties = [
  {
    id: 'prop1', name: 'Katy Family Home', country: 'usa', city: 'Houston',
    shape: 'house', tier: 'mid', rooms: 4, areaM2: 180, boughtYear: 2028,
    valueLocal: 350000, monthsLeft: 0, furnishedRooms: {}, upgrades: []
  },
  {
    id: 'prop2', name: 'Lake Cabin', country: 'usa', city: 'Denver',
    shape: 'cabin', tier: 'basic', rooms: 2, areaM2: 70,
    valueLocal: 90000, monthsLeft: 0, furnishedRooms: {}, upgrades: []
  }
];
s.housing.mode = 'owned';
s.housing.currentHomeId = 'prop1';
s.journal = [];
recordJournal(s, 'Purchased Katy Family Home outright for $320,000.', 'milestone');
recordJournal(s, 'Your family put Lake Cabin (90,000 USD) in your name. You moved in.', 'milestone');

const html = renderRealEstateTabHtml(s, {});
assert.ok(html.includes('db-box'), 'deed box renders');
assert.ok(html.includes('Your property papers'), 'heading');
/* v223: the property count is printed once, on the portfolio heading, not on the Deed Box line */
assert.ok(!html.includes('2 properties held'), 'no prose count on the Deed Box');
assert.ok(html.includes('Homes and property you own (2)'), 'count on the portfolio heading');
assert.ok(html.includes('Katy Family Home'), 'first property named');
assert.ok(html.includes('Houston, United States'), 'recorded place');
assert.ok(html.includes('4 rooms · 180 m²'), 'recorded specs');
assert.ok(html.includes('Purchased Katy Family Home outright for $320,000.'), 'verbatim acquisition line');
assert.ok(html.includes('2028 · Home'), 'recorded year + Home tag on the lived-in deed');

// second property: the recorded family-gift line leads its deed
assert.ok(html.includes('Lake Cabin'), 'second property named');
assert.ok(html.includes('Your family put Lake Cabin (90,000 USD) in your name. You moved in.'), 'verbatim gift line');
const cabinDeed = html.split('<figure class="db-deed">').find(x => x.includes('Lake Cabin'));
assert.ok(cabinDeed.includes('2035'), 'gift line year on the deed');

// no record at all: name/place/specs only, nothing invented
s.housing.properties[1] = { id: 'prop3', name: 'Ghost Flat', country: 'usa', city: 'Mesa', shape: 'apartment', rooms: 1, areaM2: 40, valueLocal: 50000, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
const htmlB = renderRealEstateTabHtml(s, {});
assert.ok(htmlB.includes('Ghost Flat'), 'unrecorded property still gets a deed');
const ghostDeed = htmlB.split('<figure class="db-deed">').find(x => x.includes('Ghost Flat'));
assert.ok(!ghostDeed.includes('db-line'), 'no acquisition line invented');
assert.ok(!ghostDeed.includes('db-meta">20'), 'no year invented');

// empty: no box
const s2 = createNewLifeState({ seed: 52, country: 'egy', birthYear: 2010, gender: 'f' });
ensureExtendedState(s2);
assert.equal(renderDeedBoxHtml(s2), '');

console.log('w128 deed box: ok');
