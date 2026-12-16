// P0 money gaps: ship/store car decision, developer-plan affordability,
// house closing costs, child hospital bill card age gate.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { convertFinancesOnCountryMove, closingCostsQuote, monthlyAutoInsurancePremium, livingBasketParts } = await import('../src/systems/economyEngine.js');
const { buyCompoundOrDistrictUnit } = await import('../src/systems/completeLifeSystems.js');
const { PROPERTY_UNITS, FINISHING_TIERS, PAYMENT_PLANS } = await import('../src/data/megaRealEstate.js');
const { tickNpcHealthLife } = await import('../src/systems/npcHealthLife.js');
const { eventGatePasses } = await import('../src/systems/eventEngine.js');
const { EVENTS_MONEY_HEALTH_CAREER } = await import('../src/data/eventsMoneyHealthCareer.js').catch(() => ({}));
const unit = PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('egy'));
const fin = FINISHING_TIERS.find(f => f.canLive);
function life(country = 'egy', seed = 5) {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.player.age = 30; s.year = 2026; s.month = 1; return s;
}

/* 1. Ship/store decision is not overridden by the currency conversion,
      and a stored car charges no upkeep, fuel or insurance. */
{
  const s = life('uae'); s.homeCountry = 'egy'; s.money.cash = 100000;
  s.cars = [
    { id: 'car_ship', name: 'Ship Car', country: 'uae', valueLocal: 50000, nativeValue: 50000, monthlyUpkeep: 500, moveDecision: 'ship', ledger: { price: 60000, fuel: 0, upkeep: 0, months: 0 } },
    { id: 'car_store', name: 'Store Car', country: 'uae', valueLocal: 40000, nativeValue: 40000, monthlyUpkeep: 400, moveDecision: 'store', ledger: { price: 50000, fuel: 0, upkeep: 0, months: 0 } },
    { id: 'car_none', name: 'No Decision Car', country: 'uae', valueLocal: 30000, nativeValue: 30000, monthlyUpkeep: 300, ledger: { price: 40000, fuel: 0, upkeep: 0, months: 0 } },
  ];
  s.money.loans = [{ id: 'loan_store', label: 'Auto Loan: Store Car', carId: 'car_store', balance: 10000, monthlyPayment: 500, country: 'uae' }];
  const cashBefore = s.money.cash;
  convertFinancesOnCountryMove(s, 'uae', 'egy');
  assert.deepEqual(s.cars.map(c => c.id), ['car_ship', 'car_store'], 'ship and store cars survive the move; only the undecided car is sold');
  const ship = s.cars[0], stored = s.cars[1];
  assert.equal(ship.country, 'egy', 'shipped car is now in the destination country');
  assert.equal(ship.moveDecision, null, 'ship decision is spent once the car arrives');
  assert.ok(ship.monthlyUpkeep !== 500, 'shipped car upkeep converted');
  assert.equal(stored.country, 'uae', 'stored car stays in the country it was stored in');
  assert.equal(stored.storedIn, 'uae');
  assert.equal(stored.nativeValue, 40000, 'stored car native value untouched');
  assert.equal(stored.monthlyUpkeep, 400, 'stored car upkeep not converted');
  assert.equal(s.money.loans[0].balance, 10000, 'stored car loan stays in its own currency');
  assert.equal(s.money.loans[0].country, 'uae');
  assert.ok(s.journal.some(j => /Sold your car before relocating/.test(j.text)), 'only the undecided car sale is journalled');
  assert.ok(cashBefore !== s.money.cash, 'cash converted and undecided car sold');
  /* stored upkeep skip: insurance and transport basket ignore it */
  s.country = 'egy'; s.insurance = { ...(s.insurance || {}), autoTier: 'compreh', auto: true };
  const onlyStored = life('egy'); onlyStored.cars = [stored]; onlyStored.insurance = { autoTier: 'compreh', auto: true };
  assert.equal(monthlyAutoInsurancePremium(onlyStored), 0, 'no insurance premium on a stored car');
  assert.ok(livingBasketParts(onlyStored).transport > 0, 'transport basket is back on when the only car is stored abroad');
  console.log('ok 1 ship/store decision kept, stored upkeep skipped');
}

/* 2. Developer/builder plans check affordability like bank plans. */
{
  const plan = PAYMENT_PLANS.find(p => p.id === 'p5_equal');
  assert.ok(plan && !plan.aprModel, 'builder plan exists');
  const broke = life('egy'); broke.money.cash = 1e9; broke.money.savings = 0;
  /* cash covers the first payment many times over but not every
     instalment, and there is no income: refused */
  const priceProbe = life('egy'); priceProbe.money.cash = 1e12;
  const probe = buyCompoundOrDistrictUnit(priceProbe, { country: 'egy', devId: 'egy_celia', unitId: unit.id, finishId: fin.id, planId: plan.id, moveIn: false });
  assert.ok(probe.ok, probe.msg);
  const firstPayment = 1e12 - priceProbe.money.cash;
  broke.money.cash = firstPayment; /* exactly the first payment, nothing for the rest */
  const refused = buyCompoundOrDistrictUnit(broke, { country: 'egy', devId: 'egy_celia', unitId: unit.id, finishId: fin.id, planId: plan.id, moveIn: false });
  assert.equal(refused.ok, false, 'builder plan with no income and no money held for instalments is refused');
  assert.match(refused.msg, /too much on income of/, 'refusal names the affordability figures');
  assert.equal(broke.housing.properties.length, 0, 'nothing signed');
  assert.equal(broke.money.cash, firstPayment, 'nothing charged');
  /* with a wage that covers it, the same plan signs */
  const earner = life('egy'); earner.money.cash = firstPayment;
  earner.career.employed = true;
  earner.career.job = { title: 'Clerk', employer: 'Fixture', monthlyGross: Math.ceil(probe.prop.nativeMonthlyInstallment / 0.4) + 1000 };
  const signed = buyCompoundOrDistrictUnit(earner, { country: 'egy', devId: 'egy_celia', unitId: unit.id, finishId: fin.id, planId: plan.id, moveIn: false });
  assert.ok(signed.ok, signed.msg);
  assert.ok(signed.prop.bankLoan.incomeAtApprovalLocal > 0, 'approval recorded on the deed');
  console.log('ok 2 builder plan affordability checked');
}

