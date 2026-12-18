import assert from 'node:assert/strict';
import fs from 'node:fs';
/* Slice D (four-lives playtest 2026-12-18): UI, state persistence and misc.
   Whole-sentence assertions where the player reads a sentence. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const { resetLifeScopedUi } = await import('../src/ui/lifeScopedUi.js');
const { buildTurnResult, renderTurnResultCardHtml, renderTurnResultStripHtml, snapshotTurn } = await import('../src/ui/turnResult.js');
const { saveBannerHtml, savePanelHtml, saveStatusSentence } = await import('../src/ui/saveUi.js');
const { lockReason } = await import('../src/ui/lockReason.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const mk = (country, birthYear, age, seed = 42) => {
  const S = ensureExtendedState(createNewLifeState({ seed, country, birthYear }));
  S.year = birthYear + age; S.player.age = age; S.money.cash = 50000;
  return S;
};

/* 1. New life clears every search, page and pick from the last life,
      including per-business launch picks; theme/draft/activeTab stay. */
{
  const u = {
    activeTab: 'finance', newLifeDraft: { country: 'usa' },
    shopQuery: 'gold', shopCat: 'jewellery', shopPage: 3, carQuery: 'bmw', carPage: 2,
    vacQuery: 'beach', gigQuery: 'drive', landQuery: 'plot', reQuery: 'villa',
    reCompare: ['a', 'b'], bizQuery: 'cafe', bizSector: 'food', bizCompany: 'biz9',
    bizView: 'detail', bizTab: 'more-team', bizBranch: 'br1', bizEmployee: 'e1', bizPlan: 'cafe',
    bizRunBy_cafe: 'manager', bizLaunchMgr_cafe: { id: 'm1' }, bizLaunchDistrict_cafe: 'd1',
    bizLaunchUnit_cafe: 'u1', bizAllowDup_cafe: true,
    journalQuery: 'cairo', jobQuery: 'nurse', ledgerFilter: 'out', stmtMonth: '2030-4',
    postgradUni: { masters: 'u9' }, studyUni: 'u9', gulfTarget: 'sau',
    finSub: 'markets', lifeSub: 'pets', peopleSub: 'children',
    turnResult: { title: 'old' }, yearReview: [2030], yearReviewSeen: 2,
    skipReceipt: { span: 'old' }, chapterOne: true, chapterOneLife: 'old-life'
  };
  resetLifeScopedUi(u);
  for (const k of ['shopQuery', 'carQuery', 'vacQuery', 'gigQuery', 'landQuery', 'reQuery', 'bizQuery', 'journalQuery', 'jobQuery']) assert.equal(u[k], '', `${k} cleared`);
  assert.equal(u.shopPage, 0); assert.equal(u.carPage, 0); assert.equal(u.bizSector, 'all');
  assert.deepEqual(u.reCompare, []); assert.deepEqual(u.postgradUni, {});
  assert.equal(u.bizCompany, null); assert.equal(u.bizView, 'list'); assert.equal(u.bizPlan, null);
  for (const k of ['bizRunBy_cafe', 'bizLaunchMgr_cafe', 'bizLaunchDistrict_cafe', 'bizLaunchUnit_cafe', 'bizAllowDup_cafe']) assert.ok(!(k in u), `${k} deleted`);
  assert.equal(u.finSub, 'cashflow'); assert.equal(u.lifeSub, 'cars'); assert.equal(u.peopleSub, 'circle');
  assert.equal(u.turnResult, null); assert.deepEqual(u.yearReview, []); assert.equal(u.yearReviewSeen, 0);
  assert.equal(u.chapterOne, false); assert.equal(u.chapterOneLife, null);
  assert.equal(u.activeTab, 'finance', 'caller still owns the tab (two-lives v221 shape)');
  assert.deepEqual(u.newLifeDraft, { country: 'usa' }, 'draft is the player\u2019s, not a life\u2019s');
  u.reCompare.push('x'); const u2 = {}; resetLifeScopedUi(u2);
  assert.deepEqual(u2.reCompare, [], 'reset arrays are fresh, never shared');
}

