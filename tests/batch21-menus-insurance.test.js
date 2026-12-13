/* Batch21 slice D: menus first on the long pages, and the insurance
   claim the player can actually see. Exact flow: choose basic cover,
   pay the monthly premium, fire damage, the claim waiting on the
   Real Estate card and on Finance with its share and excess in plain
   words, fix properly from the card, claim paid on the ledger, in
   the journal and on the home record. Long pages: shop categories,
   cash-in-hand gigs and Timeline skills fold into tap menus; every
   button stays, a search opens its fold, no dead buttons. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { propertyChargesForMonth, setPropertyInsurance, insuranceClaimFor,
  insuranceClaimBreakdown, insuranceClaimWords, fixDamage,
  recordHomeAccident, normalizeLandlordState, HOME_COVER } from '../src/systems/propertyLandlord.js';
import { renderChargesCardHtml } from '../src/ui/propertyLandlord.js';
import { renderLifeTabHtml, renderWorkTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const count = (h, re) => (h.match(re) || []).length;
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
const visibleButtons = h => count(visibleHtml(h), /<button/g);

function life(country = 'usa', year = 2026) {
  const S = createNewLifeState({ country, birthYear: year - 40, seed: 5, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly'; S.player.age = 40; S.age = 40;
  S.money.cash = 500000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function home(id, over = {}) {
  return { id, name: `Home ${id}`, shape: 'apartment', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, finishing: 'standard', nativeValue: 400000,
    valueInPlayerMoney: 400000, valueYear: 2026, conditionPct: 90,
    canLive: true, rentedOut: false, landlord: null, salePending: null, ...over };
}

/* ---- exact flow: premium -> damage -> claim waiting -> claim pays ---- */
{
  const S = life();
  const p = home('c1'); S.housing.properties = [p];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'c1';
  ok(setPropertyInsurance(S, 'c1', 'basic').ok, 'basic cover chosen on the home');
  const q = propertyChargesForMonth(S, p);
  ok(q.premiumLocal > 0, `monthly premium quoted (${q.premiumLocal})`);
  settleHouseholdMonth(S);
  ok(p.insurance.premiumsPaidLocal === q.premiumLocal, 'premium paid for the month, on the home record');
  ok(S.ledger.some(e => /Insurance on homes you own/.test(e.label || '') && e.delta === -q.premiumLocal),
    'premium on the ledger, exact amount');
  ok(p.insurance.paidThroughIdx === S.year * 12 + S.month, 'cover paid through this month');

  const dmg = recordHomeAccident(S, p, 'fire');
  const b = insuranceClaimBreakdown(S, p, dmg);
  const excess = Math.round(p.valueInPlayerMoney * 0.001);
  ok(b.excessLocal === excess && b.sharePct === 70
    && b.claimLocal === Math.round((dmg.costLocal - excess) * HOME_COVER.basic.paysShare)
    && b.yourShareLocal === dmg.costLocal - b.claimLocal
    && insuranceClaimFor(S, p, dmg) === b.claimLocal,
    `breakdown: 70% after the ${excess} excess, claim ${b.claimLocal}, your share ${b.yourShareLocal}`);
  const words = insuranceClaimWords(S, p, dmg);
  ok(words.includes('Basic cover pays 70% after the first') && words.includes('(the excess)')
    && words.includes('insurance pays') && words.includes('you pay'),
    'claim in plain words: share, excess, both amounts');
  ok(S.journal.some(j => (j.text || '').includes('Fire damage at Home c1') && (j.text || '').includes(words)),
    'journal at the damage carries the whole claim breakdown');
  ok(S.activeScene && S.activeScene.text.includes(words)
    && S.activeScene.choices[0].label.includes('insurance pays'),
    'repair scene states the claim before the choice');

  /* Real Estate: waiting claim on the closed card line, card open,
     fix buttons on the card for the home he lives in. */
  const re = renderChargesCardHtml(S);
  const summary = re.slice(re.indexOf('<summary'), re.indexOf('</summary>'));
  ok(summary.includes('Damage waiting: Fire damage') && summary.includes('insurance pays')
    && summary.includes('back on a proper fix'),
    'Real Estate card line shows the claim waiting before any tap');
  ok(/data-insurance-home="c1"[^>]* open/.test(re), 'card opens itself while damage waits');
  ok(re.includes(words), 'card carries the share and excess in plain words');
  ok(count(re, /data-action="landlord-fix-damage"/g) === 3,
    'lived-in home gets its three fix buttons on the card (scene gone is not a dead end)');
  ok(renderRealEstateTabHtml(S, { reSub: 'myhome' }).includes('Damage waiting: Fire damage'),
    'claim waiting visible on the Real Estate tab itself');

  /* Finance: same waiting claim, same amount. */
  const fin = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(fin.includes('Claim waiting: insurance pays') && fin.includes('fire damage at Home c1'),
    'Finance shows the claim waiting, named with its home');

  /* Fix properly: bill out, claim back, every record agrees. */
  const cash0 = S.money.cash;
  const res = fixDamage(S, 'c1', dmg.id, 'full');
  ok(res.ok && S.money.cash === cash0 - dmg.costLocal + b.claimLocal,
    'proper fix: full bill out, claim back, exact cash');
  ok(res.msg.includes('Insurance paid') && res.msg.includes('so you paid'),
    'result message names both shares');
  ok(S.ledger.some(e => /Repair: Fire damage/.test(e.label || '') && e.delta === -dmg.costLocal)
    && S.ledger.some(e => /Insurance paid toward repair: Fire damage/.test(e.label || '') && e.delta === b.claimLocal),
    'ledger: repair out and claim back, exact amounts');
  ok(S.journal.some(j => (j.text || '').startsWith('Insurance claim paid:')
    && (j.text || '').includes('70% after the first') && (j.text || '').includes('Your share was')),
    'journal: claim paid, with share, excess and your share');
  const rec = p.insurance.claims[0];
  ok(rec.paidLocal === b.claimLocal && rec.excessLocal === excess
    && rec.yourShareLocal === b.yourShareLocal && rec.sharePct === 70,
    'home record holds the whole claim');
  const re2 = renderChargesCardHtml(S);
  ok(!re2.includes('Damage waiting') && re2.includes('Insurance has paid out')
    && re2.includes('last claim Fire damage'), 'Real Estate card: paid out so far and the last claim');
  const fin2 = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(!fin2.includes('Claim waiting') && fin2.includes('Insurance has paid out'),
    'Finance: no claim waiting, paid out so far shown');
}

