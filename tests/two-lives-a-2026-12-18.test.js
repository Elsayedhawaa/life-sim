/* Two-lives playtest slice A (Germany + UAE, 2026-12-18): repeats and
   stale state, Embassy Visa Desk consistency, early passport renewal,
   hawala UI/action, driving licence expiry and renewal price.
   Every assertion is the whole sentence or exact figure the player sees. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const people = await import('../src/systems/peopleAutonomy.js');
const edu = await import('../src/systems/educationFunding.js');
const turn = await import('../src/ui/turnResult.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fresh = (country = 'deu', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1995, seed: 3, familyTier: 'middle', ...opts });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2025; S.month = 6; S.money.cash = 1000000;
  return S;
};

/* 1. One gig worked marks only that gig WORKED; the rest wait a month. */
{
  const S = fresh();
  const res = cls.takeSideOrStudentGig(S, 'parttime', 0);
  assert.equal(res.ok, true, res.msg);
  assert.equal(cls.evaluateGig(S, 'parttime', 0).workedThisGig, true, 'the gig worked is the one marked worked');
  assert.equal(cls.evaluateGig(S, 'parttime', 1).workedThisGig, false, 'the next gig was not worked');
  const html = views.renderWorkTabHtml(S, { workSub: 'gigs' });
  assert.equal((html.match(/>WORKED</g) || []).length, 1, 'exactly one gig card reads WORKED');
  assert.ok(strip(html).includes('One gig a month, already worked'), 'the other gigs say why they are closed, in a whole sentence');
}

/* 2. The same lease cannot be signed again after moving in. */
{
  const S = fresh();
  const { getHousingFor } = await import('../src/data/institutions.js');
  const home = getHousingFor('deu', 2025)[0];
  assert.equal(eco.rentHousingUnit(S, home.id).ok, true, 'first signing moves in');
  const cash0 = S.money.cash;
  const again = eco.rentHousingUnit(S, home.id);
  assert.equal(again.ok, false, 'second signing is refused');
  assert.equal(again.msg, `You already live in ${home.name} on this lease. Signing it again would charge a second deposit, so nothing was charged.`);
  assert.equal(S.money.cash, cash0, 'no second deposit left the account');
  const html = views.renderRealEstateTabHtml(S, {});
  assert.ok(strip(html).includes('YOU LIVE HERE'), 'the lease card reads YOU LIVE HERE');
  assert.ok(strip(html).includes('You live here'), 'the sign button is replaced by the lived-in state');
}

/* 3. A shop durable and a car already owned cannot be bought again. */
{
  const S = fresh();
  const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
  const buyable = SHOP_MEGA_CATALOG.find(i => {
    const r = cls.purchaseShopCatalogItem(fresh(), i.id, 'cash');
    return r.ok;
  });
  assert.ok(buyable, 'a shop item buys once');
  assert.equal(cls.purchaseShopCatalogItem(S, buyable.id, 'cash').ok, true, 'first purchase lands');
  const cash0 = S.money.cash;
  const again = cls.purchaseShopCatalogItem(S, buyable.id, 'cash');
  assert.equal(again.ok, false, 'second purchase of the same durable is refused');
  assert.equal(again.msg, `You already own the ${buyable.brand} ${buyable.name}. It is in your possessions, so nothing was charged.`);
  assert.equal(S.money.cash, cash0, 'the refused rebuy charged nothing');

  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'deu' };
  eco.setAutoInsuranceTier(S, 'tp');
  const car = { catalogId: 'test_car_1', name: 'Test Car', fullPrice: 10000, monthlyUpkeep: 100, class: 'economy', tier: 'economy' };
  assert.equal(eco.finalizeCarPurchase(S, car, {}).ok, true, 'first car buys');
  S.year = 2040; S.player.age = 45; /* the age-45 rebuy from the playtest */
  const carAgain = eco.finalizeCarPurchase(S, car, {});
  assert.equal(carAgain.ok, false, 'the same car at 45 is refused');
  assert.equal(carAgain.msg, 'You already own this car. It is in your garage, so nothing was charged.');
  assert.equal(S.cars.length, 1, 'still one car in the garage');
}

