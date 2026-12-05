// P4 (play tester, May 1998 save, pin af5bffd0): the three leases on his save.
// (a) A lease from an older save carries no signed rent, so the rent in force used to be re-read from the market every tick and the
//     villa's rent fell from the 63,624 the journal says he renewed at to 32,657 with nothing said. It is frozen at the rent being
//     charged at that moment, written once into the lease, and said once.
// (b) The arrears line said the arrears "stand at X and stop there: held at six months of the rent, Y", which reads as if the balance
//     were Y. The cap only limits what can be ADDED. His balances sit 2.3x and 7.7x above the cap, so the line now says the balance
//     and what the cap does to it.
// (c) Two leases sat at "0 months left" for months with a renewal unanswered. The answer is awaited one further month, said on the
//     card, and then the tenant leaves and the home goes void, with a line.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { normalizeLandlordState, effectiveMonthlyRentLocal, effectiveMonthlyRentNative, arrearsCeilingLocal, freezeLeaseRents } from '../src/systems/propertyLandlord.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

/* His save's three leases, as they are in it: no rentNative on any of them, one tenant out of work with arrears far above the cap,
   two leases at 0 months with the renewal offered and unanswered. */
function saveLike() {
  const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly'; S.money.cash = 2197204;
  const tenant = (over) => ({ personId: 'p_' + Math.random().toString(36).slice(2, 7), name: 'T', jobTitle: 'Driver', employer: 'E', monthlyIncomeLocal: 40000, reliability: 70, relationship: 50, monthsHere: 6, lateMonths: 0, arrearsLocal: 0, arrearsNoted: false, jobLost: false, graceMonthsLeft: 0, eviction: null, ...over });
  const prop = (id, name, country, t, lease) => ({ id, name, shape: 'villa', country, valueLocal: 2000000, nativeValue: 2000000, valueBaseLocal: 2000000, rentedOut: true, tenantMode: 'long_term', conditionPct: 60,
    landlord: { tenant: t, deposit: { months: 1, amountLocal: 1000, held: true, returnedLocal: 0, keptLocal: 0 }, lease, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 3, baseValueLocal: 2000000, depositSettlement: null } });
  S.housing.properties = [
    prop('prop_84', 'Terrace', 'gbr', tenant({ name: 'Sophie Turner', jobLost: true, lateMonths: 6, arrearsLocal: 536702, arrearsNoted: true }), { termMonths: 12, monthsLeft: 0, count: 1, renewalOffered: true }),
    prop('prop_275', 'Notting Hill', 'gbr', tenant({ name: 'Luke Walker', lateMonths: 5 }), { termMonths: 12, monthsLeft: 0, count: 1, renewalOffered: true }),
    prop('prop_1751', 'Villa', 'egy', tenant({ name: 'Karim Soliman', lateMonths: 8, arrearsLocal: 446698, arrearsNoted: true }), { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false }),
  ];
  /* a3 - each tenancy's arrears stand at the rent its home is charged, in the player's money: that is the rent a cap is six
     months of. */
  S.housing.properties.forEach(p => { const t = p.landlord && p.landlord.tenant; if (t) t.arrearsBookedRentLocal = effectiveMonthlyRentLocal(S, p); });
  return S;
}

/* v676b (parent ruling, 5 Dec 2026): the load's own words are repairs, so they are kept in the repair log rather than the
   month feed. The guarantee each check below was written for is unchanged and is asserted against that log. Updated for that
   rule, not a fault fixed. */
