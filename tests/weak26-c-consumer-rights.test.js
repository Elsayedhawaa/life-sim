/* Weak26 slice C: consumer rights & scams.
   Before (measured on 5f8466b4): warranty, chargeback and identity
   theft existed in zero files; the only cooling-off in the tree was
   the personal-loan wait, and the only scam was a hawala broker /
   broker-fraud lawsuit. A car, fridge or phone carried no warranty,
   a faulty purchase had no claim, an online order could not be sent
   back, and a fraudulent card charge had no dispute. All figures
   added here are modelled and labelled so on screen. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const cr = await import('../src/systems/consumerRights.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const WASHER = 'sh_331'; /* Bosch 8kg Front-Load Washer, appliances */

/* 1. Warranty stamped on major purchases, by country and era. */
{
  const S = mk('deu');
  assert.equal(cls.purchaseShopCatalogItem(S, WASHER, 'cash').msg, 'Bought Bosch 8kg Front-Load Washer!');
  assert.equal(S.consumer.purchases.length, 1, 'the washer purchase is on the consumer record');
  assert.equal(S.consumer.purchases[0].kind, 'appliance');
  assert.equal(S.consumer.purchases[0].warrantyMonths, 24, 'a German appliance carries the modelled 24-month warranty');
  const S2 = mk('usa');
  cls.purchaseShopCatalogItem(S2, WASHER, 'cash');
  assert.equal(S2.consumer.purchases[0].warrantyMonths, 12, 'a USA appliance carries the modelled 12-month warranty');
  assert.equal(cr.warrantyMonthsFor(mk('deu', { year: 1970 }), 'appliance'), 12,
    'before modern consumer law the modelled warranty is half as long');
  assert.equal(cr.warrantyKindForCategory('furniture'), null, 'furniture carries no warranty here');
  assert.equal(cr.warrantyKindForCategory('phone'), 'electronics');
}

/* 2. A car carries its warranty; a used car the short cover. */
{
  const S = mk('egy', { year: 2021, age: 23 });
  S.drivingLicence = { valid: true, expiresYear: 2100, country: 'egy' };
  S.insurance.auto = true; S.insurance.autoTier = 'tp';
  S.career.job = { monthlyGross: 1000000 };
  const r = cls.buyShowroomCar(S, 'car_150', false);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.consumer.purchases[0].kind, 'car');
  assert.equal(S.consumer.purchases[0].priceLocal, 600000);
  assert.equal(S.consumer.purchases[0].warrantyMonths, 36, 'a new car in Egypt carries the modelled 36-month warranty');
  assert.equal(cr.warrantyMonthsFor(S, 'car', { used: true }), 6, 'a used car carries the modelled 6-month cover');
  const d = cr.recordDefect(S, S.consumer.purchases[0].id, { fault: 'the gearbox started slipping between gears' });
  assert.equal(cr.warrantyClaimQuote(S, d.id, 'refund').refundLocal, 600000,
    'an early car fault refunds the full price before any use deduction');
  assert.equal(cr.claimWarranty(S, d.id, 'replace').msg,
    'Replaced free under warranty: a new Peugeot 508 (Base) stands in place of the faulty one (the gearbox started slipping between gears). The warranty still runs to June 2024 (modelled); a replacement does not restart it.');
  assert.equal(S.cars.length, 1, 'replacement keeps exactly one car');
}

/* 3. Defect claim: free repair, quote = charge, once per defect. */
{
  const S = mk('deu');
  cls.purchaseShopCatalogItem(S, WASHER, 'cash');
  const cash0 = S.money.cash;
  const d = cr.recordDefect(S, S.consumer.purchases[0].id, { fault: 'the motor stopped mid-cycle' });
  const q = cr.warrantyClaimQuote(S, d.id, 'repair');
  assert.deepEqual([q.ok, q.chargeLocal, q.refundLocal], [true, 0, 0], 'a warranty repair quotes zero');
  assert.equal(cr.claimWarranty(S, d.id, 'repair').msg,
    'Repaired free under warranty: your Bosch 8kg Front-Load Washer is fixed (the motor stopped mid-cycle). The warranty still runs to June 2027 (modelled); a repair does not extend it.');
  assert.equal(S.money.cash, cash0, 'the free repair charged exactly its quote: nothing');
  assert.equal(cr.claimWarranty(S, d.id, 'repair').msg,
    'That fault was already claimed once. One claim per fault, so nothing more is owed on it.',
    'the same defect cannot be claimed twice');
  assert.equal(cr.recordDefect(S, S.consumer.purchases[0].id, {}), null,
    'no second fault lands inside the six-month quiet spell after a claim');
}