/* 4. Partner/friend asks close named, then stay away a year; a stale
      waiting request is neither shown nor answerable. */
{
  const S = fresh();
  const friend = Object.values(S.people).find(p => p.alive && p.id !== 'player' && p.role !== 'spouse' && p.age >= 18);
  assert.ok(friend, 'a friend exists to ask');
  const { personMind } = await import('../src/systems/personMind.js');
  const m = personMind(S, friend);
  m.pending = { kind: 'call', at: S.year * 12 + S.month - 9 }; /* weak18-D nine-month window */
  people.tickPeopleAutonomy(S);
  assert.equal(m.pending, null, 'the nine-month-old ask closed');
  assert.ok(S.journal[0].text.includes(`${friend.firstName}'s request waited 9 months without an answer, so it closed unsettled. They will not ask again for a year.`),
    'the closing is journalled by name, whole sentence');
  assert.ok(m.lastDecision >= S.year * 12 + S.month + 6, 'the next ask is at least a year after the closing');
  m.pending = { kind: 'call', at: S.year * 12 + S.month - 10 };
  const stale = people.answerPeopleDecision(S, friend.id, true);
  assert.equal(stale.ok, false, 'a stale request cannot be answered');
  assert.equal(stale.msg, `That request from ${friend.firstName} is no longer waiting. It closed without an answer.`); /* weak18-D wording */
}

/* 5. Gazette cash and date do not go stale under the player. */
{
  const S = fresh();
  S.pacing = 'monthly';
  const before = turn.snapshotTurn(S);
  S.money.cash -= 5000;
  const r = turn.buildTurnResult(S, before, 'month');
  const ui = { turnResult: r };
  S.money.cash = 123456; S.month = 9; /* player acts, month moves on */
  const html = strip(turn.renderTurnResultCardHtml(S, ui));
  assert.ok(html.includes('Cash on hand: 123,456 EUR'), 'cash on hand is today\'s figure, not the frozen one');
  assert.ok(html.includes('June 2025'), 'the paper is dated the month it reports');
  assert.ok(!html.includes('A decision is waiting at the top of this page.'), 'no waiting decision is claimed when none waits');
}

/* 6. School waiting list dies with its intake. */
{
  const S = fresh();
  const child = { id: 'kid1', firstName: 'Kid', alive: true, age: 10,
    schoolWaitingList: { tier: 'standard', joinedYear: 2024, joinedMonth: 11, intakeYear: 2025, intakeMonth: 'September' } };
  S.year = 2025; S.month = 8;
  assert.equal(edu.schoolWaitingListFor(S, child).monthsUntil, 1, 'waiting for the September intake, one month away');
  S.month = 10;
  assert.equal(edu.schoolWaitingListFor(S, child), null, 'after the intake month the waiting list is gone, not stale');
}

/* 7. Embassy Visa Desk exists and agrees with the travel gate:
      a UAE passport is visa-free for the UK, not for the USA. */
{
  const S = fresh('uae', { birthYear: 1998, seed: 4, familyTier: 'wealthy' });
  S.legal.passports = [{ country: 'uae', issuedYear: 2020, expiresYear: 2035 }];
  assert.equal(visa.visaFreeWithPassport(S, 'gbr'), true, 'UAE passport enters the UK visa-free');
  assert.equal(visa.visaFreeWithPassport(S, 'usa'), false, 'UAE passport does not enter the USA visa-free');
  assert.equal(visa.needsTouristVisaFor(S, 'usa').id, 'us_b1b2', 'the travel gate asks for the US visa');
  const html = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  assert.ok(strip(html).includes('Embassy Visa Desk: tourist and business visas'), 'the desk the travel block names is on the screen');
  const usCard = html.slice(html.indexOf('B1/B2') - 200, html.indexOf('B1/B2') + 2000);
  assert.ok(!usCard.includes('VISA-FREE'), 'the US card does not claim visa-free for a UAE passport');
}

/* 8. Early passport renewal extends from the current expiry. */
{
  const S = fresh();
  S.legal.passports = [{ country: 'deu', issuedYear: 2020, expiresYear: 2030 }];
  const q = visa.passportRenewalQuote(S);
  assert.equal(q.newExpiry, 2040, 'the quote states the extended expiry');
  const res = visa.renewPassport(S);
  assert.equal(res.ok, true, res.msg);
  assert.equal(S.legal.passports[0].expiresYear, 2040, 'validity added to the years already paid for');
  assert.ok(res.msg.startsWith('Passport renewed until 2040!'), 'the message states the new expiry whole');
}

