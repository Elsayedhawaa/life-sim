import assert from 'node:assert/strict';
/* v710 - ENGLAND AND WALES DIVIDES A UK DEATH, AND THE WILL PANEL SAYS THE
   SAME THING WHILE THE PLAYER IS ALIVE. A London death used to be divided by
   Cairo's shares. Now the country of the death picks the rule: England and
   Wales per S46 AEA 1925, the spouse's fixed net sum by date of death (HMRC
   IHTM12122) and half the residue, children equally, parents nothing while a
   child lives. Before 1 October 2014 her half is a life interest, so the
   capital is held for the children (HMRC IHTM12121). Birth years, never ages. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { estateSettlement, statutoryLegacy } = await import('../src/systems/estateShares.js');
const { renderLegacyScreenHtml } = await import('../src/ui/views.js');
const { renderWillHeirSection } = await import('../src/systems/businessLegacy.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const plain = (html) => String(html).replace(/&nbsp;/g, ' ').replace(/&#8722;/g, '-').replace(/[\u2212\u2013\u2014]/g, '-');
function build(year, country = 'gbr', religion = 'christian') {
  const S = ensureExtendedState(createNewLifeState({ seed: 21, country, birthYear: year - 64 }));
  S.year = year; S.month = 6; S.player.religion = religion; S.money.cash = 1000000; S.money.savings = 600000;
  const wife = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', birthYear: year - 60 });
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  for (const [g, n, by] of [['m', 'Karim', year - 34], ['f', 'Salma', year - 30]]) {
    const c = createPerson(S, { firstName: n, familyName: S.player.familyName, gender: g, role: 'child', birthYear: by });
    c.alive = true; S.people[c.id] = c; S.relations.childIds.push(c.id);
  }
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: year };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  return { S, wife };
}
/* 1. Post-2014: fixed sum 322,000, half the residue outright, children equal. */
{
  const { S, wife } = build(2024);
  assert.equal(statutoryLegacy(2024, true), 322000);
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok); assert.equal(st.law, 'england_wales');
  const w = st.lines.find(l => l.id === wife.id);
  const kids = st.lines.filter(l => l.id !== wife.id);
  assert.equal(kids.length, 2, 'two children, no parents');
  assert.equal(w.amount, 322000 + Math.round((st.distributable - 322000) / 2), 'fixed sum and half the residue');
  assert.equal(kids[0].amount, kids[1].amount, 'the children share equally');
  assert.equal(w.amount + kids[0].amount + kids[1].amount, st.distributable, 'the lines add to what is divided');
  assert.equal(st.lifeInterest, null, 'from October 2014 her half is hers outright');
}
/* 2. Pre-2014: fixed sum for that date; her half of the residue is income for
   life and the capital is held for the children, not paid to her. */
{
  const { S, wife } = build(1998);
  assert.equal(statutoryLegacy(1998, true), 125000);
  const st = estateSettlement(S, 'player');
  const w = st.lines.find(l => l.id === wife.id);
  const half = Math.round((st.distributable - 125000) / 2);
  assert.equal(w.amount, 125000, 'she is paid the fixed sum only');
  assert.equal(w.lifeInterest, half, 'the rest of her half is income for life, not capital');
  assert.ok(st.lifeInterest && st.lifeInterest.amount === half && st.lifeInterest.ownerId === wife.id, 'the holding is recorded');
  const kids = st.lines.filter(l => l.id !== wife.id);
  assert.equal(kids[0].heldFor, Math.floor(half / kids.length), 'each child sees their own share of the capital held for them');
  assert.equal(kids[0].amount + kids[1].amount + half, st.distributable - 125000, 'the paid and held halves are the residue');
  assert.ok(kids[0].amount < half, 'no child is paid the held capital as if it were theirs now');
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(page.includes(`Held for ${kids[0].name} and ${kids[1].name}`), 'the page prints the capital held, by name');
  assert.ok(!/Rounding/.test(page), 'the held capital does not print as a rounding line');
}
/* 3. The will panel and the last page print the same lines on the same save. */
for (const year of [2024, 1998]) {
  const { S } = build(year);
  const panel = plain(renderWillHeirSection(S));
  const page = plain(renderLegacyScreenHtml(S));
  /* Both surfaces print the charged record (s46 AEA 1925; HMRC IHTM12122): tax comes off before the split,
     so compare against buildPlayerEstateRecord, not the pre-tax settlement. Every line's amount must still
     appear on both the panel and the page. */
  const st = buildPlayerEstateRecord(S).settlement;
  for (const line of st.lines) {
    const amount = line.amount.toLocaleString('en-US');
    assert.ok(panel.includes(amount), `${year}: panel prints ${line.name} ${amount}`);
    assert.ok(page.includes(amount), `${year}: page prints ${line.name} ${amount}`);
  }
  assert.ok(/If you died today/i.test(panel), 'the panel says what it is showing');
}
/* 4. An Egyptian death prints the mahr before the shares and the widow total,
   and the column adds: what is paid to the heirs plus the charity plus the
   mahr is the estate. */
{
  const { S, wife } = build(2024, 'egy', 'muslim');
  S.marriage.couples = [{ id: 'cpl', partners: ['player', wife.id], stage: 'married', money: { mahrDeferred: 200000, mahrDeferredPaid: 0 } }];
  S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: 2024 };
  const st = estateSettlement(S, 'player');
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(page.includes('Deferred mahr to Nour'), 'the mahr row prints above the shares');
  assert.ok(/total \(mahr and her share\)/.test(page), 'and the widow total says what it is');
  /* Read the figures off the page and add them: the mahr row, the widow's own
     line and her total. */
  const num = (re, group = 1) => Number((page.match(re) || [])[group]?.replace(/,/g, ''));
  const mahrPrinted = num(/Deferred mahr to Nour[^-]*-([\d,]+)/);
  const wifeLine = num(/Nour [^,]+, wife \([\d.]+%\)<\/span><span class="figs">([\d,]+)/);
  const totalPrinted = num(/total \(mahr and her share\)<\/strong><\/span><span class="figs"><strong>([\d,]+)/);
  assert.ok(mahrPrinted > 0 && wifeLine > 0 && totalPrinted > 0, `all three figures print (${mahrPrinted}, ${wifeLine}, ${totalPrinted})`);
  assert.equal(totalPrinted, mahrPrinted + wifeLine, 'her total is the mahr plus her share, on the page');
  assert.equal(totalPrinted, st.widowTotal, 'and it is the total the settlement holds');
  /* The column: every heir line, the charity and the mahr are the estate, so
     no line is printed uncounted and none is counted unprinted. */
  const heirLines = [...page.matchAll(/<span>[^<]+, (?:wife|husband|father|mother|son|daughter) \([\d.]+%\)<\/span><span class="figs">([\d,]+)/g)]
    .map(m => Number(m[1].replace(/,/g, '')));
  const charityPrinted = num(/Charitable bequest \(([\d.]+)% of what is left after the mahr, taken first\)<\/span><span class="figs">-([\d,]+)/, 2);
  /* The bequest names the base it used, and the base is the estate after the
     mahr, which is a debt paid before the bequest. */
  assert.equal(charityPrinted, Math.round((st.estate.total - mahrPrinted) * st.charityPct / 100), 'the bequest is struck on what is left after the mahr');
  assert.notEqual(charityPrinted, Math.round(st.estate.total * st.charityPct / 100), 'and not on the whole estate');
  assert.equal(heirLines.length, st.lines.length, 'every heir line prints once');
  assert.equal(heirLines.reduce((n, v) => n + v, 0) + charityPrinted + mahrPrinted, st.estate.total, 'the printed column adds to the printed estate');
  assert.ok(!/Rounding/.test(page), 'and nothing is left over to call rounding');
}
console.log('england and wales OK');
