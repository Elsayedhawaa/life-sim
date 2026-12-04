import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
/* v704 - THE STATEMENT'S BLOCKS ADD UP ON THE RENDERED CARD.
   The money card carried one "living" row that mixed the household's own life
   with every business's running costs, retained profit and investor shares
   (260,976 EGP of "living" on a household whose own life was 1,817). The row
   is now two blocks, "Your household" and "Your businesses", and the business
   side is broken down company by company. This test reads the rendered slip,
   not the model: each block's printed total must equal the sum of the counted
   lines printed under it, and the whole statement must add up to its printed
   net. A line printed with a number and counted nowhere fails the test. */
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');

const money = (txt) => {
  const t = String(txt).replace(/&nbsp;/g, ' ').replace(/&#8722;|&minus;/g, '-').replace(/[\u2212\u2013\u2014]/g, '-').replace(/&amp;/g, '&');
  const m = t.match(/([+-])?\s*([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  const v = Number(m[2].replace(/,/g, ''));
  if (!Number.isFinite(v)) return null;
  return m[1] === '-' ? -v : v;
};

function rows(html) {
  const out = [];
  const re = /<div class="doc-slip-row([^"]*)"[^>]*>\s*<span>([\s\S]*?)<\/span>\s*<(strong|span)[^>]*>([\s\S]*?)<\/\3>/g;
  let m;
  while ((m = re.exec(html))) {
    const label = m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    out.push({ cls: m[1] || '', label, value: money(m[4]) });
  }
  return out;
}

function checkSlip(label, S) {
  const html = renderMonthlyCashflowSlipHtml(S);
  if (!html) return;
  const rs = rows(html);
  const blocks = [
    { name: 'Your household', key: 'Your household' },
    { name: 'Your businesses', key: 'Your businesses' }
  ];
  let counted = 0;
  for (const b of blocks) {
    const at = rs.findIndex(r => r.label.startsWith(b.key));
    if (at < 0) continue;
    const total = rs[at].value;
    let sum = 0;
    for (let i = at + 1; i < rs.length && /counted-row/.test(rs[i].cls); i++) sum += (rs[i].value || 0);
    assert.equal(sum, (total || 0), `${label}: "${b.name}" prints ${total}, its counted lines add to ${sum}`);
    counted++;
  }
  /* Whole statement: every printed row with a number, added with its sign,
     equals the printed Monthly Net Cashflow. A number that is printed and
     counted nowhere, or counted and not printed, breaks this. */
  const totalAt = html.indexOf('doc-slip-total');
  assert.ok(totalAt > 0, `${label}: the slip has no net total`);
  const netPrinted = money(html.slice(totalAt).match(/<strong[^>]*>([\s\S]*?)<\/strong>/)?.[1] || '');
  /* A block's total row is not added again: its own lines are counted under
     it, so the statement's sum counts those lines and skips the subtotal. */
  /* Subtotals are not added again: "Total income" and each block's own total
     row are the sum of lines already printed above or under them. */
  const subtotals = ['Total income', ...blocks.map(b => b.key)];
  /* Only the rows ABOVE the net total belong to the statement. Rows printed under it (the school-fee memo, paid from the family's
     savings and never part of the net) are a separate block, so they are not added into it. */
  const above = rows(html.slice(0, totalAt));
  const allRows = above.reduce((n, r) => n + (subtotals.some(k => r.label.startsWith(k)) ? 0 : (r.value || 0)), 0);
  assert.equal(Math.round(allRows), Math.round(netPrinted), `${label}: the printed rows add to ${allRows}, the printed net says ${netPrinted}`);
  const memo = rows(html.slice(totalAt)).filter(r => /paid from your family/.test(r.label));
  assert.ok(memo.every(r => r.value > 0), `${label}: a memo row under the net carries its own figure`);
  return counted;
}

/* A played save: three months of a real life, with a business side. */
const savePath = process.env.LIFE_SAVE || '/downloads/his-save-copy-for-fixtures-ca0ac23b.json';
let saw = 0;
if (existsSync(savePath)) {
  const S = ensureExtendedState(JSON.parse(readFileSync(savePath, 'utf8')));
  for (let i = 0; i < 4; i++) {
    if (S.activeScene) {
      const q = S.activeScene;
      const choice = (q.choices || []).find(c => c && typeof c.effect === 'function');
      if (choice) { try { choice.effect(S); } catch (_) {} }
      S.activeScene = null;
      continue;
    }
    advanceSingleTurn(S);
    saw += checkSlip(`played save month ${i + 1}`, S) || 0;
  }
}

/* A fresh adult life, so the test does not depend on one save's shape. */
{
  const S = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1970 });
  ensureExtendedState(S);
  S.player.age = 27;
  S.money.cash = 300000;
  S.money.savings = 100000;
  for (let i = 0; i < 14; i++) {
    if (S.activeScene) {
      const q = S.activeScene;
      const choice = (q.choices || []).find(c => c && typeof c.effect === 'function');
      if (choice) { try { choice.effect(S); } catch (_) {} }
      S.activeScene = null;
      continue;
    }
    advanceSingleTurn(S);
    saw += checkSlip(`fresh life month ${i + 1}`, S) || 0;
  }
}

assert.ok(saw > 0, 'the test read at least one rendered statement block');
console.log('statement blocks OK', saw);
