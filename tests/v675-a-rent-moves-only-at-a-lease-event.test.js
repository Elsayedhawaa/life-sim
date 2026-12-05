// v675: a rent moves at a lease event and nowhere else, and the card says which event it was.
// The ruling: a signed fixed-term lease does not re-price mid-term for any reason - not a review nobody asked for, not a
// market row that moved under it, not a correction to a figure. A rent can change only when the term has run out, and the
// two things that can bring a new rent there are a renewal and a correction, each named on the card.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  listCommercialPremises, rentBusinessPremises, tickBusinessPremisesMonth,
  rentReviewDue, reviewBusinessRent, acceptBusinessRentReview, declineBusinessRentReview,
  renewalRentFor, renderBusinessPremisesSection
} from '../src/systems/businessPremises.js';

function shopIn(country, city, year) {
  const S = createNewLifeState({ country, seed: 675 });
  ensureExtendedState(S);
  S.year = year; S.month = 4;
  S.money.cash = 10_000_000;
  const biz = { id: 'biz_renewal', name: 'Renewal Test Shop', country, figuresCurrency: country, city, staff: [] };
  S.career.businesses = [biz];
  S.career.business = biz;
  const unit = listCommercialPremises(S, city, country, country, biz, null).find(u => u.unitId === 'comm_shop');
  assert.ok(unit, `${city}: the desk must offer a small shop`);
  const signed = rentBusinessPremises(S, biz, unit.unitId);
  assert.equal(signed.ok, true, signed.msg);
  return { S, biz, unit };
}

// 1. MID-TERM NOTHING MOVES, HOWEVER LONG THE TERM HAS LEFT.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  const signedRent = biz.premises.monthlyRentLocal;
  assert.ok(signedRent > 0);
  assert.equal(biz.premises.leaseMonthsLeft, 12, 'a new lease runs a 12-month term');
  for (let i = 0; i < 11; i++) tickBusinessPremisesMonth(S, biz);
  assert.equal(biz.premises.leaseMonthsLeft, 1);
  assert.equal(rentReviewDue(S, biz), false, 'a lease inside its term is never up for review');
  const refused = reviewBusinessRent(S, biz);
  assert.equal(refused.ok, false, 'and the desk refuses to propose a new rent');
  assert.match(refused.msg, /term to run/, 'and says why');
  assert.equal(biz.premises.monthlyRentLocal, signedRent, 'the rent charged is still the rent signed');
}

// 2. AT THE END OF THE TERM THE RENT IS QUOTED, NOT INVENTED, AND NOT CHARGED UNTIL ACCEPTED.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  const signedRent = biz.premises.monthlyRentLocal;
  for (let i = 0; i < 12; i++) tickBusinessPremisesMonth(S, biz);
  assert.equal(biz.premises.leaseMonthsLeft, 0, 'the term has run out');
  assert.equal(rentReviewDue(S, biz), true, 'and only now is the lease up for renewal');
  const quoted = renewalRentFor(S, biz);
  assert.ok(quoted > 0, 'the renewal is quoted from the desk');
  const proposal = reviewBusinessRent(S, biz);
  assert.equal(proposal.ok, true, proposal.msg);
  assert.equal(biz.premises.pendingReview.cause, 'renewal', 'the event is a renewal');
  assert.equal(biz.premises.pendingReview.newRentLocal, quoted, 'at the desk quote for the same unit');
  assert.equal(biz.premises.monthlyRentLocal, signedRent, 'nothing is charged until it is accepted');
  assert.equal(acceptBusinessRentReview(S, biz).ok, true);
  assert.equal(biz.premises.monthlyRentLocal, quoted, 'the rent charged from now is the rent shown');
  assert.equal(biz.premises.leaseMonthsLeft, 12, 'and a new term starts');
  assert.equal(biz.premises.lastRentEvent.cause, 'renewal');
  assert.equal(biz.premises.lastRentEvent.fromLocal, signedRent);
  assert.equal(biz.premises.lastRentEvent.toLocal, quoted);
  assert.equal(rentReviewDue(S, biz), false, 'and the new term is not up for review the moment it starts');
}

// 3. A CORRECTION WAITS FOR THE EVENT AND DOES NOT TOUCH A LIVE LEASE.
{
  const { S, biz } = shopIn('gbr', 'Edinburgh', 1998);
  const signedRent = biz.premises.monthlyRentLocal;
  const corrected = signedRent + 77;
  biz.premises.rentCorrection = { newRentLocal: corrected, note: 'a figure under this lease was re-measured' };
  biz.premises.leaseMonthsLeft = 6;
  tickBusinessPremisesMonth(S, biz);
  assert.equal(rentReviewDue(S, biz), false, 'a correction does not move a lease that is still running');
  assert.equal(biz.premises.monthlyRentLocal, signedRent, 'the live rent is untouched');
  biz.premises.leaseMonthsLeft = 0;
  assert.equal(rentReviewDue(S, biz), true);
  assert.equal(reviewBusinessRent(S, biz).ok, true);
  assert.equal(biz.premises.pendingReview.cause, 'correction', 'the event is a correction, and the card says so');
  assert.equal(biz.premises.pendingReview.newRentLocal, corrected);
  assert.equal(biz.premises.monthlyRentLocal, signedRent, 'still nothing charged until accepted');
  assert.equal(acceptBusinessRentReview(S, biz).ok, true);
  assert.equal(biz.premises.monthlyRentLocal, corrected);
  assert.equal(biz.premises.lastRentEvent.cause, 'correction');
  assert.equal(biz.premises.rentCorrection, null, 'and the correction is spent, not left to land twice');
}

// 4. DECLINING KEEPS THE RENT IT WAS SIGNED AT, AND THE RENEWAL COMES BACK.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  const signedRent = biz.premises.monthlyRentLocal;
  biz.premises.leaseMonthsLeft = 0;
  reviewBusinessRent(S, biz);
  assert.equal(declineBusinessRentReview(S, biz).ok, true);
  assert.equal(biz.premises.monthlyRentLocal, signedRent, 'declining does not change the rent');
  assert.equal(biz.premises.leaseMonthsLeft, 3, 'it stands for 3 more months');
  assert.equal(biz.premises.pendingReview, null);
  assert.equal(rentReviewDue(S, biz), false, 'and is not up for review again until those months pass');
}

// 5. THE CARD SAYS WHICH EVENT IT WAS, AND THAT NOTHING MOVES BETWEEN THEM.
{
  const { S, biz } = shopIn('gbr', 'Manchester', 1998);
  biz.premises.leaseMonthsLeft = 0;
  reviewBusinessRent(S, biz);
  acceptBusinessRentReview(S, biz);
  const html = renderBusinessPremisesSection(S, biz);
  assert.match(html, /Rent last moved at the renewal/, 'the card names the event that moved the rent');
  assert.match(html, /Nothing moves between renewals/, 'and says the rent does not drift between events');
  assert.match(html, /Renew the lease|Rent last moved/, 'the card offers the next renewal rather than a review');
}
