/* v676ci - THE RENEWAL SENTENCE OFFERS ONLY WHAT THE BUTTONS CAN DO. The block opened "The 12-month lease is up: renew, raise
   the rent or sell with the tenant in place" for every tenant, and for a tenant whose pay does not carry the rent the card
   below offered none of the first two. The play tester's out-of-work tenant was told to renew or raise by the sentence and
   handed one button that sells. The options are read once now, and the sentence and the buttons are written from that read. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { normalizeLandlordState } = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* Luke: the rent is 2.3 times his pay, so the only renewal the card offers is the capped one. */
{
  const S = openSave();
  const card = strip(renderLandlordSectionHtml(S));
  const i = card.indexOf('Notting Hill Garden Flat');
  const block = card.slice(i, i + 1200);
  assert.ok(/The 12-month lease is up: renew at the most their pay can carry, sell with the tenant in place, or they leave and the home is empty\./.test(block), 'the sentence names the capped renewal: ' + block);
  assert.ok(!/lease is up: renew, raise the rent/.test(block), 'and does not offer a plain renew or a raise he cannot carry');
  assert.ok(/Renew at 3,088 EGP\/mo, the most Luke Walker can carry/.test(card), 'the button under it is the same capped renewal');
}

/* Sophie: out of work, so there is no renewal at any rent, and the sentence must not offer one. */
{
  const S = openSave();
  const card = strip(renderLandlordSectionHtml(S));
  const i = card.indexOf('New Town Georgian Terrace');
  const block = card.slice(i, i + 1200);
  assert.ok(/The 12-month lease is up: sell with the tenant in place, or let them go at the lease end\./.test(block), 'the sentence names the two ways out she has: ' + block);
  assert.ok(!/lease is up: renew/.test(block), 'and offers her no renewal in words');
  assert.ok(!/data-action="landlord-renew"[^>]*data-mode="same"/.test(renderLandlordSectionHtml(S)), 'nor in a button');
}

/* A tenancy the pay carries keeps the plain sentence and the plain buttons. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_1751');
  const L = normalizeLandlordState(S, prop);
  L.tenant.monthsHere = 12;
  S.people[L.tenant.personId].career.monthlyIncomeLocal = 90000; /* over the 9,250 rent */
  L.lease.monthsLeft = 0; L.lease.renewalOffered = true;
  const card = strip(renderLandlordSectionHtml(S));
  assert.ok(/The 12-month lease is up: renew, raise the rent or sell with the tenant in place, or they leave and the home is empty\./.test(card), 'the plain sentence survives where it is true: ' + card.slice(0, 600));
  assert.ok(/Renew, same rent \(9,250 EGP\/mo\)/.test(card), 'with its button');
}
console.log('ok v676ci the renewal sentence offers what the card can do');
