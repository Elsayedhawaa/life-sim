/* Playtest bugs slice A (Shaimaa, Alexandria, poor, born 2000, age 25).
   Twelve quote/charge and one-truth fixes, each asserted on the whole
   sentence or the exact figure the player sees. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { setAutoInsuranceTier, finalizeCarPurchase, buyProperty, withdrawFromSavings, tickAssetsAnnually, closingCostsQuote } from '../src/systems/economyEngine.js';
import { buyCompoundOrDistrictUnit } from '../src/systems/completeLifeSystems.js';
import { weddingCostQuote, celebrateWedding, introducePartnerProspect, proposeEngagement } from '../src/systems/marriageFamilyEngine.js';
import { rentHousingUnit } from '../src/systems/economyEngine.js';
import { getHousingFor } from '../src/data/institutions.js';
import { passportRenewalQuote, renewPassport } from '../src/systems/visaMigrationEngine.js';
import { salaryNetFor } from '../src/systems/moneyTruth.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { convertCurrency } from '../src/data/economy.js';
import { layoutRoomsForHome } from '../src/ui/planRoomLookup.js';
import { flatPlanRooms } from '../src/ui/homeRegionalStyle.js';
import { propertyFloorPlans } from '../src/ui/visualEngine3d.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const views = await import('../src/ui/views.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fresh = (opts = {}) => {
  const S = createNewLifeState({ country: 'egy', birthYear: 2000, seed: 7, familyTier: 'poor', ...opts });
  ensureExtendedState(S);
  S.player.age = 25; S.year = 2025; S.month = 6; S.money.cash = 500000;
  return S;
};

/* 1. First-car insurance dead loop: cover is choosable with no car, then
      the Micra buys and registers as owned. */
{
  const S = fresh();
  S.cars = [];
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy' };
  const html = views.renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  assert.ok(html.includes('data-action="set-auto-insurance"'), 'carless player is offered cover tiers');
  assert.ok(strip(html).includes('You own no car yet. Choose your cover now, before your first car: where cover is compulsory the sale needs a policy first, and the premium only starts once you own the car.'),
    'the carless insurance sentence explains choosing cover before the first car');
  assert.equal(setAutoInsuranceTier(S, 'tp').msg, 'Car insurance: Third-party only (required by law).');
  const cash0 = S.money.cash;
  const res = finalizeCarPurchase(S, { name: '2007 Nissan Micra', fullPrice: 100237, monthlyUpkeep: 500, class: 'economy', tier: 'economy' }, { usedValue: 100237, manufYear: 2007 });
  assert.equal(res.ok, true, res.msg);
  assert.equal(S.cars.length, 1, 'the first car registers as owned');
  assert.equal(cash0 - S.money.cash, 103244, 'charged the 100,237 price plus 3,007 registration, once');
}

