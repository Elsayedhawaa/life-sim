import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { convertCurrency } from '../src/data/economy.js';
import { getCountry } from '../src/data/countries.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';

/* v652 - A SHOP'S BOOK IS CONVERTED WHERE ITS LINES ARE POSTED. v577 (219a7285) put the repatriation sentence on the
   shop-abroad month but left the three lines it describes in the shop's own money, so every household with a shop
   abroad was charged its costs and tax as if they were home money and its revenue was booked unconverted. Here the
   revenue, the costs and the tax each go through one conversion on the way into the household, the label keeps the
   shop's currency code, and the sentence prints the same figure the cash moved. */
function month(home, book, year, rev, cost) {
  const s = createNewLifeState({ country: home, seed: 77 }); ensureExtendedState(s);
  s.year = year; s.month = 2; s.player.age = 32; s.money.cash = 1e7; s.money.savings = 0;
  const b = { id: 'fx', name: 'FX Shop', country: book, figuresCurrency: book, monthlyRev: rev, monthlyCost: cost,
    capitalInvested: 100000, staff: [], debtLocal: 0,
    premises: { kind: 'rented', label: 'Shop', conditionPct: 90, valueLocal: 100000, monthlyRentLocal: 0, leaseMonthsLeft: 24 } };
  s.career.businesses = [b]; s.career.business = b;
  const a = structuredClone(s), ctl = structuredClone(s); ctl.career.businesses = []; ctl.career.business = null;
  a.month++; ctl.month++;
  const before = a.money.cash, ctlBefore = ctl.money.cash;
  settleHouseholdMonth(a); settleHouseholdMonth(ctl);
  const pl = a.career.businesses[0].lastPL;
  const home2 = v => Math.round(convertCurrency(v, book, home, a.year));
  /* v676c (parent ruling, 5 Dec 2026): the repatriation sentence is no longer a journal line. It lives on the month record, and
     the shop's Months row prints it. The same facts are asserted from there: the book figure, its currency, and the rate it came
     over at. Updated for that rule, not a fault fixed. */
  const cur = (c) => { try { return getCountry(c).currency; } catch (_) { return String(c || '').toUpperCase(); } };
  const remit = pl.remittance || {};
  const sentence = remit.book ? `${Math.round(remit.book).toLocaleString('en-US')} ${cur(remit.bookCur)} at ${Number(remit.fx).toFixed(4)} ${cur(remit.homeCur)} to the ${cur(remit.bookCur)}` : '';
  return { delta: (a.money.cash - before) - (ctl.money.cash - ctlBefore), pl, remit, posted: home2(pl.revenue) - home2(pl.costs) - home2(pl.tax),
    sentence,
    inJournal: (a.journal || []).some(j => /sent home|lost /.test(String(j.text || ''))),
    ledger: (a.ledger || []).slice(0, 12) };
}

/* Both years: his 1997 save runs at about 5.3 EGP to the GBP, a 2026 life at about 71.6, so a rate looked up for the
   wrong year cannot pass unnoticed. */
for (const year of [1997, 2026]) {
  { /* a GBP shop under an EGP household: the cash is the three converted lines, and the sentence says that number */
    const r = month('egy', 'gbr', year, 50000, 40000);
    assert.ok(r.pl.net > 0, 'the shop trades at a profit');
    assert.equal(r.delta, r.posted, year + ': the household is moved by the converted revenue less converted costs and tax');
    assert.ok(r.delta > 10000, year + ': a month of 7,047 GBP is not booked as 7,047 EGP: ' + r.delta);
    assert.match(r.sentence, /GBP at [\d.]+ EGP to the GBP/, year + ': the sentence keeps the book currency and prints the rate');
    assert.ok(r.sentence.includes(r.pl.net.toLocaleString('en-US') + ' GBP at'), year + ': the sentence names the book figure: ' + r.sentence);
    assert.equal(Math.round(r.remit.home), r.delta, year + ': the month record carries what the cash did: ' + JSON.stringify(r.remit));
    assert.ok(!r.inJournal, year + ': the remittance is not in his life journal');
  }
  { /* the same shop at home is unchanged: no conversion, the old number exactly */
    const r = month('egy', 'egy', year, 50000, 40000);
    assert.equal(r.delta, r.pl.net, year + ': an EGP shop under an EGP household moves exactly its net');
  }
  { /* the inverse: an EGP shop under a GBP household was the same bug the other way */
    const r = month('gbr', 'egy', year, 50000, 40000);
    assert.equal(r.delta, r.posted, year + ': the household is moved by the converted lines');
    assert.match(r.sentence, /EGP at [\d.]+ GBP to the EGP/, year + ': the sentence keeps EGP and prints the rate');
    assert.ok(r.sentence.includes(r.pl.net.toLocaleString('en-US') + ' EGP at'), year + ': the sentence names the book figure: ' + r.sentence);
    assert.equal(Math.round(r.remit.home), r.delta, year + ': the month record carries what the cash did');
  }
  { /* a loss month abroad: the household pays the loss once, in home money, and nothing is paid twice */
    const r = month('egy', 'gbr', year, 20000, 40000);
    assert.ok(r.pl.net < 0, year + ': the month is a loss');
    assert.equal(r.delta, r.posted, year + ': the household is charged the converted lines once');
    assert.ok(r.delta < 0 && r.delta > -1e7, year + ': the loss is real but not the whole shop: ' + r.delta);
    const costLine = r.ledger.map(l => l.label || '').find(t => /^Business costs, FX Shop/.test(t)) || '';
    assert.match(costLine, /GBP/, year + ': the costs line keeps the shop currency: ' + costLine);
    assert.match(costLine, / at [\d.]+\b/, year + ': the costs line prints the rate: ' + costLine);
  }
}
console.log('v652 business figures currency ok');