/* 9. Hawala subtab has a working transfer in the UAE life. */
{
  const S = fresh('uae', { birthYear: 1998, seed: 4, familyTier: 'wealthy' });
  const remit = cls.remittanceChannelsFor(S);
  assert.equal(remit.show, true, 'the transfer card shows even with family at home');
  assert.ok(remit.channels.some(c => c.id === 'informal_hawala'), 'the hawala channel is offered');
  const html = views.renderFinanceTabHtml(S, { finSub: 'markets' });
  assert.ok(strip(html).includes('Hawala and money transfers'), 'the hawala heading is on the subtab');
  assert.ok(html.includes('data-action="send-remittance"'), 'a working Send button is rendered');
  const recipient = remit.recipient.parent;
  const before = Number(recipient.career?.savingsLocal) || 0;
  const cash0 = S.money.cash;
  const sent = cls.sendInternationalRemittance(S, 'exchange_house', 1000);
  assert.equal(sent.ok, true, sent.msg);
  assert.equal(sent.msg, 'Transfer delivered.');
  assert.equal(cash0 - S.money.cash, 1000, 'the sent amount left the cash');
  assert.ok((Number(recipient.career?.savingsLocal) || 0) > before, 'the recipient was credited');
}

/* 10. Licence renewal is a counter fee, and expiry has a named cost. */
{
  const S = fresh();
  const first = cls.drivingLicenceFee(S);
  assert.equal(first.fee, 1760, 'first licence bundle in Germany, 2025');
  S.drivingLicence = { valid: true, issuedYear: 2015, expiresYear: 2025, country: 'deu' };
  const renewal = cls.drivingLicenceFee(S);
  assert.equal(renewal.fee, 352, 'renewal is a fifth of the first bundle, not the bundle again');
  assert.equal(cls.drivingLicenceNextStep(S), 'Next step: renew the licence. It costs 352 EUR and puts the expiry ten years out.');
  const html = strip(views.renderLifestyleTabHtml(S, { lifeSub: 'cars' }));
  assert.ok(html.includes('Your licence expired in 2025. You cannot legally drive your own car until you renew it. Renewal is a counter fee, not the first licence bundle again.'),
    'the Cars screen states the expiry consequence whole');
}

/* 11. Passport repeat in the same year charges nothing; a second
       citizenship's booklet renews on its own button. */
{
  const S = fresh();
  S.legal.citizenships = ['deu', 'gbr'];
  S.legal.passports = [
    { country: 'deu', issuedYear: 2020, expiresYear: 2030 },
    { country: 'gbr', issuedYear: 2019, expiresYear: 2029 }];
  assert.equal(visa.renewPassport(S, 'deu').msg, 'Passport renewed until 2040! You paid the 133 EUR fee.');
  const cash0 = S.money.cash;
  const again = visa.renewPassport(S, 'deu');
  assert.equal(again.ok, false, 'second renewal the same year is refused');
  assert.equal(again.msg, 'Your German passport was already renewed in 2025 and runs to 2040. Renewing it again this year would only charge the fee twice, so nothing was charged.');
  assert.equal(S.money.cash, cash0, 'the refused repeat charged nothing');
  assert.equal(S.legal.passports[0].expiresYear, 2040, 'validity did not stack again');
  assert.equal(visa.renewPassport(S, 'gbr').msg, 'Passport renewed until 2039! You paid the 135 EUR fee.', 'the second passport renews separately');
  const html = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  assert.ok(html.includes('data-action="renew-passport" data-country="deu" disabled'), 'the renewed booklet button is disabled');
  assert.ok(html.includes('data-action="renew-passport" data-country="gbr" disabled'), 'the second booklet has its own button');
}

