/* Weak9-B: operating a business — the naive/dead/printer audit.
   Measured before the fix (Egypt 2026, seed 771 fixtures below):
   - Marketing on a salon took 13,883 and delivered 0 extra takings
     (flat revenueAdd thrown away by the v656 door ceiling); on a car
     wash it printed money (spend 14,000, +31,000 takings, +22,201 net,
     every month, no goods charged).
   - A month of bakery stock cost 250,000 in a 50,000 month: catalogue
     shops already buy goods as they sell them, so the order charged
     the same goods twice. A fruit stall's 204,000 delivery printed its
     note and charged nothing (floor-cap rebuild wiped other costs),
     and its waste was charged on top of the delivery that paid for it.
   - Overtime was extra pay and -6 morale for no extra sale, ever.
   - A day off cost a flat 2% of takings a head, however big the team.
   - Reinvested cash stayed in retained cash at face value in the sale
     price AND bought +25% takings, every month. Splitting a withdrawal
     into 100 chunks shaved 4,297 off its tax.
   - setPrice on a catalogue item promised takings x1.000 whatever the
     tap did; the stock supplier switch changed nothing on a catalogue
     shop; ops actions crashed on a missing business.
   - The branch card priced a franchise rent off a different unit than
     opening charged, and the close button quoted half the capital
     where closing pays the salvage (retained cash included). */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const ops = await import('../src/systems/businessOperations.js');
const exits = await import('../src/systems/businessExits.js');
const branches = await import('../src/systems/businessBranches.js');
const mgr = await import('../src/systems/businessManager.js');
const staffM = await import('../src/systems/businessStaff.js');
const { businessCostLines, businessCostTotal } = await import('../src/systems/businessCostLines.js');
const { businessValuation, businessSalvage } = await import('../src/data/businessValuation.js');
const { formatMoney } = await import('../src/data/countries.js');

