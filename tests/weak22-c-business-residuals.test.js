/* Weak22-C business residuals.
   Measured before (Egypt fixtures, seed 99, takings = rev):
   - Big client / retainer / exclusive: fee 5% of rev, term net
     6 x (30% - 23%) = +42% of rev, worst case (leaves at term end)
     +42 - 5 - 2x15 = +7% of rev. Guaranteed positive, and renewal
     was free for ever. Consulting fixture: rev 187,872, fee 9,394.
   - Dead-stock clearance (retail_shop, rev 1,906,250): write-down
     95,313 (5%), promised gain 114,375 + 3 x 33,359 freed storage
     = 214,452, net +119,139 guaranteed every 6 months.
   - A shop/office tenant got the residential notice (Egypt 1
     month) — no commercial lease notice existed.
   - Crime was already bounded and is left alone: robbery chance at
     most 4% a month, loss at most 5% of the month's takings, so
     expected loss at most 0.2% of takings a month (businessSafety).
   After: a modelled 25% early cancellation (after two served
   months, same 2-month hole) makes the client worst case
   -5 + 2x7 - 30 = -21% of rev, expectation about +16% before
   renewal, and renewing costs the 5% fee again. A modelled 40%
   of clearances barely move (+2% of rev, no storage freed), worst
   case -3% of rev, expectation about +2.6% on the retail fixture.
   Shop/office leases carry their own commercial notice months
   (modelled), quoted and charged from one owner. Revenue and
   delivery/clearance prices are untouched; the risk is the
   client's and the stock's, not a bent price. */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const biz = await import('../src/systems/businessEngine.js');
const dec = await import('../src/systems/businessDecisions.js');
const mon = await import('../src/systems/businessMonthly.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const lawData = await import('../src/data/propertyLandlordData.js');
const safety = await import('../src/systems/businessSafety.js');
const ui = await import('../src/ui/propertyLandlord.js');

function fixture(type) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1980, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 45; S.year = 2025; S.month = 1;
  S.education.stage = 'completed';
  S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational'];
  S.money.cash = 100000000; S.money.savings = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  const r = biz.createBusiness(S, type, 'Probe ' + type, { mode: 'full_time' });
  assert.equal(r.ok, true, r.msg);
  return { S, b: r.biz };
}
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); C.quoteMode = true; return C; };
/* Settled clones: treated vs control (decision stripped), nine
   full months through computeBusinessMonthFull, quoteMode holding
   random events out of both. Returns summed net difference. */
function settledNetDiff(S, bizId, months = 9) {
  const T = clone(S), C = clone(S);
  const cb = C.career.businesses.find(x => x.id === bizId);
  cb.decisionEffects = []; cb.bigClient = null; cb.lastDecisionUsed = {};
  let net = 0;
  for (let i = 0; i < months; i++) {
    for (const X of [T, C]) { X.month++; if (X.month > 12) { X.month = 1; X.year++; } }
    const tb = T.career.businesses.find(x => x.id === bizId);
    net += mon.computeBusinessMonthFull(T, tb).net - mon.computeBusinessMonthFull(C, cb).net;
  }
  return net;
}
/* Exact decision-delta settlement on a plain record (the slice
   owner's own arithmetic, no catalogue/enterprise scaling). */
function decisionDeltas(type, id, force, months = 9) {
  const { S, b } = fixture(type);
  const plain = { ...b, enterprise: null, tech: null, decisionEffects: [], decisionLog: [],
    lastDecisionUsed: {}, bigClient: null, staff: b.staff || [] };
  const d = dec.decisionsForBusiness(S, plain).find(x => x.id === id);
  const c0 = S.money.cash;
  const ap = dec.applyDecision(S, plain, id, { force });
  assert.equal(ap.ok, true, ap.msg);
  const charged = c0 - S.money.cash;
  assert.equal(charged, d.cost, 'quote = charge');
  let revD = 0, costD = 0; const notes = [];
  for (let i = 0; i < months; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    const eff = dec.applyDecisionEffects(S, plain);
    /* catalogue trades take the slice as a door lever sized as the
       same share of takings; count it at that share */
    const leverShare = (eff.levers.footfallShare || 0) + (eff.levers.ticketShare || 0)
      + (eff.levers.conversionShare || 0) + (eff.levers.goodsShare || 0);
    revD += eff.revenueDelta + leverShare * plain.monthlyRev;
    costD += eff.costDelta; notes.push(...eff.notes);
  }
  return { S, b: plain, d, ap, charged, revD, costD, net: revD - costD - charged, notes };
}