/* 2. Wedding Family Home: the quote states the prompt Mahr paid TO the
      bride and the net cash movement; the ledger charges the total once. */
{
  const S = fresh({ gender: 'f' });
  const cheapest = [...getHousingFor(S.country, S.year)].sort((a, b) => a.monthlyRent2026 - b.monthlyRent2026);
  let rented = false;
  for (const item of cheapest.slice(0, 6)) { if (rentHousingUnit(S, item.id).ok) { rented = true; break; } }
  assert.ok(rented, 'fixture rented a home');
  assert.ok(introducePartnerProspect(S, 'family_intro').ok, 'met a prospect');
  for (const p of Object.values(S.people)) if (p.courtship) p.courtship.startedAt -= 8;
  assert.ok(proposeEngagement(S, 'modest', true).ok, 'engaged');
  for (const c of S.marriage.couples || []) {
    c.engagementStartedAt = { year: 2024, month: 1 };
    if (c.stageSince) c.stageSince = { year: 2024, month: 1 };
  }
  const q = weddingCostQuote(S, 'family_home');
  assert.equal(q.totalDue, 45151, 'Family Home total is venue 30,685 plus Gehaz 14,466');
  assert.equal(q.mahrReceived, 21915, 'the quote states the prompt Mahr paid to the bride');
  assert.equal(q.guestGifts, 9819, 'guest envelopes are quoted in the net');
  assert.equal(q.netCashNeeded, q.cashNeeded - 21915 - 9819, 'net cash movement is cash needed minus Mahr received minus guest gifts');
  const res = celebrateWedding(S, 'family_home');
  assert.equal(res.ok, true, res.msg);
  const charged = (S.ledger || []).filter(e => e.label.startsWith('Wedding venue:') || e.label.startsWith('Marital home setup'));
  assert.equal(-charged.reduce((a, e) => a + e.delta, 0), q.totalDue, 'the stated total is charged exactly once');
  const mahrLine = (S.ledger || []).find(e => e.label.startsWith('Received Prompt Mahr'));
  assert.equal(mahrLine.delta, q.mahrReceived, 'the Mahr credit is the figure the quote stated');
  assert.ok(S.journal[0].text.includes('The wedding cost 45,151 EGP'), 'journal states the wedding cost');
  assert.ok(S.journal[0].text.includes('prompt Mahr of 21,915 EGP was paid to you'), 'journal states the Mahr paid to the bride');
}

/* 3+4. Closing quote equals closing paid, and the card total is price
        plus closing so a cash-plan first payment never exceeds it. */
{
  const S = fresh({ seed: 11 });
  S.money.cash = 10000000;
  const cash0 = S.money.cash;
  const res = buyCompoundOrDistrictUnit(S, { unitId: 'sakan_social_90' });
  assert.equal(res.ok, true, res.msg);
  assert.equal(res.prop.name, 'Madinaty, Social Housing Flat (90 m²)');
  assert.equal(res.closingCostsLocal, closingCostsQuote(S, res.prop.nativeValue, 'egy').native,
    'closing paid is the closing quoted on the recorded value');
  assert.equal(cash0 - S.money.cash, res.prop.nativeValue + res.closingCostsLocal,
    'signing takes price plus closing, nothing else');
  const src = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  assert.ok(src.includes('const totalPlayer = fullPlayer + closingPlayer;'),
    'the listing card total is price plus closing costs');
}

/* 5. Term abroad: funding prints its reduced price before the charge. */
{
  const S = fresh({ seed: 2 });
  S.player.age = 22; S.year = 2022; S.month = 9; S.money.cash = 13046;
  const built = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_uni_exchange').build(S, {});
  assert.equal(built.text, 'The university offers a term abroad. A partner university, a new country, a term that counts toward your degree. It costs 28,720 EGP, or 11,970 EGP if you apply for funding first, and it would change how you see the world.');
  assert.equal(built.choices[1].label, 'Apply for funding first · you pay 11,970 EGP instead of 28,720 EGP');
  assert.equal(built.choices[0].available(S), false, 'full price locks when cash cannot cover it');
  assert.equal(built.choices[1].available(S), true, 'funded price is payable');
  built.choices[1].effect(S);
  assert.equal(S.money.cash, 1076, 'funding charged the reduced 11,970, not the full 28,720');
}

/* 6. Passport at 12: price shown, parents pay, child cash untouched. */
{
  const S = fresh({ seed: 5 });
  S.player.age = 12; S.year = 2012; S.money.cash = 2016;
  const q = passportRenewalQuote(S);
  assert.equal(q.feeLocal, 936, 'the renewal fee is quoted before the tap');
  assert.equal(q.payer, 'parents', 'a minor renewal names the parents as payer');
  const res = renewPassport(S);
  assert.equal(res.msg, 'Passport renewed until 2019! Your parents paid the 936 EGP fee.');
  assert.equal(S.money.cash, 2016, 'the child cash was not charged');
}