function setup(type = 'cafe', seed = 771) {
  const s = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  createBusiness(s, type, 'Test ' + type, { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = s.career.businesses.find(b => b.typeId === type);
  assert.ok(biz, type + ' created');
  return { s, biz };
}
const month = (s, biz, m, opts) => { s.month = m; return computeBusinessMonthFull(s, biz, opts); };

/* 1. The monthly P&L adds up exactly, every line of it. */
for (const type of ['cafe', 'salon', 'car_wash', 'fruit_stall', 'bakery']) {
  const { s, biz } = setup(type);
  for (let m = 4; m <= 6; m++) {
    const pl = month(s, biz, m);
    assert.equal(Math.round(pl.revenue - pl.costs), Math.round(pl.profit), `${type} m${m}: revenue - costs = profit`);
    assert.equal(Math.round(pl.profit - pl.tax), Math.round(pl.net), `${type} m${m}: profit - tax = net`);
    assert.equal(businessCostTotal(pl), Math.round(pl.costs), `${type} m${m}: cost rows sum to costs (${businessCostLines(pl).map(r => r.id + '=' + r.amount).join(' ')})`);
    if (Array.isArray(pl.items) && pl.items.length) {
      assert.equal(Math.round(pl.items.reduce((a, x) => a + x.revenue, 0)), Math.round(pl.revenue), `${type} m${m}: item lines sum to takings`);
    }
  }
}

/* 2. Marketing on a catalogue shop brings people through the door, the
   button quote is the engine quote, and buying every channel is not a
   printer: the net gain is less than the spend. */
{
  const { s, biz } = setup('salon'); month(s, biz, 4);
  const html = ops.renderMarketingSectionHtml(s, biz);
  const cash0 = s.money.cash;
  const first = ops.spendMarketing(s, biz, 'flyers');
  assert.ok(first.ok, first.msg);
  assert.ok(html.includes(`Spend ${formatMoney(first.cost, 'egy')} on Flyers`), 'button cost = engine cost');
  assert.ok(html.includes(`+${formatMoney(first.revenueAdd, 'egy')} money taken in`), 'button promise = engine promise');
  let spent = first.cost;
  for (const ch of ['social', 'radio']) { const r = ops.spendMarketing(s, biz, ch); if (r.ok) spent += r.cost; }
  assert.equal(cash0 - s.money.cash, spent, 'cash charged exactly the quoted spends');
  const pl = month(s, biz, 5);
  const c = setup('salon'); month(c.s, c.biz, 4); const control = month(c.s, c.biz, 5);
  assert.ok(pl.revenue > control.revenue, `ads delivered takings: ${Math.round(pl.revenue)} vs control ${Math.round(control.revenue)}`);
  assert.ok(pl.net - control.net < spent, `no printer: net gain ${Math.round(pl.net - control.net)} < spend ${spent}`);
  /* saturation across channels: the second spend is worth no more
     than the first, whichever channel it is on */
  const d = setup('salon'); month(d.s, d.biz, 4);
  const a = ops.spendMarketing(d.s, d.biz, 'radio');
  const b = ops.spendMarketing(d.s, d.biz, 'flyers');
  assert.ok(b.revenueAdd <= a.revenueAdd, `second spend saturates: ${b.revenueAdd} <= ${a.revenueAdd}`);
}

/* 3. Marketing the screen disables, the engine refuses, cash unmoved. */
for (const type of ['car_wash', 'fruit_stall']) {
  const { s, biz } = setup(type); month(s, biz, 4);
  const gate = ops.marketingGate(s, biz);
  assert.ok(gate.blocked, type + ' gate blocks: ' + gate.reason);
  const cash0 = s.money.cash;
  const r = ops.spendMarketing(s, biz, 'flyers');
  assert.equal(r.ok, false, type + ' engine refuses what the screen disables');
  assert.equal(s.money.cash, cash0, type + ' cash unmoved');
  assert.ok(ops.renderMarketingSectionHtml(s, biz).includes('disabled'), type + ' button disabled');
}

/* 4. Stock: no double charge on a catalogue shop; a real order is
   sized to the units the month sells and charges exactly once. */
{
  const { s, biz } = setup('bakery'); month(s, biz, 4);
  const r = ops.orderStock(s, biz, 5000);
  assert.equal(r.ok, false, 'bakery stock order refused');
  assert.equal(r.msg, 'Test bakery buys what it sells as it sells it, and its shelf restocks itself. Ordering stock here would charge the same goods twice, so there is nothing to order; the shelf is on Products.');
  assert.ok(!ops.renderStockSectionHtml(s, biz).includes('biz-ops-stock-order'), 'no stock order button on a catalogue shop');
  const sup = ops.chooseSupplier(s, biz, 'budget_bulk');
  assert.equal(sup.ok, false, 'stock supplier switch refused on a catalogue shop');
  assert.ok(!ops.renderSuppliersSectionHtml(s, biz).includes('data-action="biz-ops-supplier"'), 'no dead supplier buttons');
}
{
  const { s, biz } = setup('fruit_stall'); month(s, biz, 4);
  const demand = ops.opsEffectiveDemand(s, biz);
  assert.ok(demand < ops.opsMonthlyUnits(biz), `effective demand ${demand} under the filed ${ops.opsMonthlyUnits(biz)}`);
  assert.equal(ops.orderStock(s, biz, ops.opsMonthlyUnits(biz)).ok, false, 'a filed month of stock is refused as more than two real months');
  const ord = ops.orderStock(s, biz, demand);
  assert.ok(ord.ok, ord.msg);
  const pl = month(s, biz, 5, { ops: { forceDelivery: 'ok' } });
  const c = setup('fruit_stall'); month(c.s, c.biz, 4); const control = month(c.s, c.biz, 5);
  assert.equal(Math.round(pl.costs - control.costs), ord.cost, `delivery charged exactly once: costs +${Math.round(pl.costs - control.costs)} = quoted ${ord.cost}`);
  assert.equal(businessCostTotal(pl), Math.round(pl.costs), 'cost rows still sum with the delivery in them');
}

/* 5. Overtime only where trade was turned away; a day off scales with
   the team. */
{
  const { s, biz } = setup('cafe'); month(s, biz, 4);
  const emp = biz.staff[0]; const morale0 = emp.morale;
  const r = ops.setOvertime(s, biz, emp.id);
  assert.equal(r.ok, false, 'overtime refused where nobody was turned away');
  assert.equal(emp.morale, morale0, 'morale unmoved by a refused overtime');
  assert.ok(ops.renderStaffRotaSectionHtml(s, biz).includes('Nobody turned away'), 'button says why');
  /* with lost trade on the month, overtime wins some back at a price */
  biz.lastPL = { ...biz.lastPL, turnedAway: 20000 };
  const ot = ops.setOvertime(s, biz, emp.id);
  assert.ok(ot.ok, ot.msg);
  assert.ok(ot.revenueAdd > 0 && ot.revenueAdd <= 20000, 'wins back part of the lost trade');
  assert.equal(Math.round(biz.monthEffects.costAdd - (biz.monthEffects._roleCostAdd || 0)), ot.promisedNumbers.costAdd, 'overtime cost stamped exactly');
}
{
  const small = setup('cafe'); month(small.s, small.biz, 4);
  const twoHeads = ops.dayOffLostSales(small.biz);
  small.biz.staff = Array.from({ length: 20 }, (_, i) => ({ id: 'x' + i, name: 'X' + i, role: 'barista', wageLocal: 9000, morale: 60 }));
  const twentyHeads = ops.dayOffLostSales(small.biz);
  assert.ok(twentyHeads < twoHeads / 5, `day off scales with heads: 2 heads ${twoHeads}, 20 heads ${twentyHeads}`);
}

/* 6. Reinvesting spends the money; withdrawing cannot be split to
   shave the tax. */
{
  const { s, biz } = setup('salon'); month(s, biz, 4);
  biz.retainedCash = 0;
  const value0 = businessValuation(biz, s);
  const amt = Math.round(biz.monthlyRev);
  const r = exits.reinvestBusinessCash(s, biz, amt);
  assert.ok(r.ok, r.msg);
  assert.equal(biz.retainedCash, 0, 'reinvested cash is not parked in retained cash');
  assert.equal(r.toCapital + r.spentOnGrowth, amt, 'every pound accounted for');
  assert.ok(businessValuation(biz, s) - value0 < amt, 'sale value rises by less than the cash spent: no printer');
  const pl = month(s, biz, 5);
  const c = setup('salon'); month(c.s, c.biz, 4); const control = month(c.s, c.biz, 5);
  assert.ok(pl.revenue > control.revenue, 'the boost still lands');
  assert.ok(pl.net - control.net + (businessValuation(biz, s) - value0) < amt, 'boost plus value gain under the spend');
}
{
  const lump = setup('salon'); month(lump.s, lump.biz, 4); lump.biz.retainedCash = 99167;
  const wLump = exits.withdrawBusinessCash(lump.s, lump.biz, 99167);
  const split = setup('salon'); month(split.s, split.biz, 4); split.biz.retainedCash = 99167;
  let taxSplit = 0, netSplit = 0;
  while (split.biz.retainedCash > 0) {
    const w = exits.withdrawBusinessCash(split.s, split.biz, Math.min(1000, split.biz.retainedCash));
    assert.ok(w.ok, w.msg); taxSplit += w.tax; netSplit += w.net;
  }
  assert.equal(taxSplit, wLump.tax, `split tax ${taxSplit} = lump tax ${wLump.tax}`);
  assert.equal(netSplit, wLump.net, 'split net = lump net');
}

/* 7. Price promise, null guards, hire/fire/manager quote = charge. */
{
  const { s, biz } = setup('cafe'); month(s, biz, 4);
  const r = ops.setPrice(s, biz, 'coffee', 'up');
  assert.ok(r.ok, r.msg);
  assert.ok(!r.promised.includes('×1.000'), 'no fake x1.000 promise: ' + r.promised);
  assert.ok(r.promisedNumbers.priceMult > 1, 'price multiplier is the promised number');
  for (const fn of [() => ops.orderStock(s, null, 10), () => ops.setPrice(s, null, 'coffee', 'up'),
    () => ops.chooseSupplier(s, null, 'x'), () => ops.setOvertime(s, null, 'x'),
    () => ops.giveDayOff(s, null, 'x'), () => ops.spendMarketing(s, null, 'flyers')]) {
    assert.equal(fn().ok, false, 'missing business refused, not a crash');
  }
}
{
  const { s, biz } = setup('cafe'); month(s, biz, 4);
  const role = staffM.staffRolesForType(biz)[0];
  const wage = staffM.hireWageFor(s, biz, role, 1);
  const cash0 = s.money.cash;
  const hire = staffM.hireBusinessEmployee(s, biz, role);
  if (hire.ok) {
    assert.equal(cash0 - s.money.cash, wage, 'hire starting cost = quoted wage');
    const prompt = staffM.fireConfirmPrompt(s, biz, hire.employee.id);
    const cash1 = s.money.cash;
    const fire = staffM.fireBusinessEmployee(s, biz, hire.employee.id);
    assert.ok(fire.ok, fire.msg);
    assert.equal(cash1 - s.money.cash, fire.severance, 'severance charged exactly');
    assert.ok(prompt.includes(formatMoney(fire.severance, 'egy')), 'fire prompt names the severance charged');
  }
  const cand = mgr.managerShortlist(s, biz)[0];
  const cash2 = s.money.cash;
  const hm = mgr.hireManager(s, biz, cand);
  assert.ok(hm.ok, hm.msg);
  assert.equal(cash2 - s.money.cash, hm.hiringFee, 'manager hiring fee charged exactly');
}

/* 8. Branch quotes: franchise rent from the unit opening charges, and
   the close button quotes the salvage closing pays. */
{
  const { s, biz } = setup('cafe'); month(s, biz, 4);
  const html = branches.renderBranchesHtml(s, biz);
  const unit = branches.branchUnitFor(s, biz, 'Cairo', branches.BRANCH_TYPES.franchise_outlet);
  assert.ok(unit, 'branch unit resolves');
  assert.ok(html.includes(`you pay rent ${formatMoney(unit.monthlyRentLocal, 'egy')}`), 'franchise rent quote = unit opening charges');
  const opened = branches.openBranch(s, biz, 'Cairo');
  assert.ok(opened.ok, opened.msg);
  const branch = s.career.businesses.find(b => b.isBranch);
  branch.retainedCash = 50000;
  const html2 = branches.renderBranchesHtml(s, biz);
  assert.ok(html2.includes(`money from selling parts ${formatMoney(businessSalvage(branch), 'egy')} before leaving pay and unpaid bills`),
    'close quote = salvage, retained cash included');
}

console.log('Weak9-B operating: P&L rows sum exact, marketing delivers through the door and cannot print, stock charges once, overtime only wins back lost trade, reinvestment is spent, withdrawal tax cannot be split, branch quotes match charges.');
