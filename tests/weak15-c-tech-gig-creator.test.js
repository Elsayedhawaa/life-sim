/* Weak15-C: technology / internet / social-media / fame / gig economy.
   Era leaks, farming, naive income and quote-not-equal-charge, pinned
   with whole sentences where a sentence is the contract. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const { V1_PARTTIME_JOBS, V1_CASH_JOBS } = await import('../src/data/megaCareerEduMedical.js');
const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const { gigShownLabel } = await import('../src/ui/jobCards.js');
const { EVENTS_EVERYDAY_FAMILY } = await import('../src/data/eventsEverydayFamily.js');

function life(country = 'egy', year = 2026, age = 30) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.money.cash = 1000000;
  S.player.vitals.smarts = 90; S.player.vitals.looks = 80;
  if (S.skills) S.skills.creativity = 80;
  return S;
}
const pt = (S, id) => cls.evaluateGig(S, 'parttime', V1_PARTTIME_JOBS.findIndex(j => j.id === id));
const cash = (S, id) => cls.evaluateGig(S, 'cash', V1_CASH_JOBS.findIndex(j => j.id === id));

/* 1. Cash pay follows risk and the day rate, not one flat cap. */
{
  const S = life();
  const dealer = cash(S, 'card_dealer'), washer = cash(S, 'carwash'), sweat = cash(S, 'sweatshop');
  assert.ok(dealer.pay > washer.pay * 2,
    `the riskiest cash work pays more than the safest: dealer ${dealer.pay} vs car wash ${washer.pay}`);
  assert.ok(sweat.pay < washer.pay, 'the lowest day rate in the data is the lowest cash pay');
  const pays = new Set(V1_CASH_JOBS.map((g, i) => cls.evaluateGig(S, 'cash', i).pay));
  assert.ok(pays.size >= 8, `cash gigs do not all pay one figure (${pays.size} distinct pays)`);
}

/* 2. Expenses are charged: the quoted pay is net, gross and the amount
      taken off are named, and the booked pending pay is the net. */
{
  const S = life();
  S.cars = [{ id: 'car1', name: 'Test car' }];
  const ev = pt(S, 'uber');
  assert.ok(ev.expenses > 0, 'a car gig carries fuel and wear');
  assert.equal(ev.pay, ev.grossPay - ev.expenses, 'quoted pay is gross less expenses');
  assert.ok(ev.risks.some(r => r.includes('already taken off the figure shown')),
    'the risk line says the expense is already off the figure shown');
  const bike = pt(S, 'delivery');
  assert.equal(bike.expenses, Math.round(bike.grossPay * 0.10), 'a bicycle gig carries the smaller modelled share');
}

/* 3. App work arrives in each country in its own year, and the shown
      name follows the year as well as the country. */
{
  const cairo2010 = life('egy', 2010);
  assert.equal(pt(cairo2010, 'uber').available, false);
  assert.equal(pt(cairo2010, 'uber').lockReason,
    'Ride-hailing apps had not launched in Egypt yet in 2010 (from 2014)');
  assert.equal(gigShownLabel(cairo2010, 'Uber / Careem driver'), 'Ride-hailing driver',
    'a 2010 Cairo card does not print a company from the future');
  assert.equal(gigShownLabel(life('egy', 2026), 'Uber / Careem driver'), 'Uber / Careem driver');
  assert.equal(gigShownLabel(life('usa', 2026), 'Delivery rider (Talabat)'), 'Delivery rider (DoorDash)');
  assert.equal(gigShownLabel(life('usa', 2005), 'Delivery rider (Talabat)'), 'Delivery rider',
    'before the app, the work is named, not the company');
  assert.equal(pt(life('usa', 2005), 'delivery').payer, 'A restaurant or shop in New York, paid per delivery');
  assert.equal(pt(life('egy', 2026), 'delivery').payer, 'A food delivery app, paid per delivery');
  assert.equal(pt(life('egy', 2026), 'uber').payer, 'Riders who book through the app, paid per trip');
  assert.equal(pt(life('egy', 2026), 'content').payer,
    'Brands and channels that hire you to make posts and videos, paid per job');
}