/* 7. Withdraw all savings leaves exact zero. */
{
  const S = fresh();
  S.money.savings = 5000.16;
  const cash0 = S.money.cash;
  assert.equal(withdrawFromSavings(S, S.money.savings).ok, true);
  assert.equal(S.money.savings, 0, 'withdraw-all leaves exact zero, not 0.16');
  assert.ok(Math.abs((S.money.cash - cash0) - 5000.16) < 0.001, 'the full 5,000.16 arrived in cash');
}

/* 8. Agami is where she lives, not the centre of Alexandria. */
{
  const S = fresh();
  S.money.cash = 5000000;
  assert.equal(buyProperty(S, 'lm_agami').ok, true);
  assert.equal(S.housing.currentDistrict, 'Agami', 'move-in records the district');
  const text = strip(views.renderLifestyleTabHtml(S, { lifeSub: 'cars' }));
  assert.ok(text.includes('You live in Agami, Alexandria.'), 'getting-around states Agami, Alexandria');
}

/* 9. 90 m², 3 rooms: bedrooms present, plan and furnish list agree. */
{
  const home = { shape: 'apartment', country: 'egy', areaM2: 90, rooms: 3 };
  const layout = layoutRoomsForHome(home, 'egy');
  const plan = propertyFloorPlans('apartment', 'egy', 90, 3, {}, home)[0].rooms;
  assert.equal(layout.length, 5, 'furnish list has five rooms');
  assert.equal(plan.length, 5, 'floorplan has the same five rooms');
  assert.equal(flatPlanRooms(home).length, 5, 'plan room list has five rooms');
  assert.ok(layout.some(r => r.name === 'Main bedroom') && layout.some(r => r.name === 'Second bedroom'),
    'both bedrooms are present');
  const reception = layout.find(r => r.no === '104');
  const living = plan.find(r => r.no === '104');
  assert.equal(reception.areaM2, living.m2, 'reception and living room are one room with one size');
  assert.ok(layout.find(r => r.key === 'bathroom').areaM2 < 15, 'the bathroom is bathroom-sized');
}

/* 10. Home value and journal headline are one truth. */
{
  const S = fresh({ seed: 3, birthYear: 1990 });
  S.player.age = 34; S.year = 2024; S.month = 1;
  S.housing.properties = [{ id: 'p1', name: 'Agami Apartment', shape: 'apartment', country: 'egy', city: 'Alexandria', rooms: 3, areaM2: 90, nativeValue: 100000, valueInPlayerMoney: 100000, valueYear: 2023, rentedOut: false }];
  tickAssetsAnnually(S);
  assert.equal(S.journal[0].text, 'Agami Apartment is now worth 133,880 EGP, up from 100,000 EGP (+33.9%): Egypt house prices rose 33.9% in 2024.');
}

/* 11. Salary at 98%: take-home really is lower, and both figures exist. */
{
  const S = fresh({ seed: 9, birthYear: 1995 });
  S.player.age = 28; S.year = 2023; S.month = 6;
  S.career.employed = true;
  S.career.job = { title: 'Retail assistant', track: 'retail', monthlyGross: 11000, workMode: 'normal' };
  const slip = salaryNetFor(S);
  assert.equal(Math.round(slip.salaryMult * 100), 98, 'pay is at 98% in the crisis');
  assert.equal(slip.net, 8594, 'take-home with the crisis cut');
  assert.equal(slip.netWithoutCrisis, 8760, 'take-home without the crisis cut');
  assert.ok(slip.net < slip.netWithoutCrisis, 'the 98% cut reaches take-home');
}

/* 12. Visa fees: one rate source, shown on the card. */
{
  const rate = convertCurrency(1, 'usa', 'egy', 2024);
  assert.equal(Math.round(98 * rate), 4440, 'Schengen fee is 98 USD at the one rate');
  assert.equal(Math.round(145 * rate), 6570, 'UK fee is 145 USD at the same rate');
  assert.equal(Math.round(185 * rate), 8382, 'US fee is 185 USD at the same rate');
  const src = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  assert.ok(src.includes('the same rate every fee here uses'), 'the visa card shows the one conversion rate');
}

console.log('playtest-bugs-a ok');