/* 12. Embassy desk covers every destination, including visit-only
       countries, and a stamped generic foil opens the travel gate. */
{
  const S = fresh('egy');
  S.money.savings = 1000000;
  S.legal.passports = [{ country: 'egy', issuedYear: 2020, expiresYear: 2030 }];
  assert.equal(visa.needsTouristVisaFor(S, 'uae').id, 'visit_uae', 'an Egyptian needs a UAE visit visa');
  assert.equal(visa.needsTouristVisaFor(S, 'qat').regionLabel, 'Qatar Visit Visa', 'a visit-only destination has a named desk, not a throw');
  const applied = visa.applyConsularTouristVisa(S, 'visit_uae');
  assert.equal(applied.ok, true, applied.msg);
  assert.ok(S.legal.pendingVisaApplications.some(a => a.key === 'tourist_visit_uae'), 'the generic application is lodged');
  const html = views.renderWorldTabHtml(S, { worldSub: 'passports' });
  assert.ok(html.includes('data-id="visit_uae"'), 'the UAE desk button is rendered');
  assert.ok(strip(html).includes('United Arab Emirates Visit Visa'), 'the UAE desk is named on the screen');
  assert.ok(html.includes('data-action="withdraw-visa" data-key="tourist_visit_uae"'), 'the waiting application can be withdrawn');
  assert.equal(visa.withdrawVisaApplication(S, 'tourist_visit_uae').msg,
    'Withdrew the United Arab Emirates Visit Visa application. The fee already paid is not returned.');
  assert.equal(S.legal.pendingVisaApplications.length, 0, 'the withdrawn application is gone');
  S.legal.touristVisas = [{ id: 'visit_uae', issuedYear: 2025, expiresYear: 2026 }];
  assert.equal(visa.needsTouristVisaFor(S, 'uae'), null, 'a stamped generic foil satisfies the travel gate');
  /* Visa-free screen and travel gate agree for every desk. */
  for (const c of ['egy', 'uae', 'deu', 'usa', 'gbr', 'sau']) {
    const T = fresh(c);
    T.legal.citizenships = [c];
    T.legal.passports = [{ country: c, issuedYear: 2020, expiresYear: 2035 }];
    for (const spec of visa.embassyDeskSpecs(T)) {
      if (visa.visaFreeForSpec(T, spec) && spec.covers[0] !== c)
        assert.ok(spec.covers.some(x => visa.needsTouristVisaFor(T, x) === null),
          `${c} visa-free claim for ${spec.id} agrees with the travel gate`);
    }
  }
}

/* 13. Premium/golden, Chancenkarte, sponsor transfer and permit renewal
       all have a working button on the screen that names them. */
{
  const S = fresh('egy');
  const global = views.renderWorldTabHtml(S, { worldSub: 'global' });
  assert.ok(global.includes('data-action="apply-premium-res" data-dest="sau" data-tier="permanent"'), 'Saudi premium apply button exists');
  assert.ok(global.includes('data-action="apply-premium-res" data-dest="uae" data-tier="permanent"'), 'UAE golden apply button exists');
  assert.ok(global.includes('data-action="apply-chancenkarte"'), 'Chancenkarte apply button exists');
  assert.ok(strip(global).includes('Germany Chancenkarte (Opportunity Card)'), 'the Chancenkarte route is named whole');

  const G = fresh('uae', { birthYear: 1998, seed: 4, familyTier: 'wealthy' });
  G.legal.residency = { kind: 'gulf_iqama', permitName: 'Work Iqama', sponsorName: 'Old Co', sponsorArchetype: 'fair', expiresYear: 2025, expiresMonth: 7, country: 'uae' };
  G.career.employed = true; G.career.job = { employer: 'Old Co', monthsInRole: 24 };
  const gulf = views.renderWorldTabHtml(G, { worldSub: 'gulf' });
  assert.ok(gulf.includes('id="sponsor-transfer-employer"'), 'the new employer can be named');
  assert.ok(gulf.includes('data-action="sponsor-transfer"'), 'the sponsor transfer button exists');
  const pass = views.renderWorldTabHtml(G, { worldSub: 'passports' });
  assert.equal(visa.requestSponsorTransfer(G, 'New Co').msg, 'Your sponsor is now New Co.');
  assert.ok(pass.includes('data-action="renew-permit"'), 'the open permit renewal has a button');
  assert.ok(strip(pass).includes('Renew Work Iqama'), 'the permit renewal button names the permit');
}

