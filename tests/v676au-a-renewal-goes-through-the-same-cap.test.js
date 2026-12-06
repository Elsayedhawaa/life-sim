/* A renewal is a new tenancy, so the 40% line applies to it, and it applies in the writer both routes call. The card used
   to offer "Renew, same rent" for a rent the tenant could not carry while the scene offered "the most they can carry":
   one rule, two routes, and the card route signed the lease without asking. A tenant with no pay renews nothing. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { renewLease, normalizeLandlordState, tenancyOverLine } = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { formatMoney } = await import('../src/data/countries.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* Luke Walker: 17,624 EGP rent against 7,725 EGP of pay. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_275');
  const t = normalizeLandlordState(S, prop).tenant;
  const over = tenancyOverLine(S, prop, t);
  assert.ok(over.over, 'the fixture tenant is over the line: ' + over.sharePct + '%');
  const card = strip(renderLandlordSectionHtml(S));
  assert.ok(!/Renew, same rent \(17,624 EGP\/mo\)/.test(card), 'the card does not offer a rent he cannot carry: ' + card.slice(0, 800));
  assert.ok(card.includes(`Renew at ${formatMoney(over.maxRentLocal, S.country)}/mo, the most Luke Walker can carry`), 'it offers the capped figure: ' + card.slice(0, 800));
  assert.ok(/Their pay does not carry 17,624 EGP\/mo/.test(card), 'and says why');
  const r = renewLease(S, prop.id, 'same');
  assert.equal(r.ok, false, 'the writer refuses the same-rent renewal too, so no route can sign it');
  /* v676cj - the rule is said in one sentence on both paths, so the pin follows the sentence, not the route */
  assert.match(r.msg, /Luke Walker earns 7,725 EGP a month: 17,624 EGP rent is more than 40% of that\./, r.msg);
  assert.equal(normalizeLandlordState(S, prop).lease.monthsLeft <= 0, true, 'and the lease is still waiting for an answer');
}

/* Sophie Turner: out of work, so no pay at all. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const t = normalizeLandlordState(S, prop).tenant;
  assert.equal(t.jobLost, true, 'the fixture tenant is out of work');
  const card = strip(renderLandlordSectionHtml(S));
  assert.ok(!/data-action="landlord-renew"[^>]*data-mode="same"/.test(renderLandlordSectionHtml(S)), 'no same-rent renewal button');
  assert.ok(/No pay to renew on: give them three months to find work, or end the tenancy\./.test(card), 'the card says what the no-pay path is: ' + card.slice(0, 800));
  const r = renewLease(S, prop.id, 'same');
  assert.equal(r.ok, false, 'a tenant with no pay does not renew');
  assert.match(r.msg, /has no pay, so this lease cannot be renewed at a rent/, r.msg);
  const raised = renewLease(S, prop.id, 'raise', 5);
  assert.equal(raised.ok, false, 'and a raise is refused the same way');
}

/* A tenancy inside the line keeps the plain renewal. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_1751');
  const L = normalizeLandlordState(S, prop);
  L.tenant.monthsHere = 12;
  S.people[L.tenant.personId].career.monthlyIncomeNative = 90000; /* comfortably over the 9,250 rent */
  L.lease.monthsLeft = 0; L.lease.renewalOffered = true;
  const card = strip(renderLandlordSectionHtml(S));
  assert.ok(/Renew, same rent \(9,250 EGP\/mo\)/.test(card), 'a rent the pay carries keeps the plain button: ' + card.slice(0, 800));
  const r = renewLease(S, prop.id, 'same');
  assert.equal(r.ok, true, 'and the writer signs it: ' + JSON.stringify(r));
  assert.equal(normalizeLandlordState(S, prop).lease.monthsLeft, 12, 'for another twelve months');
}
console.log('PASS v676au-a-renewal-goes-through-the-same-cap');