/* 2. Banners: Pets/Shopping/Cars/Looks/Trips never wear the finance vault
      (gold) or the study shelf (scales), in any of the four lives. */
{
  for (const [country, by, age] of [['egy', 1980, 45], ['usa', 2000, 26], ['sau', 1990, 36], ['gbr', 1965, 61], ['deu', 1995, 31], ['jpn', 1990, 36]]) {
    for (let turn = 0; turn < 8; turn++) {
      const S = mk(country, by, age); S.turn = turn;
      for (const sub of ['pets', 'shop', 'cars', 'appearance', 'travel']) {
        const b = v.pickDynamicBanner(S, 'lifestyle', sub);
        assert.ok(b !== 'finance_vault_ink.jpg' && b !== 'career_enterprise_ink.jpg', `${country} ${sub} turn ${turn} banner is ${b}`);
      }
      assert.equal(v.pickDynamicBanner(S, 'lifestyle', 'cars') === 'showroom_automotive.jpg'
        || (country === 'egy' && S.year < 2000), true, `${country} cars banner names cars`);
    }
  }
  /* Finance keeps its vault; Egypt 1997 keeps no modern banner (c40). */
  const eg97 = mk('egy', 1967, 30);
  assert.ok(!/showroom_automotive|business_office|era_modern_city|airport_departure/.test(
    v.pickDynamicBanner(eg97, 'lifestyle', 'travel')), '1997 Egypt trips banner is not a modern terminal');
}

/* 3. Gazette: full paper on the Timeline, one slim strip elsewhere. */
{
  const S = mk('usa', 2000, 26); S.pacing = 'monthly'; S.month = 5;
  const before = snapshotTurn(S); S.month = 6;
  const r = buildTurnResult(S, before, 'month');
  const paper = renderTurnResultCardHtml(S, { turnResult: r });
  assert.ok(plain(paper).includes('The Gazette'), 'paper still prints on the Timeline');
  const strip = renderTurnResultStripHtml(S, { turnResult: r });
  assert.ok(plain(strip).includes('The Gazette:'), 'strip names the paper');
  assert.ok(strip.includes('data-action="dismiss-turn-result"'), 'strip can be dismissed');
  assert.ok(strip.includes('data-tab="life"'), 'strip leads to the paper');
  assert.ok(!strip.includes('gz-masthead'), 'strip is not the full paper blocking the tab');
  assert.equal(renderTurnResultStripHtml(S, { turnResult: null }), '', 'no strip without a result');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes("uiState.activeTab === 'life' ? renderTurnResultCardHtml(S, uiState)"), 'main renders the paper only on the Timeline');
  assert.ok(main.includes('const chapterOverlay = !uiState.showNewLifeModal'), 'one overlay at a time: wizard before chapter');
  assert.ok(main.includes('!chapterOverlay && uiState.yearReview.length > 0 && !S.activeScene && !S.gameOver'), 'year review never covers wizard, chapter, decision or legacy');
}

