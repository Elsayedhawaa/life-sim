import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
/* v701 - EVERY STATEMENT TOTAL IS THE SUM OF ITS OWN LINES.
   The monthly card printed the real cash change as its total while the lines
   under it mixed cash and savings: February 2014 printed Salary +1,530,
   living costs -1,068, housing -350 and interest +4.37 (which add to
   +116.37) beside "Cash change +112". The card now prints the two accounts
   apart and gives any unnamed movement its own line. This test adds the
   printed lines on a played month and compares them with the printed total,
   on a fresh life and on the played save when one is available. */
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { createNewLifeState, ensureExtendedState, walletMove } = await import('../src/core/schema.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { buildTurnResult, snapshotTurn, renderTurnResultCardHtml } = await import('../src/ui/turnResult.js');

const round2 = v => Math.round(Number(v) * 100) / 100;
const sum = lines => round2((lines || []).reduce((a, l) => a + Number(l.delta || 0), 0));

function checkCard(label, S, before, kind = 'month') {
  const r = buildTurnResult(S, before, kind);
  assert.equal(sum(r.moneyLines), round2(r.cashDelta), `${label}: printed cash lines do not add up to the printed cash total`);
  assert.equal(sum(r.savingsLines), round2(r.savingsDelta), `${label}: printed savings lines do not add up to the printed savings total`);
  const html = renderTurnResultCardHtml(S, { turnResult: r });
  for (const l of [...r.moneyLines, ...r.savingsLines]) {
    assert.ok(html.includes(String(l.label).slice(0, 24)), `${label}: line "${l.label}" is missing from the card`);
  }
  /* Read the CARD, not the model: every printed money line under a printed
     total must add up to that total, so a later screen change cannot quietly
     drop or add a line. Each account block is a .trc-net total followed by its
     own .trc-lines list. */
  const blocks = [...html.matchAll(/<div class="trc-net[^"]*">([^<]*)<\/div>([\s\S]*?)(?=<div class="trc-net|<div class="trc-note"|$)/g)];
  const money = (txt) => {
    const t = String(txt).replace(/&nbsp;/g, ' ').replace(/&#8722;|&minus;/g, '-').replace(/[\u2212\u2013\u2014]/g, '-');
    const m = t.match(/([+-])?\s*([\d,]+(?:\.\d+)?)/);
    if (!m) return null;
    const v = Number(m[2].replace(/,/g, ''));
    if (!Number.isFinite(v)) return null;
    return m[1] === '-' ? -v : v;
  };
  let seen = 0;
  for (const [, totalTxt, body] of blocks) {
    const total = money(totalTxt);
    if (total == null) continue;
    const lines = [...body.matchAll(/<li><span>[^<]*<\/span><span class="(?:mono|figs)[^"]*">([^<]*)<\/span><\/li>/g)].map(m => money(m[1])).filter(v => v != null);
    const sumPrinted = Math.round(lines.reduce((a, v) => a + v, 0) * 100) / 100;
    assert.equal(sumPrinted, Math.round(total * 100) / 100, `${label}: the card's printed lines add to ${sumPrinted}, the printed total says ${total}`);
    seen++;
  }
  /* A quiet month prints no total at all; then it must print no money line
     either, or the card would carry a figure with nothing over it. */
  if (seen === 0) {
    assert.ok(!r.moneyLines.length && !r.savingsLines.length, `${label}: the card has lines but this test could not read a printed total, so it would pass on nothing`);
    assert.equal(r.moneyLines.length, 0, `${label}: a money line is printed with no total above it`);
    assert.equal(r.savingsLines.length, 0, `${label}: a savings line is printed with no total above it`);
  }
  return r;
}

/* 1. The exact shape the audit found: a cash month plus savings interest. */
{
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1971 });
  ensureExtendedState(S);
  S.player.age = 26;
  S.year = 2014; S.month = 2;
  S.money.cash = 1000; S.money.savings = 50000;
  const before = snapshotTurn(S);
  /* Entries are newest-first in S.ledger. */
  S.ledger.unshift(
    { id: 'e4', account: 'savings', category: 'interest', label: 'Savings interest', delta: 4.37, year: 2014, month: 2 },
    { id: 'e3', account: 'cash', category: 'monthly_settlement', label: 'Housing (Lease)', delta: -350, year: 2014, month: 2 },
    { id: 'e2', account: 'cash', category: 'monthly_settlement', label: 'Living costs', delta: -1068, year: 2014, month: 2 },
    { id: 'e1', account: 'cash', category: 'monthly_settlement', label: 'Salary', delta: 1530, year: 2014, month: 2 }
  );
  S.money.cash = round2(1000 + 1530 - 1068 - 350);
  S.money.savings = round2(50000 + 4.37);
  const r = checkCard('audit month', S, before);
  assert.equal(r.cashDelta, 112, 'the cash total is the cash lines only');
  assert.equal(sum(r.moneyLines), 112, 'the cash lines add to 112, not 116.37');
  assert.equal(sum(r.savingsLines), 4.37, 'the interest sits under savings, where it landed');
}

