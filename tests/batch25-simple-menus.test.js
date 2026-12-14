/* Batch25 slice C: logic / simple / menus / long-text audit.
   Long straight pages found and folded into tap menus, every card,
   count and price still on the page; a search is never folded:
   - Where to live, Egypt 2026: 104 place rows straight (about 1,066
     visible words) now fold by builder, districts under one head,
     cheapest first; counts on the heads add up to the header count.
   - Cars: the showroom printed the first 26 cars and stopped with no
     count, so the rest were unreachable except by search and a class
     pick still cut at 26 in silence (Egypt 167 cars, USA 614). Every
     car is on the page now, folded by kind then brand; class codes
     (ECON/EXEC/HYPER) read as plain words. The used lot folds into
     one tap card and its rows read about; the exact cash price stays
     inside each car's card.
   - Part-time work: 33 gig cards straight now fold like the cash list
     already did; a search opens both.
   - Life: Life Goals and Your Progress are tap cards (done count,
     score and milestone count on the heads). Money in and out: Money
     History, The World & Your Money and Money moves are tap cards, so
     fourteen filter chips over no moves are not the page; a picked
     filter opens the moves. Land plots fold by size.
   - The map legend listed seventeen not-visited country names in a
     row; the count stays on the page, the names fold inside.
   Plain words: Yield/Avg Return/Risk Moderate/Spot and Market
   Value/Cost Basis/Wire/Regulated on Markets; Skilled worker
   sponsorship, salary floor, medical boards and "5y PR" on Study and
   embassy visas; goal names (Self-Sustaining, Trusted Inner Circle,
   Establish Legal Residency...); Exam invigilator and Survey
   enumerator gigs and the scene invigilator; Third-party (mandatory)
   car cover. Repeated sentences said once: the lease pay-to-sign
   sentence (was on every lease card) and "no house or car held
   against it" (was on every loan card). Exact-looking estimates now
   read about: the family stake, study-abroad
   converted pay-now figures, used-car row prices.
   Numbers and logic untouched; the one logic fix is the showroom
   no longer hiding cars past the first 26.
   Judge-pinned words left, named: Market Value / Cost Basis and the
   exact family net worth line (batch18-money-truth, v496 — the figure
   is that card's one truth), REQ SCORE and Lifestyle
   Standard (batch18/batch19), Household Staff heading (batch17),
   "Third-party cover is compulsory here." (w385), travel and shop
   first sections open (catalogue-grouping, batch18), short journal
   open (batch20), Premises and Fictional suppliers (earlier slices). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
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
function life(country, age, tier = 'middle', seed = 7, cash = 20000000) {
  const S = createNewLifeState({ country, birthYear: 2026 - age, seed, familyTier: tier, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Where to live: places fold by builder, every place still there. */
{
  const S = life('egy', 40);
  const html = renderRealEstateTabHtml(S, { reSub: 'compounds' });
  const total = Number((strip(html).match(/(\d+) places/) || [])[1]);
  const rows = (html.match(/data-panel="home-(?!styles)/g) || []).length;
  const heads = [...html.matchAll(/data-panel="places-by-builder-[^"]+"><summary><span>([^<]+)<\/span><span class="hud-pill">(\d+) places?/g)];
  ok(total > 100 && rows === total, `every counted place is still on the page (${rows}/${total})`);
  ok(heads.length >= 10 && heads.reduce((a, m) => a + Number(m[2]), 0) === total,
    `places fold by builder: ${heads.length} heads, counts add up`);
  ok(visibleWords(html) < 450, `where to live opens short: ${visibleWords(html)} visible words (was about 1,066)`);
  const found = renderRealEstateTabHtml(S, { reSub: 'compounds', reQuery: 'Zamalek' });
  ok(!found.includes('data-panel="places-by-builder-') && strip(found).includes('Zamalek'),
    'a place search shows its matches, not a folded menu');
  const lands = renderRealEstateTabHtml(S, { reSub: 'lands' });
  const plotHeads = [...lands.matchAll(/data-panel="plots-by-size-[^"]+"><summary><span>([^<]+)<\/span><span class="hud-pill">(\d+) plots?/g)];
  const plotRows = (lands.match(/data-panel="land-/g) || []).length;
  ok(plotHeads.length === 3 && plotHeads.reduce((a, m) => a + Number(m[2]), 0) === plotRows && plotRows > 20,
    `plots fold by size: ${plotHeads.map(m => m[1]).join(' / ')}, ${plotRows} plots`);
  ok(visibleWords(lands) < 160, `land opens short: ${visibleWords(lands)} visible words`);
}

/* Cars: every car on the page, folded by kind then brand. */
for (const c of ['egy', 'usa']) {
  const S = life(c, 35);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  const total = Number((strip(html).match(/New cars \((\d+)\)/) || [])[1]);
  const rows = (html.match(/data-panel="car-/g) || []).length;
  const kinds = [...html.matchAll(/data-panel="cars-by-class-[^"]+"><summary><span>([^<]+)<\/span><span class="hud-pill">(\d+) cars?/g)];
  ok(total > 100 && rows === total, `${c}: every new car is on the page (${rows}/${total}, was cut at 26)`);
  ok(kinds.length >= 5 && kinds.reduce((a, m) => a + Number(m[2]), 0) === total,
    `${c}: cars fold by kind: ${kinds.map(m => m[1]).join(', ')}`);
  ok(html.includes('data-panel="used-cars"') && /Used cars this month \(\d+\)/.test(strip(html)),
    `${c}: used lot is one tap card`);
  ok(visibleWords(html) < 420, `${c}: cars open short: ${visibleWords(html)} visible words`);
  const found = renderLifestyleTabHtml(S, { lifeSub: 'cars', carQuery: 'Corolla' });
  ok(!found.includes('data-panel="cars-by-class-') && strip(found).includes('Corolla'),
    `${c}: a car search shows its matches, not a folded menu`);
}

/* Gigs fold; Life and Money detail folds; a picked filter opens. */
{
  const S = life('egy', 35, 'middle', 7, 500000);
  const gigs = renderWorkTabHtml(S, { workSub: 'gigs' });
  ok(gigs.includes('data-panel="gigs-parttime"') && !gigs.includes('data-panel="gigs-parttime" open')
    && (gigs.match(/gig-card/g) || []).length > 30,
    'part-time gigs fold, every gig card still on the page');
  ok(visibleWords(gigs) < 120, `part-time work opens short: ${visibleWords(gigs)} visible words (was about 387)`);
  const found = renderWorkTabHtml(S, { workSub: 'gigs', gigQuery: 'Barista' });
  ok(found.includes('data-panel="gigs-parttime" open'), 'a gig search opens the fold');
  const lifeHtml = renderLifeTabHtml(S, {});
  ok(lifeHtml.includes('data-panel="life-goals"') && lifeHtml.includes('data-panel="life-progress"')
    && strip(lifeHtml).includes('Life Goals (') && strip(lifeHtml).includes('Legacy Score:'),
    'life goals and progress are tap cards with their counts on the heads');
  ok(visibleWords(lifeHtml) < 450, `life opens shorter: ${visibleWords(lifeHtml)} visible words (was about 546)`);
  const money = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(money.includes('data-panel="fin-history"') && money.includes('data-panel="fin-world"')
    && money.includes('data-panel="fin-moves"') && !money.includes('data-panel="fin-moves" open'),
    'money history, world and moves are tap cards');
  ok(visibleWords(money) < 330, `money opens shorter: ${visibleWords(money)} visible words (was about 442)`);
  const filtered = renderFinanceTabHtml(S, { finSub: 'cashflow', ledgerFilter: 'in' });
  ok(filtered.includes('data-panel="fin-moves" open'), 'a picked money filter opens the moves');
}

/* Plain words and about-money, whole classes. */
{
  const S = life('egy', 40, 'rich', 11);
  const markets = strip(renderFinanceTabHtml(S, { finSub: 'markets' }));
  ok(markets.includes('Usual gain: about') && markets.includes('Pays out')
    && markets.includes('Risk: Medium') && markets.includes("today's price")
    && !/Yield:|Avg Return|Risk: Moderate|Spot:|Market Value|Cost Basis/.test(markets),
    'markets in plain words: usual gain, pays out, medium risk');
  const global = strip(renderWorldTabHtml(S, { worldSub: 'global' }));
  ok(global.includes('Work abroad with a job offer') && global.includes('stay for good after')
    && global.includes('Pay now: about') && global.includes('Cash you must have in all: about')
    && !/sponsorship|salary floor|medical boards|\d+y PR/.test(global),
    'work abroad in plain words, converted figures read about');
  const money = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  ok(money.includes('Money coming in each year'),
    'family money coming in reads plain');
  const gigs = strip(renderWorkTabHtml(S, { workSub: 'gigs' }));
  ok(gigs.includes('Exam watcher') && gigs.includes('Survey taker')
    && !/invigilator|enumerator/.test(gigs), 'gig names in plain words');
  const goals = strip(renderLifeTabHtml(S, {}));
  ok(goals.includes('Earn your own monthly income') && goals.includes('Get a home of your own')
    && !/Self-Sustaining|Trusted Inner Circle|Independent Home \(Owned/.test(goals),
    'goal names in plain words');
  const home = strip(renderRealEstateTabHtml(S, { reSub: 'myhome' }));
  ok((home.match(/setup fee \(not back\)/g) || []).length === 1
    && home.includes('Cash to have in all:'),
    'the lease signing sentence is said once, each card keeps its total');
  const banks = strip(renderFinanceTabHtml(S, { finSub: 'banks' }));
  ok((banks.match(/No house or car held against it/g) || []).length === 1,
    'the loan sentence is said once, not on every loan card');
  const world = renderWorldTabHtml(S, { worldSub: 'passports' });
  ok(/<details><summary><strong>Not visited yet<\/strong>, \d+ countries<\/summary>/.test(world),
    'not-visited names fold behind their count');
}

/* Every tab, every country: clean tokens, no hard-word class, short open page. */
{
  const COUNTRIES = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
  const tabs = [['life', s => renderLifeTabHtml(s, {})], ['people', s => renderPeopleTabHtml(s, {})],
    ['education', s => renderEducationTabHtml(s, {})], ['work', s => renderWorkTabHtml(s, { workSub: 'jobs' })],
    ['gigs', s => renderWorkTabHtml(s, { workSub: 'gigs' })],
    ['home', s => renderRealEstateTabHtml(s, {})],
    ['places', s => renderRealEstateTabHtml(s, { reSub: 'compounds' })],
    ['money', s => renderFinanceTabHtml(s, {})],
    ['markets', s => renderFinanceTabHtml(s, { finSub: 'markets' })],
    ['cars', s => renderLifestyleTabHtml(s, { lifeSub: 'cars' })],
    ['medical', s => renderMedicalTabHtml(s)], ['world', s => renderWorldTabHtml(s, {})]];
  for (let ci = 0; ci < COUNTRIES.length; ci++) {
    const c = COUNTRIES[ci];
    const S = life(c, 40, ['poor', 'middle', 'rich', 'ultra_rich'][ci % 4], 5000 + ci, 2000000);
    for (const [name, fn] of tabs) {
      const html = fn(S);
      const txt = strip(html);
      assert.ok(!/undefined|NaN|Infinity|\[object/.test(txt), `${c} ${name} clean tokens`);
      assert.ok(!/\b(yield|avg return|invigilator|enumerator|self-sustaining|trusted inner circle|skilled worker sponsorship|salary floor)\b/i.test(txt),
        `${c} ${name} no hard-word class`);
      assert.ok(visibleWords(html) < 700, `${c} ${name} opens short (${visibleWords(html)} visible words)`);
    }
  }
  ok(true, 'all 18 countries: tabs clean, plain, short open pages');
}
console.log('batch25 simple menus: all ok');