/* 4. Wear is excluded; a paid repair quotes and charges the same. */
{
  const S = mk('usa');
  cls.purchaseShopCatalogItem(S, WASHER, 'cash');
  const d = cr.recordDefect(S, S.consumer.purchases[0].id, { wear: true, fault: 'the door seal perished and started to weep' });
  assert.equal(cr.claimWarranty(S, d.id, 'repair').msg,
    'Wear is not a defect: the door seal perished and started to weep. The warranty does not cover wear, so the seller owes nothing; a repair at your cost is about 84 USD (modelled).');
  const q = cr.paidRepairQuote(S, d.id);
  assert.equal(q.chargeLocal, 84, 'the paid repair quote is 30% of the 280 USD price');
  const cash0 = S.money.cash;
  assert.equal(cr.payForRepair(S, d.id).msg,
    'Repaired at your cost: 84 USD (modelled) fixed your Bosch 8kg Front-Load Washer (the door seal perished and started to weep). Wear was never the seller\u2019s bill.');
  assert.equal(cash0 - S.money.cash, q.chargeLocal, 'the paid repair charged exactly its quote');
  assert.equal(cr.payForRepair(S, d.id).ok, false, 'the same wear cannot be repaired twice on one record');
}

/* 5. Refund surrenders the item; late first fault repairs instead. */
{
  const S = mk('usa');
  cls.purchaseShopCatalogItem(S, WASHER, 'cash');
  const cash0 = S.money.cash;
  const d = cr.recordDefect(S, S.consumer.purchases[0].id, { fault: 'the motor stopped mid-cycle' });
  assert.equal(cr.warrantyClaimQuote(S, d.id, 'refund').refundLocal, 280);
  assert.equal(cr.claimWarranty(S, d.id, 'refund').msg,
    'Refunded under warranty: you handed back the Bosch 8kg Front-Load Washer (the motor stopped mid-cycle) and got 280 USD back. The car or item is gone; keeping both was never on offer.');
  assert.equal(S.money.cash - cash0, 280, 'the refund paid exactly its quote');
  assert.equal(S.inventory.length, 0, 'the refunded item is surrendered, so no farm');

  const S2 = mk('deu');
  cls.purchaseShopCatalogItem(S2, WASHER, 'cash');
  S2.year = 2026; S2.month = 6; /* 12 months in, inside the 24-month warranty */
  const d2 = cr.recordDefect(S2, S2.consumer.purchases[0].id, { fault: 'the pump leaked across the floor' });
  assert.equal(cr.claimWarranty(S2, d2.id, 'refund').msg,
    'A refund is for a fault in the first 6 months or a second fault after a claim (modelled). This fault came later and is the first, so the seller repairs or replaces it free instead.');
  assert.equal(cr.claimWarranty(S2, d2.id, 'repair').ok, true, 'the late first fault still repairs free');
  S2.month = 12; /* past the quiet spell, still in warranty */
  const d3 = cr.recordDefect(S2, S2.consumer.purchases[0].id, { fault: 'the control board died and the panel went dark' });
  assert.ok(d3, 'a second fault can land after the quiet spell');
  assert.equal(cr.warrantyClaimQuote(S2, d3.id, 'refund').ok, true,
    'a second fault after a claim earns the refund route');
}

/* 6. Out of warranty: no claim, paid repair only. */
{
  const S = mk('usa');
  cls.purchaseShopCatalogItem(S, WASHER, 'cash');
  S.year = 2027; /* 12-month warranty ran out June 2026 */
  const d = cr.recordDefect(S, S.consumer.purchases[0].id, { fault: 'the motor stopped mid-cycle' });
  assert.equal(cr.claimWarranty(S, d.id, 'repair').msg,
    'The warranty on the Bosch 8kg Front-Load Washer ran out in June 2026 (modelled). A repair at your cost is about 84 USD.');
  assert.equal(cr.paidRepairQuote(S, d.id).ok, true);
}