/* 2. A played month on a fresh adult life: whatever the settlement prints
   must add up. Twelve months, so the test sees the shapes a year produces
   (rent, bills, interest, tax), not one lucky month. */
{
  const S = createNewLifeState({ seed: 29, country: 'egy', birthYear: 1969 });
  ensureExtendedState(S);
  S.player.age = 25;
  S.money.cash = 400000;
  S.money.savings = 250000;
  let checked = 0;
  for (let i = 0; i < 24 && checked < 12; i++) {
    /* Answer whatever card is open so the year keeps moving; a played month
       is what the test is after, not a particular decision. */
    if (S.activeScene) {
      const q = S.activeScene;
      const choice = (q.choices || []).find(c => c && typeof c.effect === 'function');
      if (choice) { try { choice.effect(S); } catch (_) {} }
      S.activeScene = null;
      continue;
    }
    const before = snapshotTurn(S);
    advanceSingleTurn(S);
    checkCard(`fresh life month ${i + 1}`, S, before);
    checked++;
  }
  assert.ok(checked >= 8, `expected several played months, got ${checked}`);
}

/* 2b. A month with a business that has costs, and one with none: the card is a sum of its own lines either way, and the
   business month prints at least one cash line on the card (a parser that reads nothing fails, it does not pass). */
{
  const { createBusiness } = await import('../src/systems/businessEngine.js');
  for (const [label, type] of [['a business with costs', 'cafe'], ['a business with no costs', null]]) {
    const S = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1985 });
    ensureExtendedState(S);
    S.player.age = 30; S.year = 2026; S.month = 1;
    S.money.cash = 2000000; S.money.savings = 300000;
    if (type) { const made = createBusiness(S, type, 'Test shop', { mode: 'full_time' }); assert.ok(made && made.biz, `${label}: the business was made`); }
    let checked = 0, withLines = 0;
    for (let i = 0; i < 12 && checked < 6; i++) {
      if (S.activeScene) { const c = (S.activeScene.choices || []).find(x => x && typeof x.effect === 'function'); if (c) { try { c.effect(S); } catch (_) {} } S.activeScene = null; continue; }
      const before = snapshotTurn(S);
      advanceSingleTurn(S);
      const r = checkCard(`${label} month ${i + 1}`, S, before);
      if (r.moneyLines.length || r.savingsLines.length) withLines++;
      checked++;
    }
    assert.ok(checked >= 4 && withLines >= 1, `${label}: ${checked} months, ${withLines} with printed lines`);
  }
}

/* 3. The played save, when it is on this machine: a month of a real life,
   with its salary, its bills and its interest. */
{
  const savePath = process.env.LIFE_SAVE || '/downloads/his-save-copy-for-fixtures-ca0ac23b.json';
  if (existsSync(savePath)) {
    const S = ensureExtendedState(JSON.parse(readFileSync(savePath, 'utf8')));
    let checked = 0;
    for (let i = 0; i < 3; i++) {
      if (S.activeScene) {
        const q = S.activeScene;
        S.scenes = S.scenes || [];
        const choice = (q.choices || []).find(c => c && typeof c.effect === 'function');
        if (choice) { choice.effect(S); checked++; }
        S.activeScene = null;
        continue;
      }
      const before = snapshotTurn(S);
      advanceSingleTurn(S);
      checkCard(`played save month ${i + 1}`, S, before);
      checked++;
    }
    assert.ok(checked > 0, 'the played save advanced at least once');
  }
}

console.log('statement totals OK');
