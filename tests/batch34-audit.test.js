/* Batch34 slice C audit: seeded lives (Egypt rich/poor, teen, graduate)
   read on every tab/subtab, visible words counted before. Worst before:
   Shop 323 (pinned first shelf), Travel 297 (pinned first shelf), Life
   270 (pinned stakes/routines/journal), graduate Education 309,
   Where to live 200, Banks poor 195, Cashflow poor 187, Cars 184.
   Root classes fixed:
   1. Summary money read to the exact pound. Shop shelf heads ranged
      279 EGP-8,095 EGP and university heads 480,000 to 720,000 EGP/yr
      while the card/programme inside charges its own exact price; both
      ranges are about/rounded now. The Nisab head read 611,895 EGP, a
      gold-price line, not a charge; about 612,000 EGP now, the exact
      zakat due inside unchanged.
   2. A long head list never folded. A graduate printed 18 university
      heads straight; the first ten stay in sight, the rest fold under
      More universities (8), every university still on the page.
   3. Facts printed twice. The picked home style sat on the fold head
      and again as "You picked:" below it; the bank name printed on the
      passbook, the Your bank head, the savings card and the certificate
      card (now the first two); zero gold read "0g held" over "You hold
      no gold yet."; the teen projection said study raises the score
      twice; Build & rent out told the player to buy a plot above the
      Buy a plot card, and called its about prices "(estimate)" too.
   4. Dead and hard words. An adult with no degree read "School ·
      Effort: normal" under "School over" (effort stays for a pupil in
      school); the cards heading named ValU / Sympl Installments (the
      brand stays on the plans); a holding read "[Sharia/Halal]" where
      the market list says "✓ Sharia"; each shop card's fold read "Ways
      to pay, compared" over credit, instalments, compare and details,
      now "More choices"; "What this rate is made of" is "Why this
      rate". Numbers, prices and buttons unchanged; no judge test
      edited. Shop opens 312, graduate Education 234, Banks poor 186,
      Markets 65, Cards 53, adult Education 39, teen Education 107,
      Build & rent out 73; Where to live stays 200 with the duplicate
      fact gone, Cashflow 188 (one "about" bought the rounded Nisab).
   Restacked onto main (55f6ee94): main unfolds the nav heads, shop
   shelves, school file and card/market lists, so visible counts on
   that shape are Shop 569, Where to live 366, Banks poor 254, Markets
   314, Cards 203, Cashflow poor 90, adult Education 133, teen 106,
   graduate 290, Build & rent out 90. The pins below follow main's
   wording (Selected unit, APY/BALANCE, Buy with the exact price,
   exact Market Value) and keep every assertion: summary ranges
   about, charges exact, folds, facts once, plain words.
   Left, named: shop/travel first shelves and My Home plan/first furnish
   room open (pins), Life stakes/routines/journal (batch29 pins), cash
   in the filter bar and again in the pinned You hold line (batch18/19
   and batch17/v676db pins), savings rate on the Your bank head and
   again as INTEREST A YEAR (batch28 pins both), EMPTY chip beside
   SAVED 0 EGP and the pinned nothing-saved sentence, "1 moments
   recorded" (v676), statement labels (golden fixture), held against/
   movements posted/fees award/Liable/intake/Market Value/Cost Basis
   pins, Legacy Score, Nisab/Gam'iya/hawala/Wasiyyah/gross pay/rungs,
   banner titles, tax-card counts/damage, visas-card passport notice. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderRealEstateTabHtml, renderLifestyleTabHtml,
  renderEducationTabHtml, renderFinanceTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
const count = (h, re) => (h.match(re) || []).length;
function life(country, year, age, cash, tier = 'rich', gender = 'f') {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: tier, gender });
  ensureExtendedState(S);
  S.year = year; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Shop (category-first): no item rows until a category is chosen;
   then the chosen category pages its rows, card price exact, fold
   plain, price stated once (not repeated on Buy). */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop' });
  const vis = strip(visibleHtml(html));
  ok(count(html, /data-shop-item=/g) === 0
    && vis.includes('Shop 671 items · 2026 Cash 5,000,000 EGP' /* weak12-d/14-b catalogue: 668 -> 671 on sale in 2026 */)
    && vis.includes('Essentials 33 items Fashion 107 items')
    && vis.includes('Choose a category, or search, to see items. 671 items on sale in 2026.')
    && !vis.includes('Garbage bags roll') && !vis.includes('Ways to pay, compared'),
    `shop category-first, zero item rows initially: ${visibleWords(html)} visible words`);
  const chosen = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'essentials', shopQuery: '', shopPage: 0 });
  const chosenVis = strip(visibleHtml(chosen));
  ok(count(chosen, /data-shop-item=/g) === 12
    && chosenVis.includes('Shop 33 items · 2026 Cash 5,000,000 EGP')
    && chosenVis.includes('Previous Showing 1–12 of 33 items · page 1 of 3 Next Home Basics · Essentials Garbage bags roll 279 EGP Buy Order online · 306 EGP with delivery ♡ Save More choices' /* weak26-C: online-order button with delivery price on the card */)
    && !chosenVis.includes('Buy · 279 EGP')
    && !chosenVis.includes('8,095 EGP') && !chosenVis.includes('Ways to pay, compared'),
    `shop chosen category pages 12 rows, card price exact and once, fold plain: ${visibleWords(chosen)} visible words`);
}