/* 4. The tools of the work are real requirements, and the shops sell
      them: no gig is locked by a thing that cannot be bought. */
{
  const S = life();
  assert.equal(pt(S, 'delivery').lockReason,
    'Needs your own bicycle or scooter. You own none; both are sold in Shopping');
  for (const id of ['sh_bike_1', 'sh_scooter_1', 'sh_cam_1', 'sh_cam_2'])
    assert.ok(SHOP_MEGA_CATALOG.some(i => i.id === id), `${id} is on the shop shelf`);
  S.inventory.push({ id: 'inv_bike', catalogId: 'sh_bike_1', name: 'Home basics Bicycle, city frame', category: 'transport' });
  assert.equal(pt(S, 'delivery').available, true, 'owning the bicycle opens the delivery gig');
  assert.equal(pt(S, 'photographer_pt').lockReason,
    'Needs your own camera. You own none; cameras are sold in Shopping');
  S.inventory.push({ id: 'inv_cam', catalogId: 'sh_cam_2', name: 'Home basics Digital camera', category: 'electronics' });
  assert.equal(pt(S, 'photographer_pt').available, true, 'owning a camera opens the photographer gig');
  assert.equal(pt(S, 'content').lockReason,
    'Needs your own computer or smartphone to work on. You own none; both are sold in Shopping');
  S.inventory.push({ id: 'inv_lap', catalogId: 'sh_x', name: 'Test Laptop', category: 'laptop' });
  assert.equal(pt(S, 'content').available, true, 'owning a laptop opens the content gig');
  assert.equal(pt(S, 'language_tutor_online').requirements.find(r => r.label === 'Computer or smartphone').met, true);
  const noCar = life();
  assert.equal(cash(noCar, 'unlicensed_taxi').lockReason, 'Needs your own car to drive. You own none');
  noCar.cars = [{ id: 'car1', name: 'Test car' }];
  assert.equal(cash(noCar, 'unlicensed_taxi').available, true,
    'unlicensed cab driving asks for a car and, being unlicensed, no licence');
}

/* 5. Reputation bites and history is per kind: complaints stop the
      calls, a name clients ask for pays more, and cash delivery
      history does not leak into the app gig. */
{
  const S = life();
  S.career.gigs = { byId: { 'parttime:tutor': { months: 6, reputation: 30, complaints: 4 } }, warnings: 0 };
  const ev = pt(S, 'tutor');
  assert.equal(ev.available, false);
  assert.equal(ev.lockReason,
    'Your reputation for this gig is 30/100 after 4 complaints. Clients have stopped calling for this work');
  const S2 = life();
  const plain = pt(S2, 'tutor').pay;
  S2.career.gigs = { byId: { 'parttime:tutor': { months: 14, reputation: 80, complaints: 0 } }, warnings: 0 };
  assert.equal(pt(S2, 'tutor').pay, Math.round(plain * 1.1), 'a reputation of 80 pays the modelled tenth more');
  const S3 = life();
  S3.career.gigs = { byId: { 'cash:delivery': { months: 3, reputation: 30, complaints: 3 } }, warnings: 0 };
  S3.inventory.push({ id: 'inv_bike', catalogId: 'sh_bike_1', name: 'Home basics Bicycle, city frame', category: 'transport' });
  assert.equal(pt(S3, 'delivery').available, true, 'cash delivery complaints do not lock the app gig');
  assert.equal(cash(S3, 'delivery').available, false, 'they lock the cash gig they belong to');
}

/* 6. Creator income is priced where the audience lives. */
{
  const egy = life('egy', 2026), usa = life('usa', 2026);
  const egyTarget = eco.creatorIncomeTargetLocal(egy, 246000);
  const usaTarget = eco.creatorIncomeTargetLocal(usa, 246000);
  assert.ok(egyTarget < 20000, `246,000 Egyptian followers target ${egyTarget} EGP, not a market-FX fortune`);
  assert.ok(usaTarget > egyTarget / 50 && usaTarget < 6000, `the same audience in the USA targets ${usaTarget} USD`);
  assert.equal(eco.creatorIncomeTargetLocal(egy, 999), 0, 'under 1,000 followers there is no sponsorship yet');
  assert.ok(eco.creatorIncomeTargetLocal(life('egy', 2008), 100000)
    < eco.creatorIncomeTargetLocal(life('egy', 2026), 100000) / 2,
    'sponsorship in 2008 is worth a fraction of the modern market');
  const capped = eco.creatorIncomeTargetLocal(usa, 50000000);
  assert.ok(capped <= eco.creatorIncomeTargetLocal(usa, 2000000) * 1.01,
    'a fifty-million audience does not pay an unbounded multiple of a salary');
}