/* ---- big client / retainer / exclusive: not guaranteed ---- */
for (const [type, id] of [['consulting', 'svc_big_client'],
    ['software_studio', 'consult_win_retainer'],
    ['prop_brokerage', 'agency_exclusive_listings']]) {
  const early = decisionDeltas(type, id, 'early-cancel');
  const rev = early.b.monthlyRev;
  assert.ok(early.d.effectText.includes('25% chance they cancel early'), 'card names the modelled risk: ' + early.d.effectText);
  assert.ok(early.d.effectText.includes('renewing costs'), 'card names the renewal fee');
  assert.equal(early.ap.promisedNumbers.earlyCancelChance, 0.25);
  assert.equal(early.ap.promisedNumbers.renewalFee, early.charged, 'renewal fee is the win fee again');
  /* worst case identity: -fee + 2 served months - 2 hole months */
  const p = early.ap.promisedNumbers;
  assert.ok(Math.abs(early.net - (-early.charged + 2 * (p.revenueDelta - p.costDelta) + 2 * p.earlyCancelRevenue)) <= rev * 0.002,
    `${id} early-cancel settled identity: ${early.net}`);
  assert.ok(early.net < 0, `${id} can now lose: net ${early.net} on takings ${rev}`);
  assert.ok(Math.abs(early.net / rev + 0.21) < 0.01, `${id} worst case about -21% of takings, got ${early.net / rev}`);
  assert.ok(early.notes.some(n => n.includes('cancelled early, after two months')), 'cancellation is told');
  assert.equal(early.b.bigClient, null, 'the client is gone after cancelling');

  const leaves = decisionDeltas(type, id, 'leaves');
  assert.ok(Math.abs(leaves.net - (-leaves.charged + 6 * (p.revenueDelta - p.costDelta) + 2 * p.leaveRevenue)) <= rev * 0.002,
    `${id} leaves-at-term settled identity: ${leaves.net}`);
  const stays = decisionDeltas(type, id, 'stays');
  /* renewal month charges the fee: 9 settled months = 6 term + 3
     renewed, cost carries the renewal fee once */
  assert.equal(stays.costD, 9 * p.costDelta + p.renewalFee, `${id} renewal fee charged in settled costs`);
  assert.ok(stays.notes.some(n => n.includes('Renewing cost')), 'renewal fee is told');
  /* expectation over the modelled branches is positive but bounded */
  const ev = 0.25 * early.net + 0.75 * (0.3 * leaves.net + 0.7 * (-stays.charged + 6 * (p.revenueDelta - p.costDelta)));
  assert.ok(ev > 0 && ev < rev * 0.25, `${id} expectation bounded, got ${ev / rev} of takings`);
}
/* settled full months: early cancellation settles worse than staying */
{
  const run = force => {
    const { S, b } = fixture('prop_brokerage');
    const c0 = S.money.cash;
    dec.applyDecision(S, b, 'agency_exclusive_listings', { force });
    return settledNetDiff(S, b.id) - (c0 - S.money.cash);
  };
  assert.ok(run('early-cancel') < run('stays'), 'settled clones: cancelling early settles worse than staying');
}

/* ---- dead-stock clearance: not free money ---- */
{
  const barely = decisionDeltas('retail_shop', 'retail_sell_dead_stock', 'barely');
  const rev = barely.b.monthlyRev;
  assert.ok(barely.d.effectText.includes('40% chance it barely moves'), 'card names the modelled risk');
  assert.equal(barely.ap.promisedNumbers.outcome, 'barely');
  assert.equal(barely.ap.promisedNumbers.upfrontCost, barely.charged, 'quote = charge');
  assert.ok(Math.abs(barely.net - (barely.ap.promisedNumbers.revenueDelta - barely.charged)) <= rev * 0.002,
    'barely settled identity: small takings, no storage saving, write-down gone');
  assert.ok(barely.net < 0, `clearance can now lose: net ${barely.net}`);
  assert.ok(Math.abs(barely.net / rev + 0.03) < 0.01, `worst case about -3% of takings, got ${barely.net / rev}`);
  const clears = decisionDeltas('retail_shop', 'retail_sell_dead_stock', 'clears');
  const p = clears.ap.promisedNumbers;
  assert.ok(Math.abs(clears.net - (p.revenueDelta - 3 * p.costDelta - clears.charged)) <= rev * 0.002, 'clears settled identity');
  assert.ok(clears.net > 0, 'a clearance that clears still pays');
  const ev = 0.4 * barely.net + 0.6 * clears.net;
  assert.ok(ev > 0 && ev < rev * 0.05, `clearance expectation bounded, got ${ev / rev} of takings`);
  /* settled full months on the catalogue shop */
  const run = force => {
    const { S, b } = fixture('retail_shop');
    const c0 = S.money.cash;
    dec.applyDecision(S, b, 'retail_sell_dead_stock', { force });
    return settledNetDiff(S, b.id) - (c0 - S.money.cash);
  };
  assert.ok(run('barely') < 0, 'settled clone: barely-moving clearance loses money');
  assert.ok(run('clears') > run('barely'), 'settled clone: clearing settles better than barely moving');
}