/* Where to live: picked style once, below the fold head. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderRealEstateTabHtml(S, { reSub: 'compounds' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Home styles here tap to open Selected unit: 1-Bedroom (Large) (100 m² indoor)')
    && vis.includes('Filter to what cash buys today You hold 5,000,000 EGP')
    && count(vis, /1-Bedroom \(Large\)/g) === 1 && !vis.includes('You picked:') && !vis.includes('Picked:'),
    `picked style once: ${visibleWords(html)} visible words on main shape, duplicate fact gone`);
}

/* Banks (poor): bank named twice not four times, rate fold plain. */
{
  const S = life('egy', 2026, 40, 2000, 'poor', 'm');
  const html = renderFinanceTabHtml(S, { finSub: 'banks' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Savings Account used first if a bill would leave your cash short EMPTY APY 9.16% BALANCE 0 EGP Why this rate Where it came from: nothing saved here yet.')
    && vis.includes('Bank certificate that pays high interest Locked away for 1, 3 or 5 years; interest paid monthly, principal back at maturity NEED CASH APY 16.7% Lock 22,000 EGP for 1 year at 16.7%/yr Lock 22,000 EGP for 3 years at 14.7%/yr Lock 22,000 EGP for 5 years at 14.2%/yr')
    && count(vis, /Commercial International Bank/g) === 2
    && !vis.includes('What this rate is made of'),
    `bank named on passbook and head only, lock amount exact: ${visibleWords(html)} visible words on main shape`);
}

/* Markets: zero gold once; a holding in the list's own Sharia words. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderFinanceTabHtml(S, { finSub: 'markets' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes("Gold (21K gold, today's price 6,299 EGP a gram) Your gold is worth: 0 EGP before the dealer's 1.5% spread on a sale. Buy 1g · 6,299 EGP Buy 5g · 31,495 EGP Buy 20g · 125,978 EGP Buy 100g Bar · 629,892 EGP")
    && count(vis, /Your gold is worth/g) === 1
    && !vis.includes('0g of 21K gold held') && !vis.includes('You hold no gold yet'),
    `zero gold said once, buy prices exact: ${visibleWords(html)} visible words on main shape`);
  S.investments = [{ assetId: 'idx_egx33_sharia', valueLocal: 100000, costBasisLocal: 90000, shariaCompliant: true }];
  const held = strip(visibleHtml(renderFinanceTabHtml(S, { finSub: 'markets' })));
  ok(held.includes('Your investments (1): EGX 33 Shariah Compliant Index · ✓ Sharia Market Value: 100,000 EGP (Cost Basis: 90,000 EGP) Sell this investment')
    && !held.includes('[Sharia/Halal]') && !held.includes('Market Value: about'),
    'holding reads Sharia like the market list, value and cost basis exact');
}

/* Cards: heading in plain words, brand off the heading. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderFinanceTabHtml(S, { finSub: 'cards' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Gold, stocks & hawala Credit cards and instalments Score: 695 No active credit cards in your wallet yet.')
    && !vis.includes('ValU') && !vis.includes('Sympl'),
    `cards heading plain: ${visibleWords(html)} visible words on main shape`);
}

/* Cashflow (poor): Nisab line about/rounded on the fold head. */
{
  const S = life('egy', 2026, 40, 2000, 'poor', 'm');
  const html = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Money moves Cash: 2,000 EGP · Savings: 0 EGP Zakat Nisab: about 612,000 EGP')
    && !vis.includes('611,895'),
    `Nisab about and rounded: ${visibleWords(html)} visible words on main shape`);
}

/* Education adult: no dead school/effort line under School over. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderEducationTabHtml(S, {});
  const vis = strip(visibleHtml(html));
  ok(vis.includes('40 years old · 2026')
    && vis.includes('School years over Arabic Study abroad')
    && !vis.includes('English (Basic)')
    && !vis.includes('School over') && !vis.includes('Effort:'),
    `adult education, no dead School over line: ${visibleWords(html)} visible words on main shape`);
}

/* Education teen: projection says study raises it once. */
{
  const S = life('egy', 2026, 16, 5000, 'middle');
  const html = renderEducationTabHtml(S, {});
  const vis = strip(visibleHtml(html));
  ok(vis.includes('If you took the exam today, you would score about 59%. Keep studying to raise it. Real score at 18; it opens university. Schools')
    && count(vis, /Keep studying to raise it/g) === 1
    && !vis.includes('Study raises it'),
    `teen projection once: ${visibleWords(html)} visible words on main shape`);
}

/* Graduate: budget ranges about, ten universities in sight, rest fold. */
{
  const S = life('egy', 2026, 19, 500000);
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 80; S.education.degrees = [];
  const html = renderEducationTabHtml(S, {});
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Public Cairo University about 2,000 EGP to about 6,000 EGP/yr budget Programmes 14 programmes')
    && vis.includes('More universities (8) tap to open')
    && vis.includes('Youth pathways') && vis.includes('Scholarships')
    /* weak33-on-weak32 repin 2026-12-31: the weak33-A Youth pathways
       card now sits between the More-universities fold and the
       Scholarships head, so the two heads are pinned separately;
       every university and the Scholarships fold stay on the page */
    && count(html, /edu-university-name/g) === 18
    && !vis.includes('Effort:'),
    `universities fold past ten, ranges about: ${visibleWords(html)} visible words on main shape`);
}

/* Build & rent out: about prices not called estimate, no repeat order. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderRealEstateTabHtml(S, { reSub: 'develop' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Buy land, choose what goes on it, then rent or sell what you built. Land and prices are the sourced figures for Cairo in 2026. Buy a plot in Cairo')
    && vis.includes('12,105,600 EGP for the plot, 29,550,000 EGP to build with a middle finish.')
    && vis.includes('The build takes 11 months. The price is for a middle finish. Nothing built yet.')
    && count(vis, /Buy a plot in Cairo/g) === 1
    && !vis.includes('(estimate)') && !vis.includes('Buy a plot above to start'),
    `develop facts once, plot and build exact: ${visibleWords(html)} visible words on main shape`);
}
console.log('batch34 audit ok');