/* 4. Save dialog: banner and panel say the same thing, and a browser that
      cannot keep the life is never described as keeping it. */
{
  const blocked = { load: 'blocked', reason: 'storage is denied', persisted: true, lastSavedAt: Date.now(), writeError: null };
  assert.equal(saveStatusSentence(blocked),
    'This browser will not let this page look for your life. Storage is denied. It cannot keep a life here, so export your life to a file.');
  assert.ok(!plain(savePanelHtml(blocked)).includes('has agreed to keep'), 'panel does not claim agreed storage while blocked');
  assert.ok(plain(saveBannerHtml(blocked)).includes('It cannot keep a life here, so export your life to a file.'), 'banner and panel agree');
  const writeBad = { load: 'ok', reason: '', persisted: true, lastSavedAt: Date.now(), writeError: 'the browser has no room left to store it' };
  assert.equal(saveStatusSentence(writeBad),
    'This browser is not keeping your life. The browser has no room left to store it. Export your life now so it is not lost.');
  const future = { load: 'future', reason: 'This life was saved by a newer version of World Life.', persisted: null, lastSavedAt: null };
  assert.ok(plain(saveBannerHtml(future)).includes('This life was saved by a newer version of World Life.'), 'future save gets a banner');
  const quota = { load: 'ok', reason: '', persisted: true, lastSavedAt: null, quotaWarning: 'Your saved life is getting large for this browser\u2019s storage. Export a copy from the save menu so you have one outside the browser.' };
  assert.ok(plain(saveBannerHtml(quota)).includes('getting large'), 'quota warning is shown, not stored and forgotten');
  const ok = { load: 'ok', reason: '', persisted: true, lastSavedAt: null };
  assert.equal(saveBannerHtml(ok), '', 'healthy storage shows no warning banner');
  assert.ok(plain(savePanelHtml(ok)).includes("Your life is kept in this browser only. Not saved yet in this visit."), 'healthy panel sentence whole');
}

/* 5. Zero-cost gates and duplicate buttons. */
{
  assert.equal(lockReason('Not enough cash', 'Need 0 EGP more'), '', 'zero shortfall is not a lock');
  assert.ok(plain(lockReason('Not enough cash', 'Need 5 EGP more')).includes('Need 5 EGP more'), 'real shortfall still prints');
  assert.ok(plain(lockReason('Tutor already hired for this school year', 'Need 0 EGP more')).includes('Tutor already hired'), 'real reason stands without the zero clause');
  const S = mk('gbr', 1965, 61); S.money.cash = 0;
  const fin = v.renderFinanceTabHtml(S, { finSub: 'banks' });
  assert.ok(!plain(fin).includes('Deposit 50% of cash (0 GBP'), 'no zero-amount deposit button');
  assert.ok(plain(fin).includes('Not enough cash to deposit'), 'deposit gate still says why');
  const mkt = v.renderFinanceTabHtml(mk('usa', 2000, 26), { finSub: 'markets' });
  const sends = [...mkt.matchAll(/data-action="send-remittance"[^>]*>([^<]+)</g)].map(m => m[1].trim());
  assert.equal(new Set(sends).size, sends.length, `remittance buttons are distinct: ${sends.join(' | ')}`);
  const looks = v.renderLifestyleTabHtml(mk('sau', 1990, 36), { lifeSub: 'appearance' });
  assert.ok(looks.includes('aria-label="Headwear: Red shemagh and agal"'), 'headwear button names its group');
  assert.ok(looks.includes('aria-label="Portrait style: Red shemagh and agal"'), 'portrait button names its group');
  const cars = v.renderLifestyleTabHtml(mk('usa', 2000, 26), { lifeSub: 'cars' });
  assert.ok(/aria-label="Paint colour: [^"]+"/.test(cars), 'swatches are named controls');
  assert.ok(/aria-label="Buy the \d{4} [^"]+"/.test(cars), 'used-car Buy buttons name their car');
}

/* 6. Finance certificate buttons wrap; overlay stacking in CSS. */
{
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.exam-actions .btn { flex: 1 1 180px; }'), 'certificate buttons share the row and wrap');
  assert.ok(css.includes('.btn { max-width: 100%; white-space: normal;'), 'long labels wrap inside their card');
  assert.ok(css.includes('.toast-banner { z-index: 700; }'), 'toast below wizard and year overlay');
  assert.ok(css.includes('.save-panel { z-index: 10001; }'), 'save panel above every game overlay');
  assert.ok(css.includes('.editorial-banner img, .editorial-banner-caption,'), 'banner art takes no taps');
  const S = mk('egy', 1980, 45);
  const fin = v.renderFinanceTabHtml(S, { finSub: 'banks' });
  assert.ok(fin.includes('class="exam-actions"'), 'certificate card uses the wrapping action row');
  assert.equal((fin.match(/data-action="buy-cd"/g) || []).length, 3, 'three certificate terms, once each');
}

console.log('four-lives-d ok');
