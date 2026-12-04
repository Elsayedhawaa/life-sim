import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ALL_VACATIONS } from '../src/data/megaCareerEduMedical.js';
import { vacationFor, planTrip, remittanceChannelsFor, remittanceQuote } from '../src/systems/completeLifeSystems.js';
import { evaluateProgress } from '../src/systems/progressEngine.js';
import * as v from '../src/ui/views.js';

/* v2.42 — country-blind sweep: vacation destination countries, the
   hardcoded-Egypt "Visit Family" trip, remittance corridors, gold karat
   labels, and the pilgrimage card's religion gating. */

function life(country, homeCountry = country) {
  const S = createNewLifeState({ country, seed: 60322 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 30;
  S.homeCountry = homeCountry;
  S.money.cash = 50_000;
  return S;
}

/* 1 — destination country codes point at the real country. */
{
  const byId = Object.fromEntries(ALL_VACATIONS.map(x => [x.id, x]));
  assert.equal(byId.zermatt_alps.country, 'che', 'Zermatt is in Switzerland');
  assert.equal(byId.zanzibar_spice.country, 'tza', 'Zanzibar is in Tanzania');
  assert.equal(byId.vac_exp_18.country, 'esp', 'Granada is in Spain');
  assert.equal(byId.iceland.country, 'isl', 'Iceland is not Norway');
  assert.equal(byId.salalah_khareef.country, 'omn', 'Salalah is in Oman');
  assert.equal(byId.home.name, 'Visit Family (Home)', 'home trip name is not the broken legacy label');
}

/* 2 — the Visit Family trip goes to the player's own home country. */
{
  const S = life('usa', 'deu');
  const home = vacationFor(S, ALL_VACATIONS.find(x => x.id === 'home'));
  assert.equal(home.country, 'deu', 'a German-American visits family in Germany');
  const r = planTrip(S, 'home');
  assert.ok(r.ok, `planTrip home: ${r.msg}`);
  const plan = S.tripPlans.find(p => p.destId === 'home');
  assert.equal(plan.country, 'deu', 'plan records the real destination country');
}

/* 3 — travel bookkeeping credits the home country, not Egypt. */
{
  const S = life('usa', 'deu');
  S.ledger = [{ id: 'l1', label: 'Trip: Visit Family (Home)', delta: -1000 }];
  evaluateProgress(S);
  assert.ok(S.progress._visitedHomeWhileAbroad, 'visiting family while abroad counts as a home visit');
  assert.ok(!S.progress._visitedCountries.includes('egy'), 'Egypt is not credited for a German home visit');
}

/* 4 — remittance: card hidden when parents live in the player's country;
   Egypt-only channels restricted to Egypt-bound transfers. */
{
  const S = life('usa', 'usa');
  S.people[S.relations.motherId].residenceCountry = 'usa';
  assert.equal(remittanceChannelsFor(S).show, false, 'no international panel for same-country parents');

  const toEgypt = life('usa', 'usa');
  toEgypt.people[toEgypt.relations.motherId].residenceCountry = 'egy';
  toEgypt.people[toEgypt.relations.fatherId].alive = false;
  const eg = remittanceChannelsFor(toEgypt);
  assert.equal(eg.show, true);
  assert.ok(eg.channels.some(c => c.id === 'instapay_official'), 'InstaPay serves Egypt-bound');
  assert.ok(eg.channels.some(c => c.id === 'informal_hawala'), 'hawala serves Egypt-bound');

  const toGermany = life('usa', 'usa');
  toGermany.people[toGermany.relations.motherId].residenceCountry = 'deu';
  toGermany.people[toGermany.relations.fatherId].alive = false;
  const de = remittanceChannelsFor(toGermany);
  assert.equal(de.show, true, 'parents abroad still get the panel');
  assert.ok(!de.channels.some(c => c.id === 'instapay_official'), 'InstaPay is Egypt-bound only');
  assert.ok(!de.channels.some(c => c.id === 'informal_hawala'), 'no parallel-FX hawala to Germany');
  assert.ok(de.channels.some(c => c.id === 'swift_wire'), 'SWIFT is universal');
  assert.equal(de.channels.find(c => c.id === 'exchange_house').label, 'Licensed Exchange House / Western Union');
  const q = remittanceQuote(toGermany, 'instapay_official', 1000);
  assert.equal(q.ok, false, 'quote refuses an Egypt-only channel on a Germany corridor');
}

/* 5 — gold vault label: 21K only where 21K is the local standard. */
{
  const egy = life('egy'); egy.money.goldGrams21k = 12;
  const hEgy = v.renderFinanceTabHtml(egy, { finSub: 'markets' });
  assert.ok(hEgy.includes('21K gold held'), 'Egypt sees 21K');
  const usa = life('usa'); usa.money.goldGrams21k = 12;
  const hUsa = v.renderFinanceTabHtml(usa, { finSub: 'markets' });
  assert.ok(hUsa.includes('of gold held'), 'USA sees plain gold');
  assert.ok(!hUsa.includes('of 21K gold held'), 'USA does not see the 21K label');
}

/* 6 — pilgrimage card is Muslim-only; vacations show for everyone. */
{
  const muslim = life('sau'); muslim.player.religion = 'muslim';
  const hM = v.renderLifestyleTabHtml(muslim, { lifeSub: 'travel' });
  assert.ok(hM.includes('Nusuk Hajj'), 'Muslim player sees the pilgrimage card');
  const chr = life('usa'); chr.player.religion = 'christian';
  const hC = v.renderLifestyleTabHtml(chr, { lifeSub: 'travel' });
  assert.ok(!hC.includes('Nusuk Hajj'), 'non-Muslim player does not see the pilgrimage card');
  assert.ok(hC.includes('Domestic & World Vacations'), 'vacations still render');
  /* The labels were cut plainer (content 0010): the Muslim tab reads "Trips & pilgrimage"
     and the non-Muslim tab reads "Trips". The block's intent survives, which is that the
     pilgrimage is named only for a Muslim life, so the assertions follow the new wording. */
  assert.ok(hM.includes('Trips &amp; pilgrimage'), 'Muslim subtab label names the pilgrimage');
  assert.ok(!/Trips &amp; pilgrimage/.test(hC), 'non-Muslim subtab label stays neutral');
  assert.ok(!hC.includes('pilgrimage'), 'non-Muslim subtab label does not name the pilgrimage');
  /* domestic-first: a German life sees German destinations before Egypt's */
  const hDeu = v.renderLifestyleTabHtml(life('deu'), { lifeSub: 'travel' });
  const iDeu = hDeu.search(/Bavaria|Black Forest|Berlin|Germany/i);
  const iEgy = hDeu.search(/Sharm El Sheikh|North Coast \(Sahel\)/i);
  assert.ok(iDeu > -1, 'German destinations render for a German life');
  assert.ok(iEgy === -1 || iDeu < iEgy, 'domestic destinations lead the list');
}

/* 6b — ledger copy uses the local currency unit, not "pound" everywhere. */
{
  const deu = life('deu');
  /* The heading is plain "Transaction History" now (audit copy, 0002): the card no longer
     explains itself in the title. The currency word this block exists to check still has to
     appear in the same card, and it does, in the empty-state line that names what will be
     listed. So the assertion follows the sentence that carries the unit, not the heading. */
  const h = v.renderFinanceTabHtml(deu, { finSub: 'cashflow' });
  assert.ok(h.includes('every euro you earn or spend'), 'Germany reads euros');
  assert.ok(!h.includes('every pound you earn or spend'), 'no GBP flavor outside pound currencies');
  assert.ok(h.includes('Transaction History'), 'the ledger card is still titled plainly');
  const egy = life('egy');
  assert.ok(v.renderFinanceTabHtml(egy, { finSub: 'cashflow' }).includes('every pound you earn or spend'), 'Egypt keeps the pound flavor');
}

/* 7 — remittance panel render: hidden at home, titled to the corridor abroad. */
{
  const S = life('usa', 'usa');
  S.people[S.relations.motherId].residenceCountry = 'usa';
  const h = v.renderFinanceTabHtml(S, { finSub: 'markets' });
  assert.ok(!h.includes('International Remittance'), 'no remittance card for same-country parents');
  const abroad = life('usa', 'usa');
  abroad.people[abroad.relations.motherId].residenceCountry = 'deu';
  abroad.people[abroad.relations.fatherId].alive = false;
  const h2 = v.renderFinanceTabHtml(abroad, { finSub: 'markets' });
  assert.ok(h2.includes('International Remittance'), 'panel appears when a parent lives abroad');
  assert.ok(h2.includes('Germany'), 'the panel names the destination country');
  assert.ok(!h2.includes('Hawala Broker'), 'no hawala row on the Germany corridor');
}

/* 8 — "Home in Egypt" achievement only fires for Egyptian-home lives. */
{
  const foreignBuyer = life('usa', 'bra');
  foreignBuyer.housing.properties = [{ id: 'px', country: 'egy', name: 'Cairo flat' }];
  evaluateProgress(foreignBuyer);
  const earned = (foreignBuyer.progress.achievements || []).map(a => a.id || a);
  assert.ok(!earned.includes('bought_apartment_egy'), 'a Brazilian-home player buying in Egypt does not earn Home in Egypt');
  const egyptian = life('sau', 'egy');
  egyptian.housing.properties = [{ id: 'py', country: 'egy', name: 'Cairo flat' }];
  evaluateProgress(egyptian);
  const earned2 = (egyptian.progress.achievements || []).map(a => a.id || a);
  assert.ok(earned2.includes('bought_apartment_egy'), 'an Egyptian abroad buying back home earns it');
}

console.log('v2.42 country-blind sweep tests pass');
