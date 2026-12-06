/* v764 (play tester, on the pin) - THE DISTRICT PICKER WAS DEAD IN BOTH CITIES. The Places card on a New York shop read
   "DISTRICT - No districts are on record for New York" and on a Cairo shop "DISTRICT - Pick a district", each with one
   control, Place it, and pressing it changed nothing in either city. What the card drew and what the engine could do were
   two different questions:
   - Cairo has five districts on record and the list did render, but the select opened on the "Pick a district" placeholder,
     so the only possible answer to Place it was "Choose a district first" in a toast, and the card did not change.
   - The control was drawn for every shop, including one with no premises on record, one run from home and one standing in a
     unit of his own building: three shops whose only answer to Place it was a refusal.
   This test holds the card to the engine: no control where no district can be set, and where one can, a Place it that is
   visibly not pressable until a street is chosen, then a card that names the street. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import * as P from '../src/systems/businessPremises.js';
import * as B from '../src/ui/businessScreens.js';

const open = (country, year) => {
  const S = createNewLifeState({ country, seed: 17 }); ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 34; S.money.cash = 5e7;
  const biz = createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'full_time' }).biz;
  biz.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 5000, conditionPct: 90, leaseMonthsLeft: 12, district: null };
  return { S, biz };
};
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const districtSection = h => {
  const i = String(h).indexOf('District</');
  return i < 0 ? '' : String(h).slice(i);
};
const placeButton = h => (String(h).match(/<button[^>]*data-action="biz-set-district"[^>]*>[\s\S]*?<\/button>/g) || [])[0] || '';

/* ---- Cairo 2026: the list is there, so the press has to be a choice he can see ---- */
{
  const { S, biz } = open('egy', 2026);
  const rows = P.districtsForCity('Cairo', 'egy');
  assert.ok(rows.length > 0, 'Cairo has districts on record');
  const html = String(B.renderBusinessWorkspace(S, biz, 'places'));
  const sec = districtSection(html);
  assert.ok(/data-district="/.test(sec), 'the picker is drawn where a district can be set');
  assert.equal((sec.match(/<option/g) || []).length, rows.length + 1, 'one row per street on record, plus the placeholder');
  assert.match(sec, /<option value="" selected>Pick a district<\/option>/, 'and it opens on nothing chosen');
  const btn = placeButton(sec);
  assert.ok(/\sdisabled/.test(btn), 'the Place it button is not pressable with nothing chosen: ' + btn);
  assert.match(text(sec), /Pick the street it stands on, then press Place it\./, 'and the card says what to do first');

  const placed = P.setBusinessDistrict(S, biz, 'Maadi');
  assert.ok(placed.ok, 'choosing a street and placing it works: ' + JSON.stringify(placed));
  const after = String(B.renderBusinessWorkspace(S, biz, 'places'));
  const sec2 = districtSection(after);
  assert.match(sec2, /<option value="Maadi" selected>Maadi<\/option>/, 'the card marks the street it stands on');
  assert.match(placeButton(sec2), />Move it</, 'and the control now reads Move it, because the shop already stands somewhere');
  assert.ok(/\sdisabled/.test(placeButton(sec2)), 'and it is dead while the list still names that street: ' + placeButton(sec2));
  assert.match(sec2, /data-stored="Maadi"/, 'the list carries the stored street for the button to compare against');
  assert.doesNotMatch(text(sec2), /then press Place it\./, 'the instruction to choose is gone once a street is chosen');
  assert.equal(biz.premises.district, 'Maadi', 'and the record carries it');
}

/* ---- the press that changes nothing must not charge for a move ---- */
{
  const { S, biz } = open('egy', 2026);
  biz.premises.district = 'Maadi';
  biz.history = [{ year: 2026, month: 5, net: 100 }];
  const cash = S.money.cash, rent = biz.premises.monthlyRentLocal;
  const again = P.setBusinessDistrict(S, biz, 'Maadi');
  assert.ok(again.ok, 'pressing it on the street it already stands on is answered, not refused: ' + JSON.stringify(again));
  assert.match(again.msg, /already stands in Maadi\. Nothing changed and nothing was charged\./, 'and it says nothing changed: ' + again.msg);
  assert.equal(S.money.cash, cash, 'no fit-out is charged for standing still');
  assert.equal(biz.premises.monthlyRentLocal, rent, 'and the rent is not repriced');
  assert.equal(biz.premises.moveMonthIdx, undefined, 'and no month is marked without trade');
}

/* ---- New York 2026: no rows in the model, so no picker over an empty array ---- */
{
  const { S, biz } = open('usa', 2026);
  assert.equal(P.districtsForCity('New York', 'usa').length, 0, 'the census has no districts for New York');
  const html = String(B.renderBusinessWorkspace(S, biz, 'places'));
  assert.ok(!/data-district="/.test(html), 'no empty select is drawn');
  assert.match(text(html), /No districts are on record for New York\./, 'the card says none are on record');
  assert.ok(placeButton(html), 'the one control is still there to press');
  const placed = P.setBusinessDistrict(S, biz, '');
  assert.ok(placed.ok, 'and it records the shop in the city itself: ' + JSON.stringify(placed));
  assert.match(text(String(B.renderBusinessWorkspace(S, biz, 'places'))), /so Probe Cafe trades from the city itself/, 'the card says what it did');
}

/* ---- a shop no district can be set for: no control, and the reason on the card ---- */
{
  const { S, biz } = open('egy', 2026);
  /* a shop standing in a unit of his own building: the district comes from the unit, never from a list */
  biz.premises = { kind: 'rented', district: 'Maadi', districtFromUnit: true, monthlyRentLocal: 5000 };
  let html = String(B.renderBusinessWorkspace(S, biz, 'places'));
  assert.ok(!/data-district="/.test(html) && !placeButton(html), 'a shop in his own building gets no picker');
  assert.match(text(html), /stands in Maadi: it trades from a unit in your own building there\./, 'it says where it stands');

  /* and the engine refuses a home shop the same way it always did, so a legacy row is not offered a control it cannot use */
  biz.premises = { kind: 'home' };
  const homed = P.setBusinessDistrict(S, biz, 'Maadi');
  assert.equal(homed.ok, false, 'a shop run from home cannot be placed in a district');
  assert.match(homed.msg, /runs from home/, 'and the refusal says so: ' + homed.msg);
}

/* ---- the same control on the demand card (more > premises) follows the same rule ---- */
{
  const { S, biz } = open('egy', 2026);
  const html = String(P.renderBusinessPremisesSection(S, biz));
  const btn = placeButton(html);
  assert.ok(btn, 'the demand card still offers the control where a district can be set');
  assert.ok(/\sdisabled/.test(btn), 'and it is not pressable with nothing chosen: ' + btn);
  assert.match(text(html), /Pick the street it stands on, then press Place the shop here\./, 'and it says what to do first');

  biz.premises = { kind: 'home' };
  const homeHtml = String(P.renderBusinessPremisesSection(S, biz));
  assert.ok(!placeButton(homeHtml), 'and a shop run from home is not offered it');
}
console.log('v764 district picker: ok');