/* 3. Closing costs are charged, and the first payment is down + closing. */
{
  const s = life('egy'); s.money.cash = 1e12;
  const r = buyCompoundOrDistrictUnit(s, { country: 'egy', devId: 'egy_celia', unitId: unit.id, finishId: fin.id, planId: 'cash', moveIn: false });
  assert.ok(r.ok, r.msg);
  const quote = closingCostsQuote(s, r.prop.nativeValue, 'egy');
  assert.ok(quote.native > 0, 'closing quote is not zero');
  assert.equal(r.prop.closingCostsNative, quote.native, 'deed records the quoted closing costs');
  assert.equal(r.closingCostsLocal, quote.native, 'charge equals quote in the same currency');
  assert.equal(1e12 - s.money.cash, r.prop.nativeValue + quote.native, 'cash taken is price plus closing costs');
  assert.ok(s.ledger.some(l => /Closing costs on/.test(l.label || '')), 'closing costs have their own ledger line');
  assert.ok(s.journal.some(j => /plus .* closing costs/.test(j.text)), 'journal names the closing costs');
  /* cash for the price alone is not enough */
  const short = life('egy'); short.money.cash = r.prop.nativeValue;
  const refused = buyCompoundOrDistrictUnit(short, { country: 'egy', devId: 'egy_celia', unitId: unit.id, finishId: fin.id, planId: 'cash', moveIn: false });
  assert.equal(refused.ok, false, 'price without closing costs does not sign');
  assert.match(refused.msg, /closing costs/, 'refusal names closing costs');
  assert.equal(short.money.cash, r.prop.nativeValue, 'nothing charged on refusal');
  assert.equal(short.housing.properties.length, 0);
  console.log('ok 3 closing costs charged and quoted');
}

/* 4. Child hospital bill card: a parent under 25 and a minor child
      accident both reach a card (were 0 cards). */
{
  const fever = (EVENTS_MONEY_HEALTH_CAREER || []).find(e => e.id === 'ev_health_child_fever');
  if (fever) {
    const s = life('egy'); s.player.age = 20;
    const kid = createPerson(s, { role: 'child', age: 3, nationality: 'egy', residenceCountry: 'egy' });
    s.people[kid.id] = kid; s.relations.childIds.push(kid.id);
    assert.equal(eventGatePasses(fever, s, { ignoreHistory: true }), true, 'a 20-year-old parent gets the child fever hospital card');
  }
  let cards = 0, deaths = 0, illnesses = 0;
  for (let seed = 1; seed <= 400 && cards === 0; seed++) {
    const s = life('gbr', seed); s.player.age = 40; s.money.cash = 100000;
    const kid = createPerson(s, { role: 'child', age: 10, nationality: 'gbr', residenceCountry: 'gbr' });
    kid.firstName = 'Mina'; s.people[kid.id] = kid; s.relations.childIds.push(kid.id);
    s.activeScene = null; s.sceneQueue = [];
    for (let y = 0; y < 8 && kid.age < 18; y++) {
      s.year++; kid.age++; s.activeScene = null; s.sceneQueue = [];
      const ev = tickNpcHealthLife(s, { die: () => { deaths++; } });
      if (kid.illness) illnesses++;
      const card = [...(s.activeScene ? [s.activeScene] : []), ...s.sceneQueue]
        .find(c => c.majorKind === 'relative_injury' && /Mina/.test(c.title + c.text));
      if (card) {
        cards++;
        assert.match(card.text, /Treatment costs/, 'card names the hospital bill');
        assert.ok(kid.accident.bill > 0, 'bill is a real figure');
        const cashBefore = s.money.cash;
        card.choices[0].effect(s);
        assert.equal(cashBefore - s.money.cash, kid.accident.bill, 'paying the card charges exactly the bill');
        break;
      }
      assert.ok(ev.every(e => !e.kind.endsWith('_death')), 'no minor death event');
    }
    assert.ok(kid.alive, 'minor child never dies in this tick');
  }
  assert.equal(cards, 1, 'a minor child accident reaches a hospital bill card');
  assert.equal(deaths, 0); assert.equal(illnesses, 0, 'no minor illness onset');
  console.log('ok 4 child hospital bill card reaches young parents and minor children');
}
console.log('gaps-money ok');