/* 7. Cooling-off: era-gated online shopping, return loses money. */
{
  const S = mk('egy', { year: 2010 });
  const cash0 = S.money.cash;
  assert.equal(cls.purchaseShopCatalogItem(S, WASHER, 'cash', { channel: 'online' }).msg,
    'Online shopping has not reached here yet in 2010 (modelled from 2012), so this can only be bought in a shop, with no cooling-off return.');
  assert.equal(S.money.cash, cash0, 'the refused online order charged nothing');

  const S2 = mk('usa');
  const before = S2.money.cash;
  assert.equal(cls.purchaseShopCatalogItem(S2, WASHER, 'cash', { channel: 'online' }).msg,
    'Ordered Bosch 8kg Front-Load Washer online for 286 USD with delivery. You can send it back inside the cooling-off window (modelled 14 days) from Finance, under Consumer rights.');
  assert.equal(before - S2.money.cash, 286, 'the online charge is price 280 plus modelled delivery 6');
  const q = cr.coolingOffReturnQuote(S2, S2.consumer.purchases[0].id);
  assert.deepEqual([q.refundLocal, q.shippingLocal], [272, 8], 'the return refunds the price less return postage');
  assert.equal(cr.returnOnlinePurchase(S2, S2.consumer.purchases[0].id).msg,
    'Sent back inside the cooling-off window: the Bosch 8kg Front-Load Washer went back and 272 USD came back to you, after 8 USD return postage (modelled). The item is gone.');
  assert.equal(S2.inventory.length, 0);
  assert.ok(S2.money.cash < before, 'buying online and returning nets a loss, never a profit');
  assert.equal(cr.returnOnlinePurchase(S2, S2.consumer.purchases[0].id).msg,
    'That purchase was already sent back once.');

  const S3 = mk('usa');
  cls.purchaseShopCatalogItem(S3, WASHER, 'cash');
  assert.equal(cr.returnOnlinePurchase(S3, S3.consumer.purchases[0].id).msg,
    'The Bosch 8kg Front-Load Washer was bought in a shop, not online, so there is no cooling-off return on it (modelled). A fault inside its warranty is claimed instead.');
  const S4 = mk('usa');
  cls.purchaseShopCatalogItem(S4, WASHER, 'cash', { channel: 'online' });
  S4.month = 9; /* three months on: window closed */
  assert.equal(cr.returnOnlinePurchase(S4, S4.consumer.purchases[0].id).msg,
    'The cooling-off window on the Bosch 8kg Front-Load Washer has closed (modelled 14 days from delivery). It can still be claimed on if it develops a fault inside its warranty.');
}

/* 8. Chargeback: fraud only, inside its window, once. */
{
  const S = mk('gbr');
  S.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 1000, apr: 0.2, cashbackRate: 0, country: 'gbr' }];
  const inc = cr.recordScamIncident(S, 'card_fraud', 10000);
  assert.equal(S.creditCards[0].balance, 11000, 'the fraudulent charge lands on the card');
  const q = cr.chargebackQuote(S, inc.transactionId);
  assert.deepEqual([q.share, q.recoveredLocal], [0.85, 8500], 'the modelled UK recovery share is 85%');
  assert.equal(cr.disputeCardCharge(S, inc.transactionId).msg,
    'Chargeback won: the bank reversed 8,500 GBP of the 10,000 GBP fraudulent charge (about 85% here in this era, modelled). The rest is gone; the card itself stays frozen until new plastic arrives if you froze it.');
  assert.equal(S.creditCards[0].balance, 2500, 'the reversal came off the card balance');
  assert.equal(cr.disputeCardCharge(S, inc.transactionId).msg,
    'That charge was already disputed once. One dispute per charge.');

  const S2 = mk('usa');
  S2.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'usa' }];
  cls.purchaseShopCatalogItem(S2, WASHER, 'card', { cardId: 'cc1' });
  assert.equal(cr.disputeCardCharge(S2, S2.consumer.transactions[0].id).msg,
    'The 280 USD charge for Bosch 8kg Front-Load Washer is one you made yourself, so there is no chargeback on it. A chargeback is for fraud, not for shopping you regret.',
    'your own shopping has no chargeback on it');

  const S3 = mk('gbr');
  S3.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'gbr' }];
  const late = cr.recordScamIncident(S3, 'card_fraud', 5000);
  S3.month = 10; /* four months on: window closed */
  assert.equal(cr.disputeCardCharge(S3, late.transactionId).msg,
    'The dispute window on that charge closed 2 months after it landed (modelled). The bank will not reopen it now.');
}

/* 9. Identity theft: loss, credit hit, freeze, recovery by country. */
{
  for (const [country, share, recovered] of [['egy', 0.55, 55000], ['gbr', 0.95, 95000]]) {
    const S = mk(country);
    S.money.creditScore = 700;
    const inc = cr.recordScamIncident(S, 'identity_theft', 100000);
    assert.equal(S.money.cash, 4900000, `${country}: the loss left the account`);
    assert.equal(S.money.creditScore, 655, `${country}: identity theft knocks 45 points off the score`);
    assert.equal(cr.freezeAccounts(S).msg,
      'Accounts frozen until August 2025 (modelled): your cards will not work while new ones are issued, and no new credit can be opened in your name. It costs nothing to freeze; the cost is two months without a working card.');
    const q = cr.recoveryQuote(S, inc.id);
    assert.deepEqual([q.share, q.recoveredLocal], [share, recovered],
      `${country}: a prompt freeze lifts the modelled recovery share to ${share}`);
    const cash0 = S.money.cash;
    const r = cr.recoverFromScam(S, inc.id);
    assert.equal(r.ok, true, r.msg);
    assert.equal(S.money.cash - cash0, recovered - q.chargeLocal,
      `${country}: recovery paid its quote less its paperwork charge`);
    assert.equal(S.money.creditScore, 685, `${country}: most of the credit hit came back, not all of it`);
    assert.equal(cr.recoverFromScam(S, inc.id).msg,
      'That incident was already settled once. The bank does not pay twice on one loss.');
  }
  assert.equal(cr.recoveryShareFor('gbr', 1985), 0.51, 'an earlier era recovers a smaller share');
  assert.equal(cr.recoveryShareFor('egy', 2025), 0.45);
}