/* ---- full cover, no cover, tenant damage: the same words, honestly ---- */
{
  const S = life();
  const p = home('c2'); S.housing.properties = [p]; S.housing.currentHomeId = 'c2';
  setPropertyInsurance(S, 'c2', 'full');
  settleHouseholdMonth(S);
  const dmg = recordHomeAccident(S, p, 'flood');
  const b = insuranceClaimBreakdown(S, p, dmg);
  ok(b.sharePct === 90 && b.excessLocal === Math.round(p.valueInPlayerMoney * 0.0005)
    && insuranceClaimWords(S, p, dmg).startsWith('Full cover pays 90%'),
    'full cover: 90% after the smaller excess, in plain words');

  const N = life();
  const np = home('c3'); N.housing.properties = [np]; N.housing.currentHomeId = 'c3';
  const nd = recordHomeAccident(N, np, 'storm');
  ok(insuranceClaimWords(N, np, nd) === ''
    && renderChargesCardHtml(N).includes('no insurance pays for it')
    && !renderFinanceTabHtml(N, { finSub: 'cashflow' }).includes('Claim waiting'),
    'no cover: no claim promised anywhere');

  const T = life();
  const tp = home('c4', { rentedOut: true }); T.housing.properties = [tp];
  setPropertyInsurance(T, 'c4', 'full');
  normalizeLandlordState(T, tp).tenant = { personId: 'x', name: 'Tenant One',
    reliability: 40, relationship: 60, monthsHere: 3, lateMonths: 0, arrearsLocal: 0 };
  const td = recordHomeAccident(T, tp, 'tenant_damage');
  const tre = renderChargesCardHtml(T);
  ok(insuranceClaimFor(T, tp, td) === 0 && tre.includes('comes out of the deposit')
    && count(tre, /data-action="landlord-fix-damage"/g) === 0
    && tre.includes('Fix it from the landlord card above'),
    'tenant damage: deposit not insurance, fix buttons not doubled on the charges card');
}

/* ---- menus: the long pages fold, nothing is lost ---- */
{
  const S = life('egy'); S.player.age = 34; S.age = 34; S.money.cash = 900000;

  const shop = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  ok(shop.includes('data-panel="shop-categories"') && !/data-panel="shop-categories" open/.test(shop),
    'shop categories fold into one closed tap menu');
  ok(count(shop, /data-action="shop-category"/g) >= 10
    && count(visibleHtml(shop), /data-action="shop-category"/g) === 0
    && shop.includes('data-filter="shopCat"'),
    'category buttons inside the menu, the list in the bar stays visible');
  ok(visibleButtons(shop) < 30, `shop shows ${visibleButtons(shop)} buttons before a tap (was 46)`);
  ok(!/Owned Possessions|Saved For Later|Appreciating Asset|>Resell</.test(shop),
    'hard shop headings in plain words');

  const gigs = renderWorkTabHtml(S, { workSub: 'gigs' });
  ok(gigs.includes('data-panel="gigs-cash"') && !/data-panel="gigs-cash" open/.test(gigs)
    && gigs.includes('Cash-in-hand work'),
    'cash-in-hand gigs fold into one closed tap card');
  ok(count(gigs, /<details class="item-row gig-card/g) >= 30, 'every gig card still on the page');
  const searched = renderWorkTabHtml(S, { workSub: 'gigs', gigQuery: 'cash' });
  ok(/data-panel="gigs-cash" open/.test(searched), 'a gig search opens the fold, results never hidden');

  const lifeTab = renderLifeTabHtml(S, {});
  ok(lifeTab.includes('data-panel="life-skills-week"')
    && !/data-panel="life-skills-week" open/.test(lifeTab),
    'Timeline skills and week fold into one tap menu');
  ok(count(visibleHtml(lifeTab), /data-action="do-activity"/g) > 0
    && count(visibleHtml(lifeTab), /data-action="set-time-focus"/g) === 0
    && count(lifeTab, /data-action="set-time-focus"/g) > 0,
    'habits stay open, week choices inside the menu');

  /* No dead buttons on the pages this slice touched. */
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const actions = new Set();
  for (const h of [shop, gigs, lifeTab,
    renderFinanceTabHtml(S, { finSub: 'cashflow' }),
    renderRealEstateTabHtml(S, { reSub: 'myhome' })]) {
    assert.equal(count(h, /<button(?![^>]*data-action)/g), 0, 'every button has an action');
    for (const m of h.matchAll(/data-action="([a-z0-9-]+)"/g)) actions.add(m[1]);
  }
  const dead = [...actions].filter(a => !main.includes(`'${a}'`));
  ok(dead.length === 0, `every one of ${actions.size} actions is handled${dead.length ? ': ' + dead.join(',') : ''}`);
  ok(!fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8')
    .includes('Your premium is loaded'), 'car cover price in plain words, no loaded premium');
}

console.log('batch21-menus-insurance: all ok');
