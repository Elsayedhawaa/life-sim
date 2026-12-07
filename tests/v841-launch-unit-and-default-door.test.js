// v841 - THE CARD NAMES THE DOOR IT IS PRICING, AND SAYS WHAT DOING NOTHING COSTS.
// History: the card never printed which unit or floor it was pricing, so when the rent moved (45,765 from the city base
// table, 27,450 once a street was picked) nothing on the screen explained it, and on a venture that sits in two catalogues
// the player could not tell a 45 m2 shop from a 250 m2 household floor. And the line under it said an unplaced shop was
// "priced on an average street" when an unplaced shop is the dearest door on the screen: 321,500 for the 250 m2
// neighbourhood shop against Nasr City's 152,500.
// The card now names the unit and its floor on the rent line, and the note reads the rent the dry run actually charges
// (openProj.rent, the pressed premises) and prices every street in the city through launchUnitFor, the writer that charges
// the picked street. It also proves the priced month does not move between renders.
// Not covered on purpose: the rent table and the door model are the builder's; this test only checks what the card says.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findVentureRow } from '../src/systems/businessEngine.js';
import { launchUnitFor, launchDistrictQuote, districtsForCity } from '../src/systems/businessPremises.js';
import { renderLaunchScreen } from '../src/ui/businessScreens.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const S = createNewLifeState({ country: 'egy', seed: 23 });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5000000;

const noteOf = (html) => (html.match(/No street picked:[^<]*/) || [])[0] || '';
const rentLineOf = (html) => (html.match(/First month's rent:[^<·]*/) || [])[0] || '';
const money = (n) => `${Math.round(Number(n) || 0).toLocaleString('en-US')} EGP`;

for (const [id, unitWords] of [['cafe', ['Small shop', '45']], ['retail', ['Small shop', '45']], ['retail_shop', ['Neighbourhood shop', '250']]]) {
  const bp = findVentureRow(S, id);
  assert.ok(bp, `${id} is a venture on the ladder`);
  const html = renderLaunchScreen(S, bp, {});
  const note = noteOf(html);
  const rentLine = rentLineOf(html);
  assert.ok(note, `${id}: the card says what the door he does not pick costs`);
  assert.ok(rentLine, `${id}: the rent line is on the card`);
  for (const word of unitWords) {
    assert.ok(rentLine.includes(word), `${id}: the rent line names the unit and its floor (${word}) in "${rentLine}"`);
    assert.ok(note.includes(word), `${id}: the note names the unit and its floor (${word})`);
  }

  /* THE RULE MOVED (v864, parent ruling): the note no longer prices a catalogue unit nobody can pick and no longer says what
     doing nothing costs against the cheapest street. It names the street the card opens on and what that street charges, and
     the quote for no street picked is that street's quote. What this holds is the invariant that survives: the note, the
     quote and the unit all name one street at one rent, and that rent is a street's own. */
  const streets = (districtsForCity(S.city, S.country) || []).map(d => {
    const u = launchUnitFor(S, bp.id, d, S.city);
    return { district: d, rent: Math.round(Number(u && u.monthlyRentLocal) || 0) };
  }).filter(x => x.rent > 0);
  const cheap = streets.reduce((a, b) => (b.rent < a.rent ? b : a));
  const q0 = launchDistrictQuote(S, bp.id, null, S.city);
  assert.ok(q0.district, `${id}: the quote for no street picked names a street`);
  assert.ok(note.includes(q0.district), `${id}: the note names the street the quote names (${q0.district}): "${note}"`);
  const charged = Number((note.match(/at ([\d,]+) EGP a month in rent/) || [])[1].replace(/,/g, ''));
  assert.ok(charged > 0, `${id}: the note states the rent charged`);
  assert.equal(charged, Math.round(Number(q0.rent) || 0), `${id}: the note's rent is the quote's rent for that street`);
  assert.equal(charged, streets.find(x => x.district === q0.district).rent, `${id}: and it is that street's own rent`);
  assert.ok(!note.includes('dearest'), `${id}: the note no longer calls the default door the dearest street: "${note}"`);

  /* Picking a street retires the note: the card is no longer pricing a default. */
  const picked = renderLaunchScreen(S, bp, { [`bizLaunchDistrict_${id}`]: cheap.district });
  assert.ok(!noteOf(picked), `${id}: the note goes once a street is picked`);
}

/* THE MONEY DOES NOT MOVE BETWEEN RENDERS. The priced month is settled on a locked rng seeded from what the shop is, so the
   same card twice in one session quotes the same takings, the same goods and the same shortfall. */
for (const id of ['cafe', 'retail_shop']) {
  const bp = findVentureRow(S, id);
  const grab = (html) => ({
    open: (html.match(/To open<\/span><strong>([^<]*)</) || [])[1] || '',
    takings: (html.match(/Takings[\s\S]{0,300}?bd-row-value">([^<]*)</) || [])[1] || '',
    first: (html.match(/First month[\s\S]{0,240}?bd-row-value">([^<]*)</) || [])[1] || '',
    goods: (html.match(/Goods for what it sells[\s\S]{0,200}?bd-row-value">([^<]*)</) || [])[1] || ''
  });
  const a = grab(renderLaunchScreen(S, bp, {}));
  const b = grab(renderLaunchScreen(S, bp, {}));
  const c = grab(renderLaunchScreen(S, bp, {}));
  assert.ok(a.takings && a.first, `${id}: the card prices a month`);
  assert.deepEqual(b, a, `${id}: the second render quotes the same money`);
  assert.deepEqual(c, a, `${id}: the third render quotes the same money`);
}

console.log('v841 launch card names the unit and prices the default door: pass');