/* 10. A freeze really blocks card spending through the buy core. */
{
  const S = mk('gbr');
  S.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'gbr' }];
  cr.freezeAccounts(S);
  assert.equal(cls.purchaseShopCatalogItem(S, WASHER, 'card', { cardId: 'cc1' }).msg,
    'Your accounts are frozen after fraud (modelled): cards will not work until new ones are issued. Pay cash, or wait for the freeze to lift.');
  assert.equal(S.inventory.length, 0, 'the frozen card bought nothing');
  assert.equal(cr.freezeAccounts(S).msg,
    'Your accounts are already frozen until August 2025 (modelled). Cards stay blocked until then.');
}

/* 11. Prevention: era-gated, priced, monthly charge, lapse. */
{
  assert.equal(cr.buyProtection(mk('usa', { year: 2004 }), 'password_manager').msg,
    'Password manager does not exist yet in 2004 (modelled from 2005).');
  const S = mk('usa');
  const cash0 = S.money.cash;
  assert.equal(cr.buyProtection(S, 'credit_monitoring').msg,
    'Credit monitoring and alerts is on for 12 USD a month (modelled), charged monthly until you cannot pay it. New credit in your name pings you the same week, not at the first bill. Scam and identity-theft odds fall by about 40% while it runs (modelled).');
  assert.equal(cash0 - S.money.cash, 12, 'the first month charged exactly its quote');
  assert.equal(cr.protectionRiskFactor(S), 0.6);
  assert.ok(cr.scamMonthlyChance(S) < cr.scamMonthlyChance(mk('usa')),
    'prevention cuts the monthly scam chance');
  S.month = 7;
  const cash1 = S.money.cash;
  cr.tickConsumerMonthly(S);
  assert.equal(cash1 - S.money.cash, 12, 'the subscription charges monthly in the tick');
  S.month = 8; S.money.cash = 0;
  cr.tickConsumerMonthly(S);
  assert.equal(S.consumer.protection.credit_monitoring, undefined, 'an unpaid subscription lapses');
  const S2 = mk('usa', { year: 1970 });
  assert.equal(cr.buyProtection(S2, 'shredder').ok, true, 'the shredder exists in 1970');
  assert.equal(cr.buyProtection(S2, 'shredder').msg,
    'Shredder and locked paper file is already in place. Paying twice buys nothing.');
}

/* 12. Old-save safety: no record, and a malformed one, both repair. */
{
  const S = mk('usa');
  delete S.consumer;
  ensureExtendedState(S);
  assert.deepEqual(S.consumer.purchases, [], 'an old save gains an empty record, nothing invented');
  S.consumer = 'junk';
  assert.deepEqual(cr.ensureConsumer(S).incidents, []);
  S.consumer = { purchases: [{ id: 'pur_x' }, null, { id: 'pur_y', refId: 'inv_1', priceLocal: -5 }], defects: 'no', protection: [] };
  const c = cr.ensureConsumer(S);
  assert.deepEqual([c.purchases.length, c.defects.length], [0, 0], 'malformed rows are dropped, not trusted');
  assert.equal(cr.consumerSummary(S).totalLostLocal, 0);
}

/* 13. Rendered buttons: finance card and shop row read the quotes. */
{
  const S = mk('usa');
  cls.purchaseShopCatalogItem(S, WASHER, 'cash', { channel: 'online' });
  cr.recordDefect(S, S.consumer.purchases[0].id, { fault: 'the motor stopped mid-cycle' });
  S.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'usa' }];
  cr.recordScamIncident(S, 'card_fraud', 4000);
  const html = views.renderFinanceTabHtml(S, {});
  const text = strip(html);
  assert.ok(html.includes('data-panel="fin-consumer"'), 'the consumer card renders on Finance');
  assert.ok(text.includes('Bosch 8kg Front-Load Washer: warranty to June 2026, 12 months left (modelled)'),
    'the warranty reads back with its modelled end');
  for (const action of ['consumer-claim', 'consumer-return', 'consumer-dispute', 'consumer-freeze', 'consumer-protect'])
    assert.ok(html.includes(`data-action="${action}"`), `the ${action} button is rendered`);
  assert.ok(text.includes('Repair free under warranty'), 'the free repair button is labelled plainly');
  assert.ok(text.includes('Send it back · 272 USD back after return postage (modelled)'),
    'the return button prints the quoted refund');
}

console.log('weak26-c consumer rights: all assertions passed');