/* 7. A silent channel decays in the settlement and a bank stops
      counting it; posting again is the only way back. */
{
  const S = life('egy', 2026);
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel', nicheId: 'tech_finance',
    followers: 100000, monthlyIncomeLocal: 10000, posts: 40,
    lastPostMonthIndex: S.year * 12 + S.month - 6 };
  assert.equal(eco.creatorIncomeCountedLocal(S), 0, 'a bank counts nothing from a channel silent for six months');
  eco.settleHouseholdMonth(S);
  assert.equal(S.creatorChannel.followers, 95000, 'one silent settlement loses five percent of the audience');
  assert.equal(S.creatorChannel.monthlyIncomeLocal, 8000, 'sponsorship steps down while the channel is silent');
  assert.ok((S.journal || []).some(j => String(j.text || j).includes('Sponsors pay for a living audience, not a silent one')),
    'the decay is journalled with its reason');
  const afterFirst = S.creatorChannel.followers;
  eco.settleHouseholdMonth(S);
  assert.equal(S.creatorChannel.followers, afterFirst, 'the same month settled twice does not decay twice');
}

/* 8. Niche, qualification and the cost of a post. */
{
  const S = life('egy', 2026);
  const refused = cls.growCreatorOrExpertChannel(S, 'medical_edu');
  assert.equal(refused.ok, false);
  assert.match(refused.msg, /^Health videos need a health degree/);
  S.creatorChannel = { niche: 'Culinary, Travel & Lifestyle Vlog', nicheId: 'lifestyle_food',
    followers: 10000, monthlyIncomeLocal: 0, posts: 12, lastPostMonthIndex: S.year * 12 + S.month - 1 };
  const stress0 = S.player.vitals.stress;
  const r = cls.growCreatorOrExpertChannel(S, 'tech_finance');
  assert.equal(r.ok, true, r.msg);
  assert.match(r.msg, /Changing subject cost you 6,000 followers who came for the old videos, not for you\./);
  assert.ok(S.creatorChannel.followers < 5000, 'most of the audience came for the subject and left');
  assert.equal(S.player.vitals.stress, stress0 + 3, 'a post costs stress; it is work, not a free click');
  const doc = life('egy', 2026);
  doc.education.degrees = ['medicine'];
  assert.equal(cls.growCreatorOrExpertChannel(doc, 'medical_edu').ok, true,
    'a doctor may run the health channel');
}

/* 9. Gig pay booked before a move is money of the country it was
      earned in, and the record shape is unchanged. */
{
  const S = life('egy', 2026);
  S.money.pendingGigPay = { amount: 8663, label: 'Uber / Careem driver', payer: 'Riders', dueAbs: 2026 * 12 + 7 };
  eco.convertFinancesOnCountryMove(S, 'egy', 'usa');
  assert.ok(S.money.pendingGigPay.amount < 1000,
    `8,663 EGP of gig pay lands as ${S.money.pendingGigPay.amount} USD, not 8,663 USD`);
  assert.deepEqual(Object.keys(S.money.pendingGigPay).sort(), ['amount', 'dueAbs', 'label', 'payer']);
}

/* 10. Era leaks in events and the shop shelf. */
{
  const ps5pro = SHOP_MEGA_CATALOG.find(i => i.id === 'sh_cur_5');
  assert.equal(ps5pro.yearFrom, 2024, 'the PlayStation 5 Pro is a 2024 console, not a 2020 one');
  const forgot = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_friend_birthday_forgot');
  const S = life('egy', 1975);
  const friend = Object.values(S.people).find(p => p && p.rel) || { firstName: 'Karim' };
  const scene = forgot.build(S, { friend });
  assert.ok(scene && !/photos online/.test(scene.text), 'a 1975 birthday is not seen in photos online');
  const down = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_life_internet_down');
  const S2 = life('egy', 2001);
  const scene2 = down.build(S2, {});
  assert.ok(scene2 && !/hotspot|Wi-Fi/.test(scene2.text + scene2.choices.map(c => c.label).join(' ')),
    'a 2001 connection has no phone hotspot and no café Wi-Fi');
}

console.log('weak15-c: cash risk pay, gig expenses, app-era launches and labels, tool requirements, reputation, local creator income, silence decay, niche and qualification gates, gig-pay currency and event era wording pass');
