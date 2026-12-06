/* v764 (parent's ruling, 6 Dec 2026) - A FIRST PLACEMENT IS NOT A MOVE. A shop opened without choosing where it stands has
   no street on record. Saying where it is used to be priced as a move: the street's rent replaced the old one, a month's
   rent left the wallet as a fit-out and the next month traded nothing, on a card that could not look any different
   afterwards (measured on a Cairo shop standing in Maadi: 27,675 EGP charged, rent 5,000 to 27,675, a month of no trade).
   The ruling: a first placement sets the street, reprices the rent from next month, and charges no fit-out and no lost
   month. It is once per shop; once a street is on record every later change is a move and pays for itself. And the card
   says what it is doing before it does it: each street carries its own rent in the list, and the note says the months
   already traded are not affected. */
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
  biz.history = [{ year: 2026, month: 5, net: 100 }];
  return { S, biz };
};
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/* ---- the card names the rent per street and what a placement does, before the press ---- */
{
  const { S, biz } = open('egy', 2026);
  const html = String(B.renderBusinessWorkspace(S, biz, 'places'));
  const rents = [...html.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)]
    .filter(m => / a month$/.test(m[2]))
    .map(m => ({ street: m[1], label: m[2] }));
  assert.ok(rents.length >= 3, 'each street carries its own rent in the list: ' + rents.length);
  assert.match(rents[0].label, / · [\d.,]+ [A-Z]{3} a month$/, 'the label reads street, then rent: ' + rents[0].label);
  /* the label's rent is the rent the placement actually writes */
  const priced = P.listCommercialPremises(S, biz.city, biz.country, biz.figuresCurrency || biz.country, biz, rents[0].street).find(u => u.unitId === biz.premises.unitId);
  const labelRent = Number(String(rents[0].label).replace(/.*·\s*/, '').replace(/[^\d.]/g, ''));
  assert.equal(Math.round(labelRent), Math.round(priced.monthlyRentLocal), 'the rent on the label is the rent the street charges');
  assert.match(text(html), /Placing it sets that street and the rent beside it from next month; nothing is charged for a fit-out and the months already traded are not affected\./, 'and the card says what a placement does before the press');
}

/* ---- the placement itself: street set, rent repriced, nothing charged, no month lost ---- */
{
  const { S, biz } = open('egy', 2026);
  const cash = S.money.cash, oldRent = biz.premises.monthlyRentLocal;
  const res = P.setBusinessDistrict(S, biz, 'Maadi');
  assert.ok(res.ok, 'a first placement is accepted: ' + JSON.stringify(res));
  assert.equal(biz.premises.district, 'Maadi', 'the street is on record');
  const street = P.listCommercialPremises(S, biz.city, biz.country, biz.figuresCurrency || biz.country, biz, 'Maadi').find(u => u.unitId === biz.premises.unitId);
  assert.equal(biz.premises.monthlyRentLocal, Math.round(street.monthlyRentLocal), 'the rent is the street\'s rent: ' + biz.premises.monthlyRentLocal);
  assert.notEqual(biz.premises.monthlyRentLocal, oldRent, 'which is a different figure from the one it carried: was ' + oldRent);
  assert.equal(S.money.cash, cash, 'no fit-out leaves the wallet');
  assert.equal(biz.premises.moveMonthIdx, undefined, 'and no month is marked without trade');
  assert.match(res.msg, /now stands in Maadi\. Rent is [\d.,]+ EGP a month from next month, was [\d.,]+ EGP\. Nothing was charged for a fit-out, and the months already traded are not affected\./, 'and it says so in one answer: ' + res.msg);
  const journal = (S.journal || []).map(j => String(j.text || j.note || j.msg || '')).join(' | ');
  assert.match(journal, /was placed in Maadi, the street it stands on/, 'the journal records it as a placement, not a move');
}

/* ---- once a street is on record it is a move again, and it pays for itself ---- */
{
  const { S, biz } = open('egy', 2026);
  biz.premises.district = 'Maadi';
  const cash = S.money.cash;
  const res = P.setBusinessDistrict(S, biz, 'Downtown Cairo', { confirmedMove: true });
  assert.ok(res.ok, 'moving a placed shop is accepted: ' + JSON.stringify(res));
  assert.equal(biz.premises.district, 'Downtown Cairo', 'the new street is on record');
  assert.ok(S.money.cash < cash, 'and the move is paid for: ' + (cash - S.money.cash));
  assert.ok(Number(biz.premises.moveMonthIdx) > 0, 'and the fitted-out month is stamped');
}

/* ---- a shop with no unit to reprice (an owned or unlisted unit) still gets its street ---- */
{
  const { S, biz } = open('egy', 2026);
  biz.premises = { kind: 'owned', label: 'Owned unit', monthlyRentLocal: 0, district: null };
  const cash = S.money.cash;
  const res = P.setBusinessDistrict(S, biz, 'Heliopolis');
  assert.ok(res.ok, 'an owned shop can say where it stands: ' + JSON.stringify(res));
  assert.equal(biz.premises.district, 'Heliopolis', 'the street is on record');
  assert.equal(S.money.cash, cash, 'and nothing is charged');
}
console.log('v764 first placement: ok');