/* ---- commercial/shop lease notice distinct from residential ---- */
{
  for (const [country, row] of Object.entries(lawData.EVICTION_LAW)) {
    assert.ok(row.commercialNoticeMonths > row.noticeMonths,
      `${country}: commercial ${row.commercialNoticeMonths} > residential ${row.noticeMonths}`);
    assert.equal(lawData.leaseNoticeMonthsFor(country, 2026, true), row.commercialNoticeMonths);
    assert.equal(lawData.leaseNoticeMonthsFor(country, 2026, false), row.noticeMonths);
  }
  const life = kind => {
    const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 7, familyTier: 'middle' });
    ensureExtendedState(S);
    S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 50000000;
    S.activeScene = null; S.sceneQueue = [];
    const v = { id: 'v1', name: kind === 'shop' ? 'Shop' : 'Flat', shape: kind === 'shop' ? 'shop' : 'apartment',
      kind, country: 'egy', city: 'Cairo', areaM2: 100, bedrooms: 2, bathrooms: 1, rooms: 4,
      finishing: 'standard', nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: 2026,
      conditionPct: 95, furnishedRooms: {}, upgrades: [], rentedOut: true, tenantMode: 'long_term', landlord: null };
    S.housing.properties = [v]; S.housing.mode = 'rent'; S.housing.currentHomeId = 'elsewhere';
    assert.equal(landlord.openTenantSearch(S, v).ok, true);
    const signed = landlord.signTenantCandidate(S, v, 0, { postNow: true });
    assert.equal(signed.ok, true, signed.msg);
    v.landlord.lease.monthsLeft = 12;
    return [S, v];
  };
  const [Sf, flat] = life('flat');
  const flatNotice = landlord.endTenancy(Sf, flat, 'you ended the rental contract');
  assert.equal(flatNotice.noticeMonths, 1, 'Egypt home notice stays 1 month');
  const [Ss, shop] = life('shop');
  /* the button quotes the commercial notice before the tap */
  const html = ui.renderLandlordSectionHtml(Ss);
  assert.ok(html.includes("3 months' commercial lease notice (modelled estimate)"), 'button quotes commercial notice');
  const shopNotice = landlord.endTenancy(Ss, shop, 'you ended the rental contract');
  assert.equal(shopNotice.noticeMonths, 3, 'Egypt shop notice is 3 months, not the home 1');
  assert.equal(shopNotice.commercial, true);
  assert.ok(shopNotice.msg.includes('commercial lease notice (modelled estimate)'), shopNotice.msg);
  assert.ok(shop.landlord.tenant, 'shop tenant stays through commercial notice');
  /* rent due and tenant present for the full commercial period */
  for (let i = 0; i < 2; i++) {
    Ss.month++; landlord.tickLandlordMonth(Ss, shop);
    assert.ok(shop.landlord.tenant, `shop tenant still there in notice month ${i + 1}`);
  }
  Ss.month++; landlord.tickLandlordMonth(Ss, shop);
  assert.equal(shop.landlord.tenant, null, 'shop tenant leaves when commercial notice runs out');
  /* court route quotes the same commercial notice */
  const [Se, shop2] = life('shop');
  const refusal = landlord.startEviction(Se, 'v1');
  assert.equal(refusal.ok, false);
  assert.ok(refusal.msg.includes('Give notice instead: 3 months here for a commercial lease (modelled estimate)'), refusal.msg);
  landlord.setTenancyArrearsLocal(Se, shop2, shop2.landlord.tenant, 5000);
  const evict = landlord.startEviction(Se, 'v1');
  assert.equal(evict.ok, true, evict.msg);
  assert.equal(shop2.landlord.tenant.eviction.months,
    3 + lawData.evictionLawFor('egy', 2026).courtMonths, 'court months carry commercial notice');
}

/* ---- crime: single-month expected loss already bounded ---- */
{
  for (const skill of [0, 25, 50, 75, 100]) {
    const b = { staff: skill ? [{ role: 'security', skill }] : [] };
    const r = safety.robberyRisk(b, 100000);
    assert.ok(r.chance <= 0.04, `robbery chance bounded at skill ${skill}: ${r.chance}`);
    assert.ok(r.share <= 0.05, `robbery share bounded at skill ${skill}: ${r.share}`);
    assert.ok(r.expected <= 200, `expected loss at most 0.2% of takings at skill ${skill}: ${r.expected}`);
    assert.equal(r.loss, Math.round(100000 * r.share), 'loss is the quoted share of takings');
  }
}

console.log('weak22-c business residuals: client worst case -21% of takings (was +7% guaranteed), '
  + 'clearance worst case -3% (was +6.25% guaranteed on the retail fixture), '
  + 'commercial notice distinct in every country (Egypt shop 3 vs home 1), '
  + 'robbery expected loss at most 0.2% of a month\'s takings; settled clones agree.');