/* (a) every lease gets its rent frozen once, written into the lease, and said once. */
{
  const S = saveLike();
  settleHouseholdMonth(S);
  for (const p of S.housing.properties) {
    const L = normalizeLandlordState(S, p);
    assert.ok(Number(L.lease.rentNative) > 0, `${p.name}: the lease carries the rent it is charging`);
    assert.ok(L.lease.legacyRentFrozen, `${p.name}: the freeze is recorded on the lease`);
    /* a4 - WHERE THE LINE GOES. A lease still running carries a rent he acts on for the rest of the term, so its line is in
       the journal; a lease that has already run out is waiting on its renewal card, which re-prices it anyway, so its freeze
       is bookkeeping and goes in the repair log. */
    const startsWith = e => String(e.text).startsWith(`The rent on ${p.name} is fixed at`);
    const inJournal = (S.journal || []).filter(startsWith);
    const inRepair = (S.repairLog || []).filter(startsWith);
    const running = Number(L.lease.monthsLeft) > 0;
    assert.equal(inJournal.length + inRepair.length, 1, `${p.name}: one line says the rent is fixed`);
    assert.equal(inJournal.length, running ? 1 : 0, `${p.name}: a running lease is said in the journal`);
    assert.equal(inRepair.length, running ? 0 : 1, `${p.name}: a lease that has run out is said in the repair log`);
    const line = inJournal[0] || inRepair[0];
    assert.match(String(line.text), /for the rest of this lease/, `${p.name}: the line says it holds to the end of the lease`);
    assert.ok(String(line.text).includes(String(Math.round(effectiveMonthlyRentLocal(S, p))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')), `${p.name}: the line names the rent being charged`);
  }
  const all = S => [...(S.journal || []), ...(S.repairLog || [])].filter(e => /is fixed at .* for the rest of this lease/.test(String(e.text)));
  assert.equal(all(S).length, 3, 'one line per lease, not one per month');
  S.month += 1;
  settleHouseholdMonth(S);
  assert.equal(all(S).length, 3, 'and it is never said again');
}

/* (a2) the load path freezes the same way: reading the save freezes each legacy lease at the rent in force and says it once, so a
   player who only opens the game still sees the rent stop moving and hears why. */
{
  const S = saveLike();
  const before = S.housing.properties.map(p => effectiveMonthlyRentLocal(S, p));
  /* v676bc - THE LOAD PASS FREEZES AT THE CHARGE ON FILE, NEVER AT A MARKET READ. A lease that carries the rent it last charged is
     frozen at that figure when the save is read; a lease that carries nothing is left to the month tick, which has the charge in
     hand. Both halves are asserted, because the second is the one that used to reach for effectiveMonthlyRentNative. */
  assert.equal(freezeLeaseRents(S), 0, 'nothing is frozen by the load pass while no lease carries a last charge');
  assert.ok(S.housing.properties.every(p => normalizeLandlordState(S, p).lease.rentNative === undefined), 'and no lease is signed off a market read');
  S.housing.properties.forEach(p => { normalizeLandlordState(S, p).lastRentNative = Math.round(effectiveMonthlyRentNative(S, p)); });
  const n = freezeLeaseRents(S);
  assert.equal(n, 3, 'all three legacy leases are frozen when the save is read, at the rent each last charged');
  S.housing.properties.forEach((p, i) => {
    const L = normalizeLandlordState(S, p);
    assert.equal(Math.round(effectiveMonthlyRentLocal(S, p)), before[i], `${p.name}: the rent does not move when it is frozen`);
    assert.ok(Number(L.lease.rentNative) > 0, `${p.name}: the lease now carries its rent`);
    const said = [...(S.journal || []), ...(S.repairLog || [])].filter(e => String(e.text).startsWith(`The rent on ${p.name} is fixed at`));
    assert.equal(said.length, 1, `${p.name}: said once on load`);
  });
  assert.equal(freezeLeaseRents(S), 0, 'a second read freezes nothing and says nothing');
}

/* (b) the arrears line names the balance and says what the cap does, and does not claim the balance is the cap. */
{
  const S = saveLike();
  const villa = S.housing.properties[2];
  const t = normalizeLandlordState(S, villa).tenant;
  const ceiling = arrearsCeilingLocal(S, villa);
  assert.ok(t.arrearsLocal > ceiling, 'his villa balance really is above the cap');
  settleHouseholdMonth(S);
  const line = (S.journal || []).find(e => /arrears on Villa stand at/.test(String(e.text)));
  assert.ok(line, 'the arrears line is written');
  const text = String(line.text);
  assert.ok(!/and stop there/.test(text), 'the line no longer claims the balance stops at the cap');
  assert.ok(/No more rent will be added while they are at or above six months of the rent this home was charged then/.test(text), 'it says what the cap does');
  assert.ok(/the balance itself does not shrink on its own/.test(text), 'it says the balance does not shrink by itself');
}

/* (c) a renewal waiting for the player says so on the card, and one further month without an answer ends the tenancy. */
{
  const S = saveLike();
  settleHouseholdMonth(S);
  const terrace = S.housing.properties[0];
  S.housing.properties = [terrace];
  const html = renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(/Renewal waiting for your answer/.test(html), 'the card says the renewal is waiting: ' + (html.match(/Lease:.{0,80}|Renewal.{0,60}/) || [''])[0]);
  assert.ok(!/0 months left/.test(html), 'and no longer says 0 months left');
  S.month += 1;
  settleHouseholdMonth(S);
  const L = normalizeLandlordState(S, terrace);
  assert.equal(L.tenant, null, 'the tenant leaves when the renewal goes unanswered a month');
  const left = (S.journal || []).find(e => /left Terrace \(the renewal went unanswered\)/.test(String(e.text)));
  assert.ok(left, 'and the record says they left and why');
  assert.match(String(left.text), /is on your books as money .* owes you/, 'and what happened to the rent still owed: ' + String(left.text));
  assert.equal(L.lease.monthsLeft > 0, true, 'the home is re-let with a fresh lease, not left at 0: ' + L.lease.monthsLeft);
}
/* (d) arrears that outlive the deposit are carried, not dropped: the balance is money owed to the player, it is in net worth, and
   the line names it. Before this, the tenant left, the balance went with them, and nothing said so. */
{
  const S = saveLike();
  const terrace = S.housing.properties[0];
  const t = normalizeLandlordState(S, terrace).tenant;
  t.arrearsLocal = 500000;
  /* a person on the books, as on a real save: net worth counts money owed only by someone it knows and who is alive */
  S.people[t.personId] = { id: t.personId, firstName: 'Sophie', lastName: 'Turner', alive: true };
  const nwBefore = computeNetWorthLocal(S);
  const recBefore = (S.money.personalReceivables || []).length;
  settleHouseholdMonth(S);   /* the renewal is offered, and waits */
  S.month += 1;
  settleHouseholdMonth(S);   /* unanswered: they leave */
  const L = normalizeLandlordState(S, terrace);
  assert.equal(L.tenant, null, 'the tenant left');
  /* the balance is on the tenancy's own receivable now, opened at the first settle and carried past the tenant: one record
     for this tenancy, not a second one written at the door. */
  const rec = (S.money.personalReceivables || []).filter(r => r.propId === terrace.id && r.personId === t.personId);
  assert.equal(rec.length, 1, 'the uncovered balance is carried as money owed to you, once');
  const owed = rec[0].balance;
  assert.ok(owed > 400000, 'and it is the balance less what the deposit covered: ' + owed);
  const line = (S.journal || []).find(e => /left Terrace \(the renewal went unanswered\)/.test(String(e.text)));
  assert.ok(String(line.text).includes(String(owed).replace(/\B(?=(\d{3})+(?!\d))/g, ',')), 'the line names the amount carried: ' + String(line.text));
  assert.match(String(line.text), /counted in your net worth up to what they actually have to pay it with/, 'and says how it is counted: ' + String(line.text));
  const nwAfter = computeNetWorthLocal(S);
  assert.ok(nwAfter >= nwBefore - 200000, `net worth does not lose the debt as well as the tenant: ${nwBefore} -> ${nwAfter}`);
  /* Counted up to what the tenant actually holds: collection is already capped there, so net worth does not carry money that can
     never arrive. This tenant has 50,000 of their own. */
  S.people[t.personId].career = { savingsLocal: 50000 };
  const recLine = netWorthLines(S).find(l => l.id === 'receivables');
  assert.ok(recLine, 'net worth carries a "Money people owe you" line');
  assert.equal(recLine.value, 50000, 'counted up to what the tenant actually holds, not the full face value');
}

console.log('P4 lease: legacy rent frozen once and said once, arrears line says what the cap does, unanswered renewal cannot freeze at 0 - OK');
