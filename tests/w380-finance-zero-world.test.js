// v380, re-derived to assert the render: a zero line never shows a minus on the statement; the world panel has the summary sentence only
// with an active event; the central bank rate sits in its own element, apart from the house-price line. (It used to grep documents.js and
// worldEvents.js for the source text, so any rewrite of the markup killed it while the behaviour was untouched.)
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { renderMonthlyCashflowSlipHtml } = await import('../src/ui/documents.js');
const { renderWorldMarketPanelHtml } = await import('../src/ui/worldEvents.js');
const { worldSummaryLine, getMarketState } = await import('../src/systems/worldEvents.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, '|').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/* 1. the statement: Housing and the household line print "0 EGP" with no minus when they are zero, and a minus when they are not */
{
  const S = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1970 });
  ensureExtendedState(S); S.player.age = 27; S.money.cash = 300000; S.money.savings = 100000;
  let zero = 0, charged = 0;
  for (let i = 0; i < 14; i++) {
    if (S.activeScene) { const c = (S.activeScene.choices || []).find(x => x && typeof x.effect === 'function'); if (c) { try { c.effect(S); } catch (_) {} } S.activeScene = null; continue; }
    advanceSingleTurn(S);
    const html = renderMonthlyCashflowSlipHtml(S) || '';
    const rows = [...html.matchAll(/<div class="doc-slip-row[^"]*"[^>]*>\s*<span>([\s\S]*?)<\/span>\s*<(?:strong|span)[^>]*>([\s\S]*?)<\/(?:strong|span)>/g)]
      .map(m => ({ label: m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim(), value: m[2].replace(/<[^>]+>/g, '').trim() }))
      .filter(r => /^Housing \(|^Your household/.test(r.label));
    for (const r of rows) {
      const n = Number(r.value.replace(/[^\d.]/g, '')) || 0;
      if (n === 0) { zero++; assert.ok(!/[−-]/.test(r.value), `month ${i + 1}: "${r.label}" is zero and prints "${r.value}"`); }
      else { charged++; assert.ok(/^[−-]/.test(r.value), `month ${i + 1}: "${r.label}" is charged and prints "${r.value}" with no minus`); }
    }
  }
  assert.ok(zero > 0, 'the run met a zero Housing or household line');
}

/* 2. the world panel: the summary sentence only with an active event; 3. the rate on its own element */
{
  const make = (year) => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: year - 30 }); ensureExtendedState(S); S.year = year; S.month = 6; S.player.age = 30; return S; };
  const quiet = make(2008), busy = make(2020);
  assert.equal(getMarketState(quiet, 'egy').activeEvents.length, 0, 'fixture: 2008 is quiet');
  assert.ok(getMarketState(busy, 'egy').activeEvents.length > 0, 'fixture: 2020 has an active event');
  const qSum = worldSummaryLine(quiet, 'egy'), bSum = worldSummaryLine(busy, 'egy');
  assert.ok(qSum && bSum, 'both years have a summary sentence to show or hide');
  const qHtml = renderWorldMarketPanelHtml(quiet), bHtml = renderWorldMarketPanelHtml(busy);
  assert.ok(!plain(qHtml).includes(String(qSum).replace(/&amp;/g, '&')), 'a quiet world does not print the summary sentence');
  assert.ok(plain(bHtml).includes(String(bSum).replace(/&amp;/g, '&')), 'an active event prints the summary sentence');
  for (const html of [qHtml, bHtml]) {
    /* v676bi - the line now names its owner first ("World events: house prices -2% vs their era price"), so the guard reads the
       subject case-insensitively. What it protects is unchanged: a span that carries the house-price figures and not the rate. */
    const priceEl = html.match(/<span[^>]*>[^<]*[Hh]ouse prices[^<]*<\/span>/);
    assert.ok(priceEl, 'the house-price line is its own element');
    assert.ok(!/Central bank rate/.test(priceEl[0]), 'the house-price line does not carry the rate');
    assert.ok(/<span[^>]*>\s*Central bank rate:/.test(html), 'the central bank rate starts its own element');
  }
}
console.log('w380 ok');