/* 14. Hawala: choose the recipient, choose the amount, see what arrives. */
{
  const S = fresh('uae', { birthYear: 1998, seed: 4, familyTier: 'wealthy' });
  const recs = cls.remittanceRecipients(S);
  assert.ok(recs.length >= 2, 'more than one recipient is on the record');
  const target = recs[recs.length - 1];
  const q = cls.remittanceQuote(S, 'exchange_house', 777, target.parent.id);
  assert.equal(q.ok, true, q.msg);
  assert.equal(q.recipientId, target.parent.id, 'the chosen recipient is quoted');
  assert.equal(q.amount, 777, 'the custom amount is quoted');
  const before = Number(target.parent.career?.savingsLocal) || 0;
  const sent = cls.sendInternationalRemittance(S, 'exchange_house', 777, target.parent.id);
  assert.equal(sent.ok, true, sent.msg);
  assert.equal((Number(target.parent.career?.savingsLocal) || 0) - before, q.received, 'the quoted received amount is what arrived');
  const html = views.renderFinanceTabHtml(S, { finSub: 'markets' });
  assert.ok(html.includes('id="remit-recipient"'), 'the recipient picker is rendered');
  assert.ok(html.includes('id="remit-amount"'), 'the custom amount input is rendered');
  assert.ok(strip(html).includes('receives'), 'what the recipient receives is quoted on the card');
}

/* 15. A trip plan can be cancelled, then planned again. */
{
  const S = fresh();
  assert.equal(cls.planTrip(S, 'france').ok, true, 'the trip plans');
  const plan = S.tripPlans.find(p => p.status === 'planned');
  assert.ok(views.renderTicketWalletHtml(S).includes('data-action="cancel-trip"'), 'the ticket wallet has a cancel button');
  assert.equal(cls.cancelTripPlan(S, plan.id).msg,
    `Cancelled the planned trip to ${plan.name}. No money had been paid, so nothing was refunded.`);
  assert.equal(plan.status, 'cancelled', 'the plan is cancelled, not deleted');
  assert.equal(cls.planTrip(S, 'france').ok, true, 'the same destination can be planned again');
}

/* 16. Absent people, card loops, templates, name churn. */
{
  const S = fresh();
  const { queueScene } = await import('../src/core/schema.js');
  const dead = Object.values(S.people).find(p => p.alive && p.id !== 'player' && p.role !== 'spouse');
  dead.alive = false;
  dead.mind = { pending: { kind: 'call', at: S.year * 12 + S.month } };
  people.tickPeopleAutonomy(S);
  assert.equal(dead.mind.pending, null, 'a dead person holds no waiting request');

  S.activeScene = { key: 'x', title: 'Same card', choices: [{ label: 'Answer' }] };
  S.sceneQueue = []; S.scenePresentations = {};
  assert.equal(queueScene(S, { key: 'y', title: 'Same card', text: 'Refused duplicate 123', choices: [{ label: 'Answer' }] }), false, 'the duplicate card is refused');
  S.activeScene = null;
  assert.equal(queueScene(S, { key: 'z', title: 'Other card', text: 'A different situation', choices: [{ label: 'Answer' }] }), true, 'the next card queues');
  assert.deepEqual(S.scenePresentations, { 'Other card|A different situation': 1 },
    'only the queued card counts as presented, not the refused one');

  const { buildCommuteScene } = await import('../src/systems/commute.js');
  const U = fresh('uae', { birthYear: 1998, seed: 4, familyTier: 'wealthy' });
  U.housing.settlement = 'nowhere_land'; U.city = 'Dubai';
  assert.ok(buildCommuteScene(U).text.startsWith('You live in Dubai; the job is not next door.'),
    'an unknown settlement still names where you live, never undefined');

  const { tenantCandidateList } = await import('../src/systems/propertyLandlord.js');
  const prop = { id: 'prop_test', name: 'Test Flat', country: 'uae', city: 'Dubai' };
  for (const cand of tenantCandidateList(U, prop))
    assert.notEqual(cand.familyName, U.player.familyName, 'a tenant never carries the player surname');
}


console.log('ok two-lives-a');
